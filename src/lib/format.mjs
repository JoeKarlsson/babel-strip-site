// Number, time and HTML formatting shared by the pages and their client scripts.

/** A share as a percentage: 0.25 -> '25%', 0.0042 -> '0.42%', under 0.1% -> '<0.1%' */
export const pct = (share) => share === 0 ? '0%' : share < 0.001 ? '<0.1%' : Number((share * 100).toFixed(share < 0.01 ? 2 : 1)) + '%';

/** A length of time: seconds -> '40 s' under a minute, else whole minutes */
export const dur = (seconds) => seconds < 60 ? Math.round(seconds) + ' s' : Math.round(seconds / 60) + ' min';

/** Minutes -> 'h:mm' */
export const hm = (minutes) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;

/** Seconds -> 'h:mm:ss' */
export const hms = (seconds) => {
	const s = Math.floor(seconds);
	return `${Math.floor(s / 3600)}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

export const escapeHtml = (text) => String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

/** The wall's three eras: first year, last year, and the CSS colour token of their band */
export const ERAS = [[1970, 1989, 'e1'], [1990, 2009, 'e2'], [2010, 2025, 'e3']];
export const eraOf = (year) => ERAS.find(([first, last]) => year >= first && year <= last);
/** The decades the charts group by, the last one cut at the data's end */
/** Films newest first, the order of every list on the site (DECISIONS.md, 2026-12-02); a year's films by title */
export const newestFirst = (a, b) => b.year - a.year || a.title.localeCompare(b.title);
export const DECADES = ['1970s', '1980s', '1990s', '2000s', '2010s', '2020–25'];
export const decadeOf = (year) => year >= 2020 ? '2020–25' : `${Math.floor(year / 10) * 10}s`;

/** The widths scripts/build-stills.mjs writes each film's still at */
export const STILL_WIDTHS = [200, 400, 800, 1280];

/** A film's still, served from this site, at one of STILL_WIDTHS; '' for a film TMDB has no still for */
export const stillUrl = (film, width = 800) => film.backdrop ? `/stills/${film.id}-${width}.webp` : '';

/** Every width of a film's still, for an img's srcset */
export const stillSrcset = (film) => STILL_WIDTHS.map((width) => `${stillUrl(film, width)} ${width}w`).join(', ');

export const filmPath = (slug) => `/films/${slug}/`;
