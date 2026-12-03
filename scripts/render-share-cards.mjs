// Screenshots each page's link-preview card (src/pages/share-cards/) to dist/share/<card>.jpg, then deletes the card
// pages from dist/ so only the images ship. Runs after `astro build`, as part of `npm run build`.
// A card whose page and still haven't changed comes from .cache/share-cards/ instead of a new screenshot.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = join(ROOT, 'dist'), CARDS = join(DIST, 'share-cards'), OUT = join(DIST, 'share'), CACHE = join(ROOT, '.cache/share-cards');
const PORT = 4604, PARALLEL = 4;

const htmlFiles = (dir) => readdirSync(dir).flatMap((name) => {
	const path = join(dir, name);
	return statSync(path).isDirectory() ? htmlFiles(path) : name === 'index.html' ? [path] : [];
});
if (!existsSync(CARDS)) throw new Error('dist/share-cards/ is missing: run `astro build` first');
const cards = htmlFiles(CARDS).map((file) => relative(CARDS, dirname(file)));

// What a card looks like depends on its page, the files that page loads (styles, the still) and the fonts
const fonts = readdirSync(join(ROOT, 'public/fonts')).map((name) => readFileSync(join(ROOT, 'public/fonts', name)));
function hashOf(card) {
	const html = readFileSync(join(CARDS, card, 'index.html'), 'utf8');
	const hash = createHash('sha256').update(html);
	for (const [, path] of html.matchAll(/(?:src|href)="(\/[^"]+\.(?:css|webp))"/g)) hash.update(readFileSync(join(DIST, path)));
	for (const font of fonts) hash.update(font);
	return hash.digest('hex').slice(0, 24);
}

mkdirSync(CACHE, { recursive: true });
const jobs = cards.map((card) => ({ card, hash: hashOf(card) }));
const missing = jobs.filter(({ hash }) => !existsSync(join(CACHE, `${hash}.jpg`)));

if (missing.length) {
	// --ignore-lock keeps the server in the foreground, so this script owns it and stops it
	const server = spawn('npx', ['astro', 'preview', '--port', String(PORT), '--ignore-lock'], { cwd: ROOT, stdio: 'ignore' });
	try {
		const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
		const queue = [...missing];
		await Promise.all(Array.from({ length: PARALLEL }, async () => {
			const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
			for (let job; (job = queue.shift());) {
				for (let tries = 0; ; tries++) {
					try { await page.goto(`http://localhost:${PORT}/share-cards/${job.card}/`, { waitUntil: 'load' }); break; }
					catch (error) { if (tries > 30) throw error; await new Promise((r) => setTimeout(r, 1000)); }
				}
				await page.waitForSelector('body[data-ready]');
				writeFileSync(join(CACHE, `${job.hash}.jpg`), await page.screenshot({ type: 'jpeg', quality: 82 }));
			}
		}));
		await browser.close();
	} finally {
		server.kill();
	}
}

for (const { card, hash } of jobs) {
	mkdirSync(dirname(join(OUT, `${card}.jpg`)), { recursive: true });
	copyFileSync(join(CACHE, `${hash}.jpg`), join(OUT, `${card}.jpg`));
}
// Cards no page uses any more would only grow the cache
const used = new Set(jobs.map(({ hash }) => `${hash}.jpg`));
for (const name of readdirSync(CACHE)) if (!used.has(name)) rmSync(join(CACHE, name));
rmSync(CARDS, { recursive: true });
console.log(`share cards: ${jobs.length} written to dist/share/ (${missing.length} drawn, ${jobs.length - missing.length} from the cache)`);
