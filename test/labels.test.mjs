import { test } from 'node:test';
import assert from 'node:assert/strict';
import { standLabels } from '../src/scripts/strip.js';

const label = (width) => ({ offsetWidth: width, style: {}, removed: false, classList: { add() {} }, remove() { this.removed = true; } });

test('labels given first take the room, wherever they sit along the strip', () => {
	// a blip early in the film and the film's main language just after it, with one row: the main language, given first, wins
	const blip = label(100), main = label(100);
	standLabels([[main, 50], [blip, 0]], 1000, [40]);
	assert.equal(main.removed, false);
	assert.equal(blip.removed, true);
});

test('a label placed later but earlier along the strip still fits where it overlaps nothing', () => {
	const main = label(100), blip = label(100);
	standLabels([[main, 500], [blip, 0]], 1000, [40]);
	assert.equal(blip.removed, false);
});

test('a label goes up a row only when it overlaps one already placed', () => {
	const a = label(100), b = label(100), c = label(100);
	standLabels([[a, 0], [b, 300], [c, 50]], 1000, [40, 84]);
	assert.deepEqual([a.style.height, b.style.height, c.style.height], ['40px', '40px', '84px']);
});
