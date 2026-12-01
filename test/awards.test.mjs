import { test } from 'node:test';
import assert from 'node:assert/strict';
import { awardsOf } from '../src/lib/awards.mjs';

test('awardsOf: Best Picture from the data, Cannes by festival year, Grand Prix before 1975', () => {
	assert.deepEqual(awardsOf({ id: 'tt6751668', won: true }), [['bp', 'Won Best Picture'], ['palme', 'Palme d’Or, 2019']]);
	assert.deepEqual(awardsOf({ id: 'tt0071360', won: false }), [['palme', 'Cannes Grand Prix, 1974']]);
	assert.deepEqual(awardsOf({ id: 'tt0000000', won: false }), []);
});
