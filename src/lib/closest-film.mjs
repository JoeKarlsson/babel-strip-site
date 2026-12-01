// The 404's "Looking for…?" line: the film whose slug is closest to the URL that missed, so a typo, a missing
// year (/films/parasite/) or a different spelling still lands somewhere. Same rule as joekarlsson.com's 404.

// A typed URL can hold a broken escape like %E0%A4%A, which decodeURIComponent throws on; match those on the raw path
function decodedPath(path) {
	try {
		return decodeURIComponent(path);
	} catch (error) {
		if (error instanceof URIError) return path;
		throw error;
	}
}

const lastSegment = (path) => decodedPath(path).toLowerCase().replace(/\.html?$/, '').split('/').filter(Boolean).pop()?.trim().replace(/\s+/g, '-') ?? '';

function editDistance(a, b) {
	let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const current = [i];
		for (let j = 1; j <= b.length; j++) current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		previous = current;
	}
	return previous[b.length];
}

const similarity = (a, b) => 1 - editDistance(a, b) / Math.max(a.length, b.length);

/** The closest film ({slug}), or null when no slug, with or without its year, or its start, is at least 70% the same.
 *  The start counts only for 6 or more characters, so a short miss like /blog/ doesn't guess a film. */
export function findClosestFilm(path, films) {
	const wanted = lastSegment(path);
	if (wanted.length < 4) return null;
	let best = null, bestSimilarity = 0.7;
	for (const film of films) {
		const score = Math.max(similarity(wanted, film.slug), similarity(wanted, film.slug.replace(/-\d{4}$/, '')),
			wanted.length >= 6 ? similarity(wanted, film.slug.slice(0, wanted.length)) : 0);
		if (score > bestSimilarity) [best, bestSimilarity] = [film, score];
	}
	return best;
}
