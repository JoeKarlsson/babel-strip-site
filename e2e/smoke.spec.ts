// The paths a visitor takes, on the built site, on desktop, Pixel and iPhone: no errors, the search works,
// a film page draws its strip and table, and axe finds no serious or critical accessibility problems.
import { gzipSync } from 'node:zlib';
import lighthouse from '../lighthouserc.json' with { type: 'json' };
import sharp from 'sharp';
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['/', '/films/', '/films/the-godfather-part-ii-1974/', '/films/parasite-2019/', '/numbers/', '/how-it-works/', '/privacy/', '/genres/', '/genres/war/', '/directors/francis-ford-coppola/', '/years/', '/years/1994/', '/languages/', '/languages/italian/'];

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
	// The six winners, two per era, each with its strip drawn
	await expect(page.locator('.lost .fcards li')).toHaveCount(6);
	await expect(page.locator('.lost .fcards a[href="/films/parasite-2019/"]')).toBeVisible();
	await expect.poll(() => page.locator('.lost .fcards canvas').evaluateAll((cs) => cs.filter((c) => c.width > 0).length)).toBe(6);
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
	// the playhead holds at minute 0 until the clock runs, so Home changes nothing, as on a slow phone
	await page.clock.install();
	await page.goto('/');
	const track = page.getByRole('slider', { name: 'Minute of Babel' });
	await track.focus();
	await page.keyboard.press('Home');
	await page.clock.runFor(1000);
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

test('every footer link is a 44 px tap target on a phone', async ({ page, isMobile }) => {
	test.skip(!isMobile, 'touch sizes');
	await page.goto('/privacy/');
	// a link inside the About sentence is inline text, which the target-size rule leaves alone
	const heights = await page.locator('footer a').evaluateAll((links) => links
		.filter((a) => !a.closest('.fcols p'))
		.map((a) => [a.textContent, a.getBoundingClientRect().height]));
	expect(heights.length).toBeGreaterThan(8);
	expect(heights.filter(([, h]) => (h as number) < 44)).toEqual([]);
});

