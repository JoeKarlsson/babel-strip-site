// The list of all 351 films (src/lib/film-index.mjs): the home page carries it inline, every other page fetches it
// once from /data/films.json the first time something needs it.
let pending = null;

export function loadFilmIndex() {
	pending ??= readFilmIndex().then(prepare);
	return pending;
}

async function readFilmIndex() {
	const inline = document.getElementById('film-index');
	if (inline) return JSON.parse(inline.textContent);
	const response = await fetch('/data/films.json');
	if (!response.ok) throw new Error(`/data/films.json answered ${response.status}`);
	return response.json();
}

function prepare({ chars, films }) {
	const maxMinutes = Math.max(...films.map((f) => f.minutes.length));
	const byId = Object.fromEntries(films.map((f) => [f.id, f]));
	/** A minute's character -> its language code, 'en', or null for no one talking */
	const codeOf = (ch) => ch === 'e' ? 'en' : ch === '.' ? null : chars[ch];
	return { films, chars, maxMinutes, byId, codeOf };
}
