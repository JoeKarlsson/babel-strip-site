// The genre, director and year pages: films grouped by IMDb genre, by director or by year, each group with its own URL.
import { films } from './film-index.mjs';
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

export const genrePath = (slug) => `/genres/${slug}/`;
export const directorPath = (slug) => `/directors/${slug}/`;
export const yearPath = (year) => `/years/${year}/`;
