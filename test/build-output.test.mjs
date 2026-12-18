// Checks every built page in dist/ (run `npm run build` first): one page per film, one h1, a title and
// description, the CSP, no inline scripts or style attributes the CSP would block, no release-name leaks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { STILL_WIDTHS } from '../src/lib/format.mjs';

const DIST = new URL('../dist/', import.meta.url).pathname;
if (!existsSync(DIST)) throw new Error('dist/ is missing: run `npm run build` first');
const films = JSON.parse(readFileSync(new URL('../src/data/generated/films.json', import.meta.url), 'utf8')).films;

const htmlFiles = (dir) => readdirSync(dir).flatMap((name) => {
	const path = join(dir, name);
	return statSync(path).isDirectory() ? htmlFiles(path) : name.endsWith('.html') ? [path] : [];
});
const pages = htmlFiles(DIST).map((file) => ({ path: '/' + relative(DIST, file).replace(/index\.html$/, ''), html: readFileSync(file, 'utf8') }));

test('every film has a page', () => {
	for (const f of films) assert.ok(existsSync(join(DIST, `films/${f.slug}/index.html`)), `no page for ${f.title}`);
});

const meta = (html, pattern) => html.match(pattern)?.[1];
const indexable = pages.filter(({ html }) => !/<meta name="robots" content="noindex"/.test(html));

test('every page has one h1, a title, a short description, a canonical, a share image that exists, and the CSP', () => {
	for (const { path, html } of pages) {
		assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${path}: h1 count`);
		assert.match(html, /<title>[^<]+<\/title>/, `${path}: title`);
		const description = meta(html, /<meta name="description" content="([^"]+)"/);
		assert.ok(description && description.length <= 160, `${path}: description of ${description?.length} characters`);
		assert.match(html, /http-equiv="Content-Security-Policy"/, `${path}: CSP`);
		assert.match(html, /<meta name="color-scheme" content="only light">/, `${path}: color-scheme`);
		assert.match(html, /<meta name="darkreader-lock">/, `${path}: darkreader-lock`);
		const image = meta(html, /<meta property="og:image" content="([^"]+)"/);
		assert.ok(image?.startsWith('https://babel.joekarlsson.com/') && existsSync(join(DIST, new URL(image).pathname)), `${path}: og:image ${image}`);
	}
	for (const { path, html } of indexable) assert.equal(meta(html, /<link rel="canonical" href="([^"]+)"/), `https://babel.joekarlsson.com${path}`, `${path}: canonical`);
});

test('every page shares a card of its own, which the build made, and no card page ships', () => {
	const seen = new Map();
	for (const { path, html } of pages) {
		const image = meta(html, /<meta property="og:image" content="([^"]+)"/);
		assert.match(image ?? '', /^https:\/\/babel\.joekarlsson\.com\/share\/.+\.jpg$/, path);
		assert.ok(existsSync(join(DIST, new URL(image).pathname)), `${path}: ${image} isn't in dist/`);
		assert.ok(!seen.has(image), `${path} and ${seen.get(image)} share ${image}`);
		seen.set(image, path);
	}
	assert.ok(!existsSync(join(DIST, 'share-cards')), 'dist/share-cards/ should be deleted after the screenshots');
});

test('no two indexable pages share a title or a description', () => {
	for (const pattern of [/<title>([^<]+)<\/title>/, /<meta name="description" content="([^"]+)"/]) {
		const seen = new Map();
		for (const { path, html } of indexable) {
			const value = meta(html, pattern);
			assert.ok(!seen.has(value), `${path} and ${seen.get(value)} share "${value}"`);
			seen.set(value, path);
		}
	}
});

