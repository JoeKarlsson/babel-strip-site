// The paths a visitor takes, on the built site, on desktop, Pixel and iPhone: no errors, the search works,
// a film page draws its strip and table, and axe finds no serious or critical accessibility problems.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const PAGES = ['/', '/films/the-godfather-part-ii-1974/', '/films/parasite-2019/', '/how-it-works/'];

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
		const { violations } = await new AxeBuilder({ page }).analyze();
		const bad = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
		expect(bad.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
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
