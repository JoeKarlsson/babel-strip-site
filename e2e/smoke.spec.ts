// The paths a visitor takes, on the built site, on desktop, Pixel and iPhone: no errors, the search works,
// a film page draws its strip and table, and axe finds no serious or critical accessibility problems.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['/', '/films/', '/films/the-godfather-part-ii-1974/', '/films/parasite-2019/', '/numbers/', '/how-it-works/', '/privacy/', '/genres/', '/genres/war/', '/directors/francis-ford-coppola/', '/years/', '/years/1994/'];

const watchErrors = (page: Page) => {
	const errors: string[] = [];
	page.on('pageerror', (e) => errors.push(e.message));
	page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
	return errors;
};

for (const path of PAGES) {
	test(`${path} loads with no errors and no sideways scroll`, async ({ page }) => {
		const errors = watchErrors(page);
		await page.goto(path);
		await expect(page.locator('h1')).toHaveCount(1);
		await page.waitForLoadState('networkidle');
		expect(errors).toEqual([]);
		const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
		expect(overflow).toBeLessThanOrEqual(0);
	});

	test(`${path} has no serious or critical axe violations`, async ({ page }) => {
		await page.goto(path);
		await page.waitForLoadState('networkidle');
		const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
		const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
		expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' | ')}`)).toEqual([]);
	});
}

test('search finds a film and opens its page', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('combobox', { name: 'Find a film' }).fill('Parasite');
	await page.keyboard.press('Enter');
	await expect(page).toHaveURL(/\/films\/parasite-2019\/$/);
	await expect(page.locator('h1')).toHaveText('Parasite');
});

test("a film page lights a language from its table and steps through its scenes", async ({ page }) => {
	await page.goto('/films/the-godfather-part-ii-1974/');
	const italian = page.locator('.lrow[data-code="it"] .nmb');
	await italian.click();
	await expect(page.locator('.lrow[data-code="it"] .stepnote')).toContainText('Scene 1 of');
	await italian.click();
	await expect(page.locator('.lrow[data-code="it"] .stepnote')).toContainText('Scene 2 of');
	await expect(page.locator('.screen .sub')).toContainText('Italian');
});

test('a missed film URL offers the film it meant', async ({ page }) => {
	const errors = watchErrors(page);
	const response = await page.goto('/films/parasite/');
	expect(response?.status()).toBe(404);
	await expect(page.locator('[data-closest] a')).toHaveText('Parasite (2019)');
	await expect(page.locator('[data-closest] a')).toHaveAttribute('href', '/films/parasite-2019/');
	// The 404 the server answered with is the only error a visitor's browser reports
	expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
});

test.describe('the narrowest phone and the widest screen', () => {
	test.skip(({ isMobile }) => isMobile, 'set widths on the desktop project only');

	for (const path of [...PAGES, '/no-such-page/']) {
		test(`${path} has no sideways scroll at 320 px`, async ({ page }) => {
			await page.setViewportSize({ width: 320, height: 700 });
			await page.goto(path);
			await page.waitForLoadState('networkidle');
			expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
		});
	}

	test('every page starts its h1 on the same column edge at 1280 and 2560 px', async ({ page }) => {
		for (const width of [1280, 2560]) {
			await page.setViewportSize({ width, height: 1200 });
			const lefts = [];
			for (const path of [...PAGES, '/no-such-page/']) {
				await page.goto(path);
				lefts.push(Math.round(await page.locator('h1').evaluate((h) => h.getBoundingClientRect().left)));
			}
			expect(new Set(lefts).size, `h1 left edges at ${width}: ${lefts.join(', ')}`).toBe(1);
			// One centered column at most 1600 px wide
			expect(lefts[0]).toBe(Math.max(32, (width - 1600) / 2));
		}
	});
});

test.describe('layout and controls the reviewers measured', () => {
	test.skip(({ browserName }) => browserName === 'webkit', 'WebKit has no layout-shift entries');

	for (const width of [1280, 2560]) {
		test(`pages don't jump while they load at ${width} px`, async ({ page, isMobile }) => {
			test.skip(isMobile, 'desktop widths');
			await page.setViewportSize({ width, height: 1000 });
			await page.addInitScript(() => {
				window.__shift = 0;
				new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__shift += e.value; }).observe({ type: 'layout-shift', buffered: true });
			});
			for (const path of PAGES) {
				await page.goto(path);
				await page.waitForLoadState('networkidle');
				await page.waitForTimeout(500);
				expect(await page.evaluate(() => window.__shift), path).toBeLessThanOrEqual(0.02);
			}
		});
	}
});

