// Copies each film's TMDB still once and writes the sizes the site serves from its own origin:
// public/stills/<imdb>-<width>.webp for the pages, and <imdb>-share.jpg (1200x630) for link previews.
// TMDB's originals are kept in .cache/tmdb/ so a rebuild downloads nothing new. Neither folder is committed.
//
// Usage: npm run data   (runs this after build-data.mjs)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import sharp from 'sharp';
import { STILL_WIDTHS } from '../src/lib/format.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const CACHE = join(ROOT, '.cache/tmdb');
const OUT = join(ROOT, 'public/stills');
mkdirSync(CACHE, { recursive: true });
mkdirSync(OUT, { recursive: true });

const tmdb = JSON.parse(readFileSync(join(ROOT, 'src/data/tmdb.json'), 'utf8'));

async function original(backdrop) {
	const file = join(CACHE, basename(backdrop));
	if (!existsSync(file)) {
		const response = await fetch(`https://image.tmdb.org/t/p/w1280${backdrop}`);
		if (!response.ok) throw new Error(`TMDB answered ${response.status} for ${backdrop}`);
		writeFileSync(file, Buffer.from(await response.arrayBuffer()));
	}
	return file;
}

async function build([id, { backdrop }]) {
	if (!backdrop) return 0;
	const targets = [
		...STILL_WIDTHS.map((width) => [join(OUT, `${id}-${width}.webp`), (img) => img.resize({ width }).webp({ quality: 72 })]),
		[join(OUT, `${id}-share.jpg`), (img) => img.resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82, mozjpeg: true })],
	].filter(([path]) => !existsSync(path));
	if (!targets.length) return 0;
	const source = await original(backdrop);
	await Promise.all(targets.map(([path, encode]) => encode(sharp(source)).toFile(path)));
	return targets.length;
}

// Eight at a time: quick, and gentle on TMDB's image servers
const queue = Object.entries(tmdb);
let written = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
	for (let job = queue.shift(); job; job = queue.shift()) {
		const count = await build(job);
		written += count;
	}
}));
console.log(`stills: ${written} files written, ${Object.keys(tmdb).length} films`);