test('the sitemap lists every indexable page and nothing else', () => {
	const listed = [...readFileSync(join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/babel\.joekarlsson\.com([^<]+)<\/loc>/g)].map((m) => m[1]).sort();
	assert.deepEqual(listed, indexable.map(({ path }) => path).sort());
	assert.match(readFileSync(join(DIST, 'sitemap.xml'), 'utf8'), /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
	assert.match(readFileSync(join(DIST, 'robots.txt'), 'utf8'), /^Sitemap: https:\/\/babel\.joekarlsson\.com\/sitemap\.xml$/m);
});

test('every internal link and asset resolves to a built file', () => {
	const missing = [];
	for (const { path, html } of pages) {
		for (const [, ref] of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
			for (const part of ref.split(',')) {
				const url = part.trim().split(/\s+/)[0];
				if (!url.startsWith('/') || url.startsWith('//')) continue;
				const file = decodeURIComponent(url.split(/[?#]/)[0]);
				if (!existsSync(file.endsWith('/') ? join(DIST, file, 'index.html') : join(DIST, file))) missing.push(`${path} -> ${url}`);
			}
		}
	}
	assert.deepEqual(missing, []);
});

test("security.txt has a contact and won't expire in the next 30 days", () => {
	const txt = readFileSync(join(DIST, '.well-known/security.txt'), 'utf8');
	assert.match(txt, /^Contact: https:\/\//m);
	const days = (new Date(txt.match(/^Expires: (.+)$/m)[1]) - Date.now()) / 86_400_000;
	assert.ok(days > 30, `security.txt expires in ${Math.round(days)} days: renew it`);
});

test('no inline scripts or style attributes, which the CSP blocks', () => {
	for (const { path, html } of pages) {
		const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/(?:ld\+)?json")[^>]*>/g)];
		assert.equal(inline.length, 0, `${path}: inline script ${inline[0]?.[0]}`);
		assert.doesNotMatch(html, /\sstyle="/, `${path}: style attribute`);
	}
});

test('no release names in anything shipped', () => {
	// Media files' title tags carry release names
	const leak = /\b(BluRay|1080p|720p|x264|x265|WEB-DL|WEBRip|REMUX)\b|\.mkv\b/i;
	for (const { path, html } of pages) assert.doesNotMatch(html, leak, path);
});

test('every film has its stills, and no page loads an image from another site', () => {
	for (const f of films.filter((film) => film.backdrop)) {
		for (const name of STILL_WIDTHS.map((w) => `${f.id}-${w}.webp`)) assert.ok(existsSync(join(DIST, 'stills', name)), `${f.title}: no ${name}`);
	}
	for (const { path, html } of pages) assert.doesNotMatch(html, /<img[^>]+src="https?:/, `${path}: an image from another site`);
});

test('every link ships with an href, so crawlers and the prefetcher can follow it before any script runs', () => {
	for (const { path, html } of pages) {
		const bare = html.match(/<a(?=[\s>])(?![^>]*\shref=)[^>]*>/g) ?? [];
		assert.deepEqual(bare, [], `${path}: links without an href`);
	}
});

test("the privacy page carries TMDB's required credit and logo, since the stills come from its API", () => {
	const html = pages.find((p) => p.path === '/privacy/').html;
	assert.match(html, /This product uses the TMDB API but is not endorsed or certified by TMDB\./);
	assert.match(html, /<img src="\/tmdb-logo\.svg"/);
});

test('every slider ships with its value, before any script runs', () => {
	// axe flagged the film strip on a busy iPhone run: its value was only set once film.js ran
	for (const { path, html } of pages) {
		for (const [tag] of html.matchAll(/<[^>]+role="slider"[^>]*>/g)) assert.match(tag, /aria-valuenow="\d+"/, `${path}: ${tag}`);
	}
});

test("each film page's still loads first: high priority, a srcset, never lazy", () => {
	for (const { path, html } of pages.filter((p) => /^\/films\/[^/]+\/$/.test(p.path))) {
		const img = html.match(/<div class="screen"><img[^>]*>/)?.[0];
		assert.ok(img, `${path}: no still`);
		assert.match(img, /fetchpriority="high"/, path);
		assert.match(img, /srcset="/, path);
		assert.doesNotMatch(img, /loading="lazy"/, path);
	}
});

test('every page but the privacy page and the 404 carries JSON-LD whose url is its canonical; list pages list every item', () => {
	const ld = (html) => { const m = html.match(/<script type="application\/ld\+json">(.+?)<\/script>/); return m && JSON.parse(m[1]); };
	for (const { path, html } of indexable.filter(({ path }) => path !== '/privacy/')) {
		const data = ld(html);
		assert.ok(data?.['@type'], `${path}: no JSON-LD`);
		assert.equal(data.url, `https://babel.joekarlsson.com${path}`, `${path}: JSON-LD url`);
		if (data['@type'] !== 'CollectionPage') continue;
		const links = new Set([...html.matchAll(/<a href="(\/(?:films|genres|directors|years|languages)\/[^"]+)"/g)].map((m) => `https://babel.joekarlsson.com${m[1]}`));
		assert.equal(data.mainEntity.numberOfItems, data.mainEntity.itemListElement.length, `${path}: item count`);
		for (const item of data.mainEntity.itemListElement) assert.ok(links.has(item.url), `${path}: lists ${item.url} but doesn't link it`);
	}
});

test('every genre, director, year and language page carries the strip key for its wall and cards', () => {
	const groups = pages.filter(({ path }) => /^\/(genres|directors|years|languages)\/[^/]+\/$/.test(path));
	assert.ok(groups.length > 50, `${groups.length} group pages`);
	for (const { path, html } of groups) assert.match(html, /class="film-key"[^]*No one talking/, `${path}: no strip key`);
});

test("the footer's Explore column links every page in the Browse row", () => {
	const html = pages.find(({ path }) => path === '/genres/').html;
	const hrefs = (block) => [...(block ?? '').matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
	const browse = hrefs(html.match(/<nav class="gnav"[^]*?<\/nav>/)?.[0]);
	const footer = hrefs(html.match(/<footer[^]*?<\/footer>/)?.[0]);
	assert.ok(browse.length >= 5, `${browse.length} links in the Browse row`);
	for (const href of browse) assert.ok(footer.includes(href), `the footer has no link to ${href}`);
});

// Google dropped the hubs as "Crawled - currently not indexed" (Search Console, 2026-12-18): a crawler must reach each
// one, and read the numbers, from the HTML alone, before any script runs.
const HUBS = ['/films/', '/genres/', '/directors/', '/years/', '/languages/', '/numbers/', '/how-it-works/'];
test('every indexable page links every hub in its HTML', () => {
	for (const { path, html } of indexable) for (const hub of HUBS) assert.ok(html.includes(`href="${hub}"`), `${path} has no link to ${hub}`);
});

test("the numbers page ships every chart's figures in its HTML, each table captioned after its section, and links every film", () => {
	const html = pages.find(({ path }) => path === '/numbers/').html;
	const holders = [...html.matchAll(/<div class="data sr-only" data-for="([^"]+)">([^]*?)<\/div>/g)];
	assert.ok(holders.length >= 11, `${holders.length} chart tables`);
	for (const [, id, table] of holders) {
		assert.ok((table.match(/<tr>/g) ?? []).length > 1, `${id}: no rows`);
		const caption = table.match(/<caption>([^<]+), as a table<\/caption>/)?.[1];
		const section = html.slice(0, html.indexOf(`data-for="${id}"`)).match(/<h2[^>]*>([^<]+)<\/h2>(?![^]*<h2)/)?.[1];
		assert.equal(caption?.replaceAll("&#39;", "'"), section, `${id}: caption`);
	}
	for (const f of films) assert.ok(html.includes(`href="/films/${f.slug}/"`), `/numbers/ has no link to ${f.title}`);
});
