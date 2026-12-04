import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notFoundFilms } from '../src/lib/not-found-films.mjs';

const film = (title, year, share, won = true) => ({ title, year, share, won });

test("the 404 shows each era's two winners with the most talk not in English, oldest era first", () => {
	const films = [
		film('Rocky', 1976, 0.01), film('The Godfather Part II', 1974, 0.25), film('The French Connection', 1971, 0.145),
		film('Z', 1969, 0.9), film('Cries and Whispers', 1973, 0.99, false),
		film('Dances With Wolves', 1990, 0.234), film('Slumdog Millionaire', 2008, 0.215), film('Titanic', 1997, 0.02),
		film('Parasite', 2019, 0.995), film('Anora', 2024, 0.287), film('CODA', 2021, 0.2),
	];
	assert.deepEqual(notFoundFilms(films).map((f) => f.title),
		['The Godfather Part II', 'The French Connection', 'Dances With Wolves', 'Slumdog Millionaire', 'Parasite', 'Anora']);
});
