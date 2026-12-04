// Offers the film whose page the visitor probably meant, and draws the winners' strips under it
import { findClosestFilm } from '../lib/closest-film.mjs';
import { filmPath } from '../lib/format.mjs';
import { drawCards } from './charts.js';
import { loadFilmIndex } from './film-index.js';

const line = document.querySelector('[data-closest]');
const index = await loadFilmIndex();
const { films } = index;
drawCards(index);
const film = findClosestFilm(location.pathname, films);
if (film) {
	const link = line.querySelector('a');
	link.href = filmPath(film.slug);
	link.textContent = `${film.title} (${film.year})`;
	line.hidden = false;
}