test('the strip labels never cover each other, at 320 px or on a computer', async ({ page }) => {
	// The font arrives late on a slow connection (and on CI): labels measured in the fallback font grow when it swaps in
	await page.route('**/fonts/*.woff2', async (route) => { await new Promise((r) => setTimeout(r, 800)); await route.continue(); });
	for (const [width, path] of [[320, '/films/the-godfather-part-ii-1974/'], [320, '/films/munich-2005/'], [320, '/films/reds-1981/'], [1440, '/films/reds-1981/']]) {
		await page.setViewportSize({ width: +width, height: 900 });
		await page.goto(String(path));
		await page.evaluate(() => document.fonts.load('800 17px "Bricolage Grotesque"'));
		// the words, not the whole label: a label's box runs down to the strip, behind the labels in the rows below it
		const boxes = await page.locator('.flab .t').evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
		expect(boxes.length, String(path)).toBeGreaterThan(0);
		const overlaps = boxes.flatMap((a, i) => boxes.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom));
		expect(overlaps, `${path} at ${width}`).toEqual([]);
		// and no taller label's box, which reaches down to the strip, is painted over another label's words
		const covered = await page.locator('.flab .t').evaluateAll((els) => els.filter((el) => {
			const r = el.getBoundingClientRect();
			return !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
		}).map((el) => el.textContent));
		expect(covered, `${path} at ${width}`).toEqual([]);
	}
});

test('a long film title wraps instead of pushing the page sideways at 320 px', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await page.goto('/films/blackkklansman-2018/');
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test("the first screen's strip moves by keyboard, and its labels show once the playhead has passed them", async ({ page }) => {
	await page.goto('/');
	const track = page.getByRole('slider', { name: 'Minute of Babel' });
	await track.focus();
	await page.keyboard.press('Home');
	await expect(track).toHaveValue('0');
	await expect(page.locator('.hero .labs span:not(.off)')).toHaveCount(1);
	await page.keyboard.press('End');
	await expect(track).toHaveValue('143');
	await expect(page.locator('.hero .labs span.off')).toHaveCount(0);
	// the film's link is the same element afterwards, so the hover prefetch Astro attached at load still applies
	const filmLink = await page.locator('.hero .film a').elementHandle();
	await page.getByRole('button', { name: 'Read another film' }).click();
	await expect(page.getByRole('slider', { name: 'Minute of Inglourious Basterds' })).toBeVisible();
	expect(await filmLink!.getAttribute('href')).toBe('/films/inglourious-basterds-2009/');
});

test('pinning a minute low on the screen scrolls it up out from under the dock', async ({ page, isMobile }) => {
	test.skip(isMobile, 'the wall pins on a second tap on touch screens');
	await page.setViewportSize({ width: 1280, height: 900 });
	await page.goto('/');
	const wall = page.locator('.wall canvas[data-era]').first();
	await wall.scrollIntoViewIfNeeded();
	const box = (await wall.boundingBox())!;
	await page.evaluate((top) => scrollBy(0, top - (innerHeight - 80)), box.y);
	const x = box.x + 40, y = 900 - 70;
	const before = await page.evaluate(() => scrollY);
	await page.mouse.click(x, y);
	await expect(page.locator('.dock')).toBeVisible();
	const moved = (await page.evaluate(() => scrollY)) - before;
	expect(await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('.dock') === null, [x, y - moved])).toBe(true);
});

test("the wall's strips have their final height before they're drawn", async ({ page }) => {
	await page.goto('/');
	const heights = () => page.$$eval('canvas[data-era]', (cs) => cs.map((c) => Math.round(c.getBoundingClientRect().height)));
	const beforeDrawing = await heights();
	await page.locator('canvas[data-era]').last().scrollIntoViewIfNeeded();
	// an undrawn canvas keeps the browser's default 300 px bitmap width
	await expect.poll(() => page.$$eval('canvas[data-era]', (cs) => cs.every((c) => c.width !== 300))).toBe(true);
	expect(await heights()).toEqual(beforeDrawing);
});

test("the other nominees' stills keep their 16:9 shape", async ({ page }) => {
	await page.goto('/films/parasite-2019/');
	const still = page.locator('.fcards img').first();
	await still.scrollIntoViewIfNeeded();
	const box = await still.boundingBox();
	expect(box!.width / box!.height).toBeCloseTo(16 / 9, 1);
});

test('a language label on the strip keeps keyboard focus when pressed', async ({ page }) => {
	await page.goto('/films/the-godfather-part-ii-1974/');
	const label = page.locator('.flab').first();
	await label.focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('.flab').first()).toBeFocused();
});

test('the year and film steps stay hidden until a pin picks a film', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('[data-level=year]')).toBeHidden();
	const wall = page.locator('canvas[data-era]').first();
	await wall.scrollIntoViewIfNeeded();
	await wall.click({ position: { x: 200, y: 2 } });
	await expect(page.locator('[data-level=year]')).toBeVisible();
});

