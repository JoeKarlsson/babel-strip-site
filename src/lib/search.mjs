// The header search: a query matches a film by title, ignoring case, accents and punctuation ("crouching tiger
// hidden dragon"; dots and apostrophes join, so "et the extra" finds E.T.), or by year. Exact titles come first, then
// titles that start with the query, then the rest in the list's own order, so "tar" puts Tár before Star Wars.

const normalize = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.'’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

export function searchFilms(query, films) {
	const q = normalize(query);
	if (!q) return [];
	const rank = (f) => {
		const title = normalize(f.title);
		if (title === q) return 0;
		if (title.startsWith(q)) return 1;
		if (` ${title} `.includes(` ${q} `) || ` ${title}`.includes(` ${q}`)) return 2;
		if (title.includes(q)) return 3;
		return String(f.year) === q ? 2 : -1;
	};
	return films.map((f) => [rank(f), f]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]).map(([, f]) => f);
}
