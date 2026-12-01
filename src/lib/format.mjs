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

/** A TMDB image URL at one of its sizes (w300, w500, w780, w1280) */
export const stillUrl = (backdrop, size = 'w780') => backdrop ? `https://image.tmdb.org/t/p/${size}${backdrop}` : '';

export const filmPath = (slug) => `/films/${slug}/`;