test("the year view's films can be reached and opened from the keyboard", async ({ page }) => {
	await page.goto('/');
	const wall = page.locator('canvas[data-era]').first();
	await wall.scrollIntoViewIfNeeded();
	await wall.click({ position: { x: 200, y: 2 } });
	await page.locator('[data-level=year]').click();
	const title = page.locator('.ytitle').first();
	await title.focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('[data-level=film]')).toHaveAttribute('aria-pressed', 'true');
});

test('every film is a link on the films page, without any script', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/films/');
	await expect(page.locator('.filmlist a[href^="/films/"]')).toHaveCount(351);
	await context.close();
});

test('a genre, a director and a year page list their films, each strip drawn', async ({ page }) => {
	await page.goto('/genres/war/');
	await expect(page.locator('.fcards a')).toHaveCount(18);
	await page.goto('/directors/francis-ford-coppola/');
	await expect(page.locator('.fcards a')).toHaveCount(5);
	// strips draw as they near the screen; an undrawn canvas keeps the browser's default 300 px bitmap width
	const drawn = (i: number) => page.locator('.fcards canvas').nth(i).evaluate((c: HTMLCanvasElement) => c.width !== 300);
	await expect.poll(() => drawn(0)).toBe(true);
	await page.locator('.fcards canvas').last().scrollIntoViewIfNeeded();
	await expect.poll(() => drawn(4)).toBe(true);
	await page.goto('/years/1994/');
	await expect(page.locator('.fcards a')).toHaveCount(5);
	await expect(page.locator('.ynav a[rel=prev]')).toHaveAttribute('href', '/years/1993/');
});

test("a film page's See all opens its year's page", async ({ page }) => {
	await page.goto('/films/forrest-gump-1994/');
	await page.locator('.seeall').click();
	await expect(page).toHaveURL(/\/years\/1994\/$/);
});

test("a group's sort puts the most talk not in English first, and back", async ({ page }) => {
	await page.goto('/genres/war/');
	const first = () => page.locator('.fcards b').first().textContent();
	expect(await first()).toBe('M*A*S*H');
	await page.locator('[data-sort=share]').click();
	expect(await first()).toBe('All Quiet on the Western Front');
	await page.locator('[data-sort=year]').click();
	expect(await first()).toBe('M*A*S*H');
});

test("pointing at a group's wall names the film in that row, and a click opens it", async ({ page, isMobile }) => {
	test.skip(isMobile, 'a mouse hover; touch names the film on the first tap');
	await page.goto('/genres/war/');
	const wall = page.locator('.gwall');
	await wall.scrollIntoViewIfNeeded();
	// the first row is M*A*S*H, oldest first
	await wall.hover({ position: { x: 100, y: 8 } });
	await expect(page.locator('.tip')).toContainText('M*A*S*H');
	await wall.click({ position: { x: 100, y: 8 } });
	await expect(page).toHaveURL(/\/films\/m-a-s-h-1970\/$/);
});

test("pointing at a dot on an index page's ruler names its film, and a click opens it", async ({ page, isMobile }) => {
	test.skip(isMobile, 'a mouse hover; touch names the film on the first tap');
	await page.goto('/years/');
	const ruler = page.locator('.rrows canvas').first();
	await expect.poll(() => ruler.evaluate((c: HTMLCanvasElement) => c.width !== 300)).toBe(true);
	// 1970's films with no other language sit at 0%, the ruler's left end
	await ruler.hover({ position: { x: 9, y: 18 } });
	await expect(page.locator('.tip')).toContainText('1970');
	await ruler.click({ position: { x: 9, y: 18 } });
	await expect(page).toHaveURL(/\/films\/[^/]+-1970\/$/);
});

test('an index page draws a ruler for every group', async ({ page }) => {
	await page.goto('/years/');
	await expect(page.locator('.rrows a')).toHaveCount(56);
	await expect.poll(() => page.locator('.rrows canvas').first().evaluate((c: HTMLCanvasElement) => c.width !== 300)).toBe(true);
});

test("a film page's words-per-minute lane moves the playhead too", async ({ page }) => {
	await page.goto('/films/the-godfather-part-ii-1974/');
	const lane = page.locator('canvas.talk');
	await lane.scrollIntoViewIfNeeded();
	const box = (await lane.boundingBox())!;
	await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
	await expect(page.locator('.stripwrap .range')).toHaveValue(/^(5[0-9]{3}|6[0-1][0-9]{2})$/);
});

