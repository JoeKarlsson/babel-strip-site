// The scene cards' stills: one second inside each card's stretch, the same second the media build cut
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scenesOf } from '../src/lib/film.mjs';

// a 40 s stretch of French starting late in a minute: the old frame-a-minute still (at 1:30) came from before it
const windows = [[0, 95, 'en'], [95, 135, 'fr'], [135, 300, 'en'], [300, 310, 'de']];
const others = [['fr', 40, 0], ['de', 10, 1]];

test('a stretch with no subtitle line takes its still from its middle', () => {
	const { all, top } = scenesOf(windows, others);
	assert.equal(all.length, 2);
	assert.deepEqual(top.map((s) => [s.code, s.still]), [['fr', 115], ['de', 305]]);
});

test('a stretch with a subtitle line takes its still from the line, kept inside the stretch', () => {
	const { top } = scenesOf(windows, others, [[120, 124, 'fr', 'Where is he?'], [308, 330, 'de', 'Halt']]);
	assert.equal(top[0].still, 122);
	assert.equal(top[0].line[3], 'Where is he?');
	assert.equal(top[1].still, 310);
});

test('only the five longest stretches get cards, in film order', () => {
	const many = Array.from({ length: 7 }, (_, i) => [i * 100, i * 100 + 10 + i, 'fr']);
	const { all, top } = scenesOf(many, [['fr', 1, 0]]);
	assert.equal(all.length, 7);
	assert.deepEqual(top.map((s) => s.a), [200, 300, 400, 500, 600]);
});
