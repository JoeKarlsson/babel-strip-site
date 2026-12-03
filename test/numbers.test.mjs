import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANG } from '../src/lib/languages.mjs';
import { hasOtherLanguage, othersOf } from '../src/lib/film.mjs';
import { imdbCodes, numbersOf, placeStills, positionOf, runsOf, shortName } from '../src/lib/numbers.mjs';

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
	// every nominee falls in one band of its decade; the 2020-25 counts match the Nightingale decades chart (60%, 16%, 24% of 58)
	n.decades.forEach((d) => assert.equal(d.bands.reduce((a, b) => a + b, 0), d.n, d.d));
	assert.deepEqual(n.decades.at(-1).bands, [35, 9, 14]);
});

test('the 3 s rule judges unrounded seconds: 194 films have no other language, and CODA has no Italian', () => {
	// a change to how seconds are rounded or thresholded moves these counts, the language pages and the scene stills
	// (public/scenes, rebuilt with npm run media); this fails before a build does
	const { films } = JSON.parse(readFileSync(new URL('../src/data/generated/films.json', import.meta.url)));
	assert.equal(films.filter((f) => !hasOtherLanguage(f)).length, 194);
	const coda = films.find((f) => f.slug === 'coda-2021');
	assert.ok(coda.languages.some(([code, seconds]) => code === 'it' && seconds > 2.4 && seconds < 3), "CODA's Italian is just under 3 s");
	assert.ok(!othersOf(coda).some(([code]) => code === 'it'));
});

test('a listed language heard for under 3 seconds counts as not detected, as on its film page', () => {
	const film = { id: 'tt1', title: 'A', year: 2000, slug: 'a', share: 0, speech: 100, minutes: [], genres: ['Drama'], won: false, imdbLanguages: ['English', 'Italian'], languages: [['it', 2]] };
	const n = numbersOf([film], () => [], { agreement: [], uncertain: [] });
	assert.deepEqual(n.listed.map((l) => l.sec), [0]);
	assert.equal(n.records[4].big, 1);
});

test('placeStills keeps stills in a row apart, on their side of the 2016 line, and finishes on a narrow chart', () => {
	// 56 ceremonies; the last eight carry 12 stills, as the data does
	const ceremonies = Array.from({ length: 56 }, (_, i) => ({ c: 1971 + i, foreign: i >= 48 ? Array(i % 2 ? 2 : 1).fill({}) : i === 2 ? [{}] : [] }));
	for (const width of [1300, 280, 60]) {
		const col = width / 56, x = (c) => (c - 1971) * col + col / 2, lineX = x(2016) - col / 2, tw = 44;
		const { placed } = placeStills(ceremonies, x, width, tw, 2016, lineX);
		assert.equal(placed.length, 13);
		const rows = Map.groupBy(placed, (p) => p.row);
		for (const row of rows.values()) {
			const sorted = row.toSorted((a, b) => a.left - b.left);
			// a row holding one still may overhang a side narrower than a still; two in a row must not touch
			sorted.slice(1).forEach((p, i) => assert.ok(p.left >= sorted[i].left + tw, `width ${width}: stills overlap in a row`));
		}
		if (width >= 280) for (const p of placed) assert.ok(p.c >= 2016 ? p.left > lineX : p.left + tw < lineX, `width ${width}: ${p.c} crosses the line`);
	}
});

test('shortName cuts given names to initials past the limit, keeps particles and short names, and handles other scripts', () => {
	assert.equal(shortName('Francis Ford Coppola', 15), 'F. F. Coppola');
	assert.equal(shortName('Alejandro G. Iñárritu', 15), 'A. G. Iñárritu');
	assert.equal(shortName('Guillermo del Toro', 15), 'G. del Toro');
	assert.equal(shortName('Ang Lee', 15), 'Ang Lee');
	assert.equal(shortName('Андрей Арсеньевич Тарковский', 15), 'А. А. Тарковский');
	assert.equal(shortName('Élodie Ñúñez-Martín', 15), 'É. Ñúñez-Martín');
});

test('every language code in the data, heard or listed by IMDb, has a name, so no page shows a bare code', () => {
	const { films } = JSON.parse(readFileSync(new URL('../src/data/generated/films.json', import.meta.url)));
	const codes = new Set(films.flatMap((f) => [...imdbCodes(f.imdbLanguages), ...f.languages.map(([code]) => code)]));
	assert.deepEqual([...codes].filter((c) => c !== 'en' && !c.startsWith('other:') && !LANG[c]), []);
});

