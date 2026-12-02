// src/data/generated/ is written by `npm run data` and never committed, so a checkout can hold data written by an
// older scripts/build-data.mjs; a page then fails deep inside on a missing field. build-data.mjs stamps each
// films.json with a hash of its own source, and the site refuses to build from a stamp that no longer matches.
import { createHash } from 'node:crypto';

/** The stamp build-data.mjs writes: the first 12 hex characters of its own source's SHA-256 */
export const builderStamp = (builderSource) => createHash('sha256').update(builderSource).digest('hex').slice(0, 12);

/** Throws, naming the fix, unless films.json was written by this builder source from the pinned dataset commit */
export function assertDatasetFresh(data, builderSource, pinnedCommit) {
	const fix = 'run `npm run data` to rebuild src/data/generated/';
	if (data.builder !== builderStamp(builderSource)) throw new Error(`src/data/generated/ was written by an older scripts/build-data.mjs: ${fix}`);
	if (!data.commit.startsWith(pinnedCommit)) throw new Error(`src/data/generated/ is from babel-strip-data@${data.commit.slice(0, 7)}, but data-source.json pins ${pinnedCommit}: ${fix}`);
}
