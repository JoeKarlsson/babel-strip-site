import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { imdbCodes, numbersOf, positionOf, runsOf } from '../src/lib/numbers.mjs';

test('positionOf spreads non-English talk over the runtime and keeps a window that runs past the end', () => {
	// 100 s film, 4 bins: 10 s of French in the first quarter, 10 s of Korean from 95 s to 105 s (past the end)
	const bins = positionOf([[0, 10, 'fr'], [30, 40, 'en'], [50, 60, 'uncertain'], [95, 105, 'ko']], 100, 4);
	assert.deepEqual(bins, [0.5, 0, 0, 0.5]);
	assert.deepEqual(positionOf([[0, 10, 'en']], 100, 4), [0, 0, 0, 0]);
});

test('runsOf skips silent minutes and counts switches both ways', () => {
	assert.deepEqual(runsOf(['en', 'fr', null, 'fr', 'de', 'en', 'en', 'ja', null]), { longest: 3, switches: 3 });
});

test("imdbCodes maps IMDb's names the paper's way, Mandarin included, and drops names Whisper can't name", () => {
	assert.deepEqual(imdbCodes(['English', 'Mandarin', 'Chinese', 'Sicilian', 'Central Khmer']), ['en', 'zh', 'km']);
});

test("the IMDb chart counts the same languages as the paper's H4 (408 listed, 321 under a minute)", () => {
	const { films, trust } = JSON.parse(readFileSync(new URL('../src/data/generated/films.json', import.meta.url)));
	const windowsOf = (id) => JSON.parse(readFileSync(new URL(`../src/data/generated/films/${id}.json`, import.meta.url))).windows;
	const n = numbersOf(films, windowsOf, trust);
	assert.equal(n.listed.length, 408);
	assert.equal(n.listed.filter((l) => l.sec < 60).length, 321);
	assert.ok(Math.abs(n.position.reduce((a, b) => a + b, 0) - 1) < 1e-9, 'position shares sum to 1');
});
