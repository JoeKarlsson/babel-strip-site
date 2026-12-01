// Checks every built page in dist/ (run `npm run build` first): one page per film, one h1, a title and
// description, the CSP, no inline scripts or style attributes the CSP would block, no release-name leaks.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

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

test('every page has one h1, a title, a description and the CSP', () => {
	for (const { path, html } of pages) {
		assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${path}: h1 count`);
		assert.match(html, /<title>[^<]+<\/title>/, `${path}: title`);
		assert.match(html, /<meta name="description" content="[^"]+"/, `${path}: description`);
		assert.match(html, /http-equiv="Content-Security-Policy"/, `${path}: CSP`);
	}
});

test('no inline scripts or style attributes, which the CSP blocks', () => {
	for (const { path, html } of pages) {
		const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/json")[^>]*>/g)];
		assert.equal(inline.length, 0, `${path}: inline script ${inline[0]?.[0]}`);
		assert.doesNotMatch(html, /\sstyle="/, `${path}: style attribute`);
	}
});

test('no release names in anything shipped', () => {
	// Media files' title tags carry release names; TMDB image file names can contain these letters by chance, so
	// only page text outside image URLs is checked
	const leak = /\b(BluRay|1080p|720p|x264|x265|WEB-DL|WEBRip|REMUX|RARBG)\b|\.mkv\b/i;
	for (const { path, html } of pages) assert.doesNotMatch(html.replace(/https:\/\/image\.tmdb\.org\/[^"' )]+/g, ''), leak, path);
});
