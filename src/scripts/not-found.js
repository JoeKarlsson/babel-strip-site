// Offers the film whose page the visitor probably meant
import { findClosestFilm } from '../lib/closest-film.mjs';
import { filmPath } from '../lib/format.mjs';
import { loadFilmIndex } from './film-index.js';

const line = document.querySelector('[data-closest]');
const { films } = await loadFilmIndex();
const film = findClosestFilm(location.pathname, films);
if (film) {
	const link = line.querySelector('a');
	link.href = filmPath(film.slug);
	link.textContent = `${film.title} (${film.year})`;
	line.hidden = false;
}
