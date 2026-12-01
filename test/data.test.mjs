// The data rules the pages rest on. The full check, every film against analysis/shares.csv, runs in `npm run data`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correct, fold, minuteLanguages, shares, wordsPerMinute } from '../src/lib/data.mjs';
import { parseCsv, slugify } from '../src/lib/text.mjs';

const seg = (start, end, label) => ({ start, end, label });

test('fold: a judged verdict replaces an uncertain window, "none" drops it, and local labels never change', () => {
	const segs = [seg(0, 5, 'en'), seg(5, 10, 'uncertain'), seg(10, 15, 'uncertain'), seg(15, 20, 'uncertain')];
	const judged = [{ start: 5, label: 'uncertain', judged: 'it' }, { start: 10, label: 'uncertain', judged: 'none' }, { start: 0, label: 'uncertain', judged: 'fr' }];
	assert.deepEqual(fold(segs, judged).map((s) => s.label), ['en', 'it', 'uncertain']);
});

test('fold: a hand label settles a window the judges left open; "mixed" keeps it uncertain', () => {
	const segs = [seg(0, 5, 'uncertain'), seg(5, 10, 'uncertain')];
	const judged = [{ start: 0, label: 'uncertain', judged: null }, { start: 5, label: 'uncertain', judged: 'mixed' }];
	assert.deepEqual(fold(segs, judged, { 0: 'other', 5: 'unsure' }).map((s) => s.label), ['other:by-ear', 'uncertain']);
});

test('correct renames a language in one film', () => {
	assert.deepEqual(correct([seg(0, 1, 'ar'), seg(1, 2, 'en')], { ar: 'so' }).map((s) => s.label), ['so', 'en']);
});

test('minuteLanguages: majority per minute, split across minute boundaries, nothing under 2 s', () => {
	const m = minuteLanguages([seg(50, 70, 'it'), seg(70, 75, 'en'), seg(130, 131, 'en')], 180);
	// minute 0: 10 s Italian; minute 1: 10 s Italian vs 5 s English; minute 2: 1 s, too little
	assert.deepEqual(m, ['it', 'it', null]);
});

test('shares: uncertain speech counts as English for low and as another language for high', () => {
	const s = shares([seg(0, 60, 'en'), seg(60, 90, 'it'), seg(90, 100, 'uncertain')]);
	assert.deepEqual([s.nonEnglish, s.low, s.high], [0.333, 0.3, 0.4]);
});

test('parseCsv handles quoted commas, doubled quotes and newlines inside quotes', () => {
	const rows = parseCsv('a,b\n"x, y","say ""hi""\nthere"\n1,2\n');
	assert.deepEqual(rows, [{ a: 'x, y', b: 'say "hi"\nthere' }, { a: '1', b: '2' }]);
});

test('slugify drops accents and punctuation', () => {
	assert.equal(slugify('Amélie & Co.', 2001), 'amelie-and-co-2001');
});

test('wordsPerMinute: splits a window across minutes by time, and counts unspaced scripts by characters', () => {
	const w = (start, end, label, words, chars) => ({ start, end, label, words, chars });
	// 40 words over 50-70 s: half in minute 0, half in minute 1; Japanese: 1 "word", 30 characters, so 15 words
	assert.deepEqual(wordsPerMinute([w(50, 70, 'it', 40, 160), w(130, 140, 'ja', 1, 30)], 180), [20, 20, 15]);
});
