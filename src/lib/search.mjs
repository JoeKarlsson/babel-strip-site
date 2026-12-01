// The header search: a query matches a film by title, ignoring case, accents and punctuation ("crouching tiger
// hidden dragon"; dots and apostrophes join, so "et the extra" finds E.T.), or by year. Exact titles come first, then
// titles that start with the query, then the rest in the list's own order, so "tar" puts Tár before Star Wars.
// Asterisks join too ("mash" finds M*A*S*H), sequel numbers match either way ("godfather 2" finds Part II), and the
// query's words may come in any order with words between them.

const SEQUEL_NUMBERS = { ii: '2', iii: '3', iv: '4' };
const normalize = (text) => text.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[.'’*]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
	.split(' ').map((word) => SEQUEL_NUMBERS[word] ?? word).join(' ');

export function searchFilms(query, films) {
	const q = normalize(query);
	if (!q) return [];
	const rank = (f) => {
		const title = normalize(f.title);
		if (title === q) return 0;
		if (title.startsWith(q)) return 1;
		if (` ${title} `.includes(` ${q} `) || ` ${title}`.includes(` ${q}`)) return 2;
		if (title.includes(q)) return 3;
		if (String(f.year) === q) return 2;
		const words = title.split(' ');
		return q.split(' ').every((w) => words.some((t) => t.startsWith(w))) ? 4 : -1;
	};
	return films.map((f) => [rank(f), f]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]).map(([, f]) => f);
}
