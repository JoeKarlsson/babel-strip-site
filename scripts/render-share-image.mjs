// Renders public/og.jpg, the 1200x630 link preview for every page without a still of its own: the home page's
// first screen, as the built site draws it. Run after changing that screen: `npm run build && npm run og`
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import sharp from 'sharp';

const port = 4603;
// --ignore-lock keeps the server in the foreground, so this script owns it and stops it
const server = spawn('npx', ['astro', 'preview', '--port', String(port), '--ignore-lock'], { stdio: 'ignore' });
try {
	const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
	// A desktop-sized first screen drawn at 3/4 scale, so the stills sit where they do on a computer
	// Reduced motion shows the first screen's strip finished, every label on, instead of wherever its playhead is
	const page = await browser.newPage({ viewport: { width: 1600, height: 840 }, deviceScaleFactor: 0.75, reducedMotion: 'reduce' });
	for (let tries = 0; ; tries++) {
		try { await page.goto(`http://localhost:${port}/`, { waitUntil: 'networkidle' }); break; }
		catch (error) { if (tries > 30) throw error; await new Promise((r) => setTimeout(r, 1000)); }
	}
	await page.evaluate(() => document.fonts.ready);
	// The card is the first screen below the site header: the headline, the still and the labeled strip. The window
	// grows by the header's height, so that screen is exactly 1600x840 (1200x630 drawn)
	const headerHeight = await page.locator('header.site').evaluate((header) => header.offsetHeight);
	await page.setViewportSize({ width: 1600, height: 840 + headerHeight });
	await page.waitForLoadState('networkidle');
	const png = await page.screenshot({ clip: { x: 0, y: headerHeight, width: 1600, height: 840 } });
	await sharp(png).resize(1200, 630).jpeg({ quality: 85, mozjpeg: true }).toFile(new URL('../public/og.jpg', import.meta.url).pathname);
	await browser.close();
	console.log('wrote public/og.jpg');
} finally {
	server.kill();
}
