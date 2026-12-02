import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assertDatasetFresh, builderStamp } from '../src/lib/dataset-freshness.mjs';

const source = "writeFileSync('films.json', '…')";
const fresh = { commit: '6565975abc', builder: builderStamp(source) };

test('assertDatasetFresh passes data written by this builder from the pinned commit', () => {
	assert.doesNotThrow(() => assertDatasetFresh(fresh, source, '6565975'));
});

test('assertDatasetFresh names `npm run data` for a stale builder, an unstamped file or another commit', () => {
	assert.throws(() => assertDatasetFresh(fresh, `${source} // changed`, '6565975'), /older scripts\/build-data\.mjs: run `npm run data`/);
	assert.throws(() => assertDatasetFresh({ commit: fresh.commit }, source, '6565975'), /run `npm run data`/);
	assert.throws(() => assertDatasetFresh(fresh, source, '1111111'), /pins 1111111: run `npm run data`/);
});