test("a scene card moves the still to that minute's saved frame and the film's own subtitle", async ({ page }) => {
	await page.goto('/films/roma-2018/');
	await page.locator('.scards button').nth(1).click();
	await expect(page.locator('.screen img')).toHaveAttribute('src', /^\/frames\/tt6155172\/\d+\.webp$/);
	await expect(page.locator('.screen .sub')).toContainText('in Spanish');
	await expect(page.locator('.screen .sub')).not.toContainText('[speaking');
});

test("the strip's spoken value reads a subtitle as text, apostrophes and all", async ({ page }) => {
	await page.goto('/films/anatomy-of-a-fall-2023/');
	const value = await page.locator('.stripwrap .range').getAttribute('aria-valuetext');
	expect(value).not.toMatch(/&(amp|#39|lt|gt|quot);/);
	expect(value).toMatch(/, in French, \d+ words that minute$/);
});

test('the film strip and the guess bar are native sliders the keyboard moves', async ({ page }) => {
	await page.goto('/films/roma-2018/');
	const strip = page.getByRole('slider', { name: 'Moment in the film' });
	await strip.focus();
	await page.keyboard.press('Home');
	await expect(strip).toHaveValue('0');
	await page.keyboard.press('ArrowRight');
	await expect(strip).toHaveValue('10');
	await expect(page.locator('.screen .tc')).toHaveText(/^0:00:10 of /);
	await page.goto('/');
	const guess = page.getByRole('slider', { name: /Your guess/ });
	await guess.focus();
	await page.keyboard.press('End');
	await expect(page.locator('.gbar span')).toHaveText('Your guess: 100%');
});

test("hovering along a film's strip doesn't shift the page as captions change", async ({ page, isMobile, browserName }) => {
	test.skip(isMobile || browserName === 'webkit', 'a mouse hover, measured with layout-shift entries, which WebKit lacks');
	await page.addInitScript(() => {
		window.__shifts = [];
		new PerformanceObserver((list) => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.__shifts.push(e.value); }).observe({ type: 'layout-shift', buffered: true });
	});
	await page.goto('/films/roma-2018/');
	await page.waitForLoadState('networkidle');
	const strip = page.locator('canvas.strip');
	await strip.scrollIntoViewIfNeeded();
	const box = (await strip.boundingBox())!;
	await page.evaluate(() => { window.__shifts = []; });
	for (let pass = 0; pass < 2; pass++) for (let x = 0.02; x < 0.98; x += 0.02) await page.mouse.move(box.x + box.width * (pass ? 1 - x : x), box.y + box.height / 2);
	expect(await page.evaluate(() => window.__shifts.reduce((a, b) => a + b, 0))).toBeLessThanOrEqual(0.02);
});

test("every numbers chart opens as a table of its figures, and Esc closes the hover card", async ({ page, isMobile }) => {
	await page.goto('/numbers/');
	const folds = page.locator('details.data');
	const count = await folds.count();
	expect(count).toBeGreaterThan(5);
	for (let i = 0; i < count; i++) {
		const fold = folds.nth(i);
		await fold.locator('summary').click();
		await expect(fold.locator('table tbody tr').first()).toBeVisible();
		await expect(fold.locator('.tablewrap')).toHaveAttribute('tabindex', '0');
	}
	if (isMobile) return;
	await page.locator('#c-year [data-slug]').first().hover();
	await expect(page.locator('.hc')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.locator('.hc')).toBeHidden();
});

test("a film page's year scatter labels its decades under the dots", async ({ page }) => {
	await page.goto('/films/parasite-2019/');
	const among = page.locator('canvas[data-v=among]');
	await among.scrollIntoViewIfNeeded();
	await expect.poll(() => among.evaluate((c) => {
		// the decade labels' rows: 12 to 4 px above the bottom, below the 0% row of dots
		const ctx = c.getContext('2d'), px = c.height / c.clientHeight;
		const { data } = ctx.getImageData(0, Math.round(c.height - 12 * px), c.width, Math.round(8 * px));
		let dark = 0;
		// opaque and dark: a canvas not drawn yet is transparent black, which would pass
		for (let i = 0; i < data.length; i += 4) if (data[i + 3] === 255 && data[i] + data[i + 1] + data[i + 2] < 300) dark++;
		return dark;
	})).toBeGreaterThan(50);
});

test('Back from a film returns the numbers page to the section that was on screen', async ({ page }) => {
	await page.goto('/numbers/');
	const section = page.locator('#by-decade');
	await section.scrollIntoViewIfNeeded();
	const before = await section.evaluate((el) => Math.round(el.getBoundingClientRect().top));
	await page.goto('/films/parasite-2019/');
	await page.goBack();
	await expect.poll(() => section.evaluate((el) => Math.round(el.getBoundingClientRect().top))).toBe(before);
});