test('clicking a film on the wall opens its film page', async ({ page, isMobile }) => {
	test.skip(isMobile, 'on touch screens the first tap lifts the row and the second opens the page');
	await page.goto('/');
	const wall = page.locator('canvas[data-era]').first();
	await wall.scrollIntoViewIfNeeded();
	await wall.click({ position: { x: 200, y: 2 } });
	await expect(page).toHaveURL(/\/films\/[^/]+\/$/);
	await expect(page.locator('h1')).toBeVisible();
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

test("a film page's language opens that language's page, listing every film with it", async ({ page }) => {
	await page.goto('/films/life-is-beautiful-1998/');
	await page.locator('.lrow[data-code=it] .lpage').click();
	await expect(page).toHaveURL(/\/languages\/italian\/$/);
	await expect(page.locator('h1')).toContainText('Italian');
	// 27 with 3 s or more of Italian, judged on unrounded seconds (CODA's 2.5 s doesn't count)
	await expect(page.locator('.fcards a')).toHaveCount(27);
	await page.locator('[data-sort=share]').click();
	await expect(page.locator('.fcards b').first()).toHaveText('Life Is Beautiful');
	await expect(page.locator('.fcards .small').first()).toContainText('min of Italian');
});

test("a language that never fills a whole minute lights nothing on its wall, not every language", async ({ page }) => {
	await page.goto('/languages/corsican/');
	await expect(page.locator('.gwall-note')).toContainText('never fills a whole minute');
	await page.locator('.fcards canvas').first().scrollIntoViewIfNeeded();
	// the card strip: no pixel in the ink colour, which marks the page's language
	const inked = () => page.locator('.fcards canvas').first().evaluate((c: HTMLCanvasElement) => {
		if (c.width === 300) return null;
		const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
		for (let i = 0; i < d.length; i += 4) if (d[i] < 40 && d[i + 1] < 40 && d[i + 2] < 40 && d[i + 3] > 200) return true;
		return false;
	});
	await expect.poll(inked).toBe(false);
});

test("a film page's See all opens its year's page", async ({ page }) => {
	await page.goto('/films/forrest-gump-1994/');
	await page.locator('.seeall').click();
	await expect(page).toHaveURL(/\/years\/1994\/$/);
});

test("a group's sort puts the most talk not in English first, and back", async ({ page }) => {
	await page.goto('/genres/war/');
	const first = () => page.locator('.fcards b').first().textContent();
	expect(await first()).toBe('The Zone of Interest');
	await page.locator('[data-sort=share]').click();
	expect(await first()).toBe('All Quiet on the Western Front');
	await page.locator('[data-sort=year]').click();
	expect(await first()).toBe('The Zone of Interest');
});

test("pointing at a group's wall names the film in that row, and a click opens it", async ({ page, isMobile }) => {
	test.skip(isMobile, 'a mouse hover; touch names the film on the first tap');
	await page.goto('/genres/war/');
	const wall = page.locator('.gwall');
	await wall.scrollIntoViewIfNeeded();
	// the wall listens for the pointer once the film index has loaded, the same moment it draws; a hover before that is lost
	await expect.poll(() => wall.locator('canvas').evaluate((c: HTMLCanvasElement) => c.width !== 300)).toBe(true);
	// the first row is The Zone of Interest, newest first
	await wall.hover({ position: { x: 100, y: 8 } });
	await expect(page.locator('.tip')).toContainText('The Zone of Interest');
	await wall.click({ position: { x: 100, y: 8 } });
	await expect(page).toHaveURL(/\/films\/the-zone-of-interest-2023\/$/);
});

test("pointing at a dot on an index page's ruler names its film, and a click opens it", async ({ page, isMobile }) => {
	test.skip(isMobile, 'a mouse hover; touch names the film on the first tap');
	await page.goto('/years/');
	const ruler = page.locator('.rrows canvas').first();
	await expect.poll(() => ruler.evaluate((c: HTMLCanvasElement) => c.width !== 300)).toBe(true);
	// the top row is 2025, newest first: its films with no other language sit at 0%, the ruler's left end
	await ruler.hover({ position: { x: 9, y: 18 } });
	await expect(page.locator('.tip')).toContainText('2025');
	await ruler.click({ position: { x: 9, y: 18 } });
	await expect(page).toHaveURL(/\/films\/[^/]+-2025\/$/);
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

test("every numbers chart has a table of its figures for screen readers, hidden; only genre and director names take Tab, and their table shows with the focus; Esc closes the hover card", async ({ page, isMobile }) => {
	await page.goto('/numbers/');
	const holders = page.locator('.data[data-for]');
	const count = await holders.count();
	expect(count).toBeGreaterThan(5);
	const keyboard = ['c-genre', 'c-dir'];
	for (let i = 0; i < count; i++) {
		const holder = holders.nth(i);
		await expect(holder.locator('table tbody tr').first()).toBeAttached();
		expect(await holder.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(1);
		const tabbable = await holder.locator('a:not([tabindex="-1"])').count();
		if (keyboard.includes(await holder.getAttribute('data-for'))) expect(tabbable).toBeGreaterThan(0); else expect(tabbable).toBe(0);
	}
	await expect(page.getByRole('table', { name: 'Page vs screen, as a table' })).toBeAttached();
	await expect(page.getByRole('table', { name: 'How far to trust these, as a table' })).toBeAttached();
	// a genre's name takes the focus and its table comes into view, so the keyboard never lands on an invisible link
	const genres = page.locator('.data[data-for="c-genre"]');
	await genres.locator('th a').first().focus();
	expect(await genres.evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(100);
	if (isMobile) return;
	await page.locator('#c-year [data-slug]').last().hover(); // the last dot is drawn on top, so no other covers it
	await expect(page.locator('.hc')).toBeVisible();
	await page.keyboard.press('Escape');
	await expect(page.locator('.hc')).toBeHidden();
});

test("the site bar's wordmark strip starts and ends at the brackets' ink, from the rendered pixels", async ({ page }) => {
	await page.goto('/privacy/');
	await page.evaluate(() => document.fonts.ready);
	// a margin round the mark, so ink drawn past its box counts
	const box = (await page.locator('header.site .mark svg').boundingBox())!;
	const png = await page.screenshot({ clip: { x: box.x - 8, y: box.y - 4, width: box.width + 16, height: box.height + 8 } });
	const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
	const dark = (x, y) => data[(y * info.width + x) * 3] < 128;
	const inkRows = [...Array(info.height).keys()].filter((y) => [...Array(info.width).keys()].some((x) => dark(x, y)));
	// the strip is the last block of dark rows; the letters, brackets included, are the rows above the gap before it
	const gapAt = inkRows.findLastIndex((y, i) => i > 0 && y - inkRows[i - 1] > 1);
	const edges = (rows) => {
		const xs = rows.flatMap((y) => [...Array(info.width).keys()].filter((x) => dark(x, y)));
		return [Math.min(...xs), Math.max(...xs)];
	};
	const [letterLeft, letterRight] = edges(inkRows.slice(0, gapAt)), [stripLeft, stripRight] = edges(inkRows.slice(gapAt));
	const px = info.width / (box.width + 16);
	expect(Math.abs(stripLeft - letterLeft) / px).toBeLessThanOrEqual(1);
	expect(Math.abs(stripRight - letterRight) / px).toBeLessThanOrEqual(1);
});

test("the site bar is one row on a desktop, the wordmark's strip and the search's rule on one line", async ({ page }) => {
	for (const width of [800, 900, 1440]) {
		await page.setViewportSize({ width, height: 600 });
		await page.goto('/films/parasite-2019/');
		const bottom = async (selector: string) => { const b = (await page.locator(selector).boundingBox())!; return b.y + b.height; };
		expect(Math.abs((await bottom('header.site .search')) - (await bottom('header.site .mark svg'))), `${width}px`).toBeLessThanOrEqual(1);
	}
});

test('the buttons above "Every film" move the same dots into each view and say its question', async ({ page }) => {
	await page.goto('/numbers/');
	const dots = page.locator('#c-year g.dot'), first = dots.first();
	await expect(first).toBeAttached();
	const count = await dots.count();
	const at = () => first.evaluate((g) => { const r = g.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; });
	const before = await at();
	const button = page.getByRole('button', { name: 'By decade' });
	await button.click();
	await expect(button).toHaveAttribute('aria-pressed', 'true');
	await expect(page.locator('#c-year-say')).toHaveText('Which decades had more other languages?');
	await expect.poll(at).not.toEqual(before);
	expect(await dots.count()).toBe(count);
});

test("the numbers page's genre bars and director names open their pages", async ({ page, isMobile }) => {
	test.skip(isMobile, 'on touch screens the first tap shows the tip and the second opens the page');
	await page.goto('/numbers/');
	await page.locator('#c-genre rect[data-href="/genres/war/"]').first().click();
	await expect(page).toHaveURL(/\/genres\/war\/$/);
	await page.goto('/numbers/');
	// a hovered name is underlined, not outlined: an outline smeared the letters
	const name = page.locator('#c-dir text[data-href="/directors/ang-lee/"]');
	await name.hover();
	expect(await name.evaluate((el) => getComputedStyle(el).strokeWidth)).not.toBe('3px');
	await name.click();
	await expect(page).toHaveURL(/\/directors\/ang-lee\/$/);
});

test("the numbers page's language bars and names open their language's page", async ({ page, isMobile }) => {
	test.skip(isMobile, 'on touch screens the first tap shows the tip and the second opens the page');
	await page.goto('/numbers/');
	await page.locator('#c-lang rect[data-href="/languages/italian/"]').first().click();
	await expect(page).toHaveURL(/\/languages\/italian\/$/);
	await page.goto('/numbers/');
	await page.locator('#c-declang text[data-href="/languages/korean/"]').click();
	await expect(page).toHaveURL(/\/languages\/korean\/$/);
});

test("the browse row is one line on a 390 px phone", async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/languages/');
	// measured in the site's font, which can arrive after the page has loaded
	await page.evaluate(() => document.fonts.load('700 14px "Bricolage Grotesque"'));
	const tops = await page.locator('.gnav a').evaluateAll((links) => new Set(links.map((a) => Math.round(a.getBoundingClientRect().top))).size);
	expect(tops).toBe(1);
});

test("Page vs screen's film names open their films, and the languages by decade say what each square is", async ({ page, isMobile }) => {
	test.skip(isMobile, 'on touch screens the first tap shows the card and the second opens the page');
	await page.goto('/numbers/');
	const square = page.locator('#c-declang rect').first();
	await square.hover();
	await expect(page.locator('.tip')).toContainText('Italian, 1970s');
	await page.locator('#c-page text.lab', { hasText: /^Traffic$/ }).click();
	await expect(page).toHaveURL(/\/films\/traffic-2000\/$/);
});

test("a film page's nominees chart names the film and moves its dots between views", async ({ page }) => {
	await page.goto('/films/parasite-2019/');
	const chart = page.locator('.among');
	await chart.scrollIntoViewIfNeeded();
	await expect(chart.locator('text.me')).toHaveText(/^Parasite, /);
	for (const decade of ['1970', '1990', '2010']) await expect(chart.locator('text.tick', { hasText: decade })).toBeVisible();
	const me = chart.locator('text.me');
	const at = () => me.evaluate((t) => Math.round(t.getBoundingClientRect().x));
	const before = await at();
	await page.locator('.mod').filter({ has: chart }).getByRole('button', { name: 'By genre' }).click();
	await expect(page.locator('[data-among-say]')).toHaveText('Which genres speak other languages? Parasite is the green dot.');
	await expect.poll(at).not.toBe(before);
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

// CI's Lighthouse caps each page it checks at a total size (300 KB for /numbers/), and only runs at deploy, after the e2e
// step: on 2026-12-02 round 4 went 10 KB over and blocked every deploy for hours. This adds up the same files, gzipped,
// so a local run catches it first.
for (const path of lighthouse.ci.collect.url) {
	const budget = lighthouse.ci.assert.assertMatrix.find((m) => new RegExp(m.matchingUrlPattern).test(path))!.assertions['resource-summary:total:size'][1].maxNumericValue;
	test(`${path} weighs under its Lighthouse budget`, async ({ page, request }, info) => {
		test.skip(info.project.name !== 'desktop', 'one measure is enough');
		await page.setViewportSize({ width: 412, height: 823 }); // Lighthouse's phone
		await page.goto(path);
		await page.waitForLoadState('networkidle');
		const urls = await page.evaluate(() => [location.href, ...performance.getEntriesByType('resource').map((r) => r.name)]);
		let total = 0;
		for (const url of new Set(urls)) {
			const response = await request.get(url);
			// Lighthouse counts each response's headers too: about 300 bytes on each of some 40 files
			total += gzipSync(await response.body()).length + response.headersArray().reduce((sum, { name, value }) => sum + name.length + value.length + 4, 17);
		}
		expect(total).toBeLessThan(budget);
	});
}
