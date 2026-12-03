// The committed media scripts/build-media.mjs wrote: every film media.json names has its frames and captions on disk
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const media = JSON.parse(readFileSync('src/data/media.json', 'utf8'));

test('each film with frames has one per minute', () => {
	for (const [id, minutes] of Object.entries(media.frames)) assert.equal(readdirSync(`public/frames/${id}`).length, minutes, id);
});

test('each film with captions has its file, at most one line a minute, none in English', () => {
	for (const id of media.captions) {
		const { lines } = JSON.parse(readFileSync(`src/data/captions/${id}.json`, 'utf8'));
		const minutes = lines.map(([a]) => Math.floor(a / 60));
		assert.equal(new Set(minutes).size, minutes.length, `${id} has two lines in one minute`);
		assert.ok(lines.every(([, , code]) => code !== 'en' && code !== 'uncertain'), id);
	}
	assert.ok(media.captions.every((id) => existsSync(`src/data/captions/${id}.json`)));
});

test('each film with scene stills has one per scene card, named by its second', async () => {
	const { othersOf, scenesOf } = await import('../src/lib/film.mjs');
	const films = JSON.parse(readFileSync('src/data/generated/films.json', 'utf8')).films;
	for (const id of media.scenes) {
		const f = films.find((g) => g.id === id);
		const { windows } = JSON.parse(readFileSync(`src/data/generated/films/${id}.json`, 'utf8'));
		const lines = media.captions.includes(id) ? JSON.parse(readFileSync(`src/data/captions/${id}.json`, 'utf8')).lines : [];
		const wanted = scenesOf(windows, othersOf(f), lines).top.map((s) => `${s.still}.webp`).sort();
		assert.deepEqual(readdirSync(`public/scenes/${id}`).sort(), [...new Set(wanted)].sort(), id);
	}
});

test('every caption line has its English: the film\'s subtitle or our translation (src/data/translations.json)', () => {
	for (const id of media.captions) {
		const { lines } = JSON.parse(readFileSync(`src/data/captions/${id}.json`, 'utf8'));
		for (const [start, , , english] of lines) assert.ok(english, `${id} at ${start} s has no English: run npm run media and translate .cache/untranslated.json`);
	}
});
