// The genre, director, year and language pages: films grouped by IMDb genre, by director, by year or by a language
// heard in them, each group with its own URL.
import { films } from './film-index.mjs';
import { othersOf } from './film.mjs';
import { langName, ownName } from './languages.mjs';
import { slugify } from './text.mjs';

/** A group needs this many nominees to get a page; fewer is a list, not a pattern */
export const MIN_GROUP_FILMS = 3;

/** Share of a group's talk that isn't in English, weighted by each film's talk the way a film's own share is */
export function groupShare(group) {
	let other = 0, placed = 0;
	for (const f of group) {
		other += f.languages.reduce((sum, [, seconds]) => sum + seconds, 0);
		placed += f.speech - f.unclear;
	}
	return placed ? other / placed : 0;
}

function groupBy(keysOf) {
	const groups = new Map();
	for (const f of films) for (const key of keysOf(f)) groups.set(key, [...(groups.get(key) ?? []), f]);
	return [...groups].filter(([, group]) => group.length >= MIN_GROUP_FILMS)
		.map(([name, group]) => ({ name, slug: slugify(name), films: group.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title)), share: groupShare(group) }));
}

export const directorNames = (film) => film.director.split(', ').filter(Boolean);

/** Genres, most talk not in English first */
export const genres = groupBy((f) => f.genres).sort((a, b) => b.share - a.share);
/** Directors, most nominees first */
export const directors = groupBy(directorNames).sort((a, b) => b.films.length - a.films.length || a.name.localeCompare(b.name));
/** Years, oldest first: every year has five or more nominees */
export const years = groupBy((f) => [String(f.year)]).sort((a, b) => +a.name - +b.name);

// Codes for speech that isn't one language: heard as not English without a name, or no model could name it
const NOT_A_LANGUAGE = new Set(['other:by-ear', 'other:unknown']);
/** Seconds of one language in a film, 0 under the film page's threshold, so the two pages always list the same films */
export const secondsOf = (film, code) => othersOf(film).find(([c]) => c === code)?.[1] ?? 0;

/**
 * Every language heard in a nominee, most films first. Unlike genres and directors, one film is enough: every
 * language a film page lists links to its page.
 */
export const languages = (() => {
	const byCode = new Map();
	for (const f of films) for (const [code] of othersOf(f)) if (!NOT_A_LANGUAGE.has(code)) byCode.set(code, [...(byCode.get(code) ?? []), f]);
	return [...byCode].map(([code, group]) => ({
		code, name: langName(code), own: ownName(code), slug: slugify(langName(code)),
		films: group.sort((a, b) => a.year - b.year || a.title.localeCompare(b.title)),
		seconds: group.reduce((sum, f) => sum + secondsOf(f, code), 0),
		share: groupShare(group),
	})).sort((a, b) => b.films.length - a.films.length || b.seconds - a.seconds);
})();

export const genrePath = (slug) => `/genres/${slug}/`;
export const directorPath = (slug) => `/directors/${slug}/`;
export const yearPath = (year) => `/years/${year}/`;
export const languagePath = (slug) => `/languages/${slug}/`;
/** A language's page by its code, or undefined for speech that isn't one language */
export const languageOf = (code) => languages.find((l) => l.code === code);
