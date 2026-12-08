import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.document = { documentElement: {} };
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '#111111' });
const { edgeWhite } = await import('../src/scripts/strip.js');

// the x of every 1 px line edgeWhite draws on a strip of `minutes` ('e' English, 'x' another language, '.' no one talking)
const edges = (minutes, grayAfter = false) => {
	const xs = [], ctx = { fillRect: (x) => xs.push(x + 0.5) };
	edgeWhite(ctx, minutes.length, (i) => minutes[i] === 'e', (i) => i < minutes.length ? minutes[i] === '.' : grayAfter, 10, 0, 5);
	return xs;
};

test('English gets an edge only where it meets bare ground', () => {
	assert.deepEqual(edges('.ee.'), [10, 30]);
	assert.deepEqual(edges('xeex'), []);
	assert.deepEqual(edges('.x.'), []);
});

test('white too thin to stay white gets no edge', () => {
	const xs = [], ctx = { fillRect: (x) => xs.push(x + 0.5) };
	edgeWhite(ctx, 3, (i) => i === 1, (i) => i !== 1, 3, 0, 5);
	assert.deepEqual(xs, []);
});

test('English at the film\'s end gets an edge only when grey follows', () => {
	assert.deepEqual(edges('.e'), [10]);
	assert.deepEqual(edges('.e', true), [10, 20]);
});
