import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findClosestFilm } from '../src/lib/closest-film.mjs';

const films = [{ slug: 'crouching-tiger-hidden-dragon-2000' }, { slug: 'parasite-2019' }, { slug: 'the-godfather-part-ii-1974' }, { slug: 'the-godfather-1972' }, { slug: 'rocky-1976' }];

test('a missed film URL finds the film it meant', () => {
	assert.equal(findClosestFilm('/films/parasite/', films)?.slug, 'parasite-2019');
	assert.equal(findClosestFilm('/films/the-godfather-part-2-1974/', films)?.slug, 'the-godfather-part-ii-1974');
	assert.equal(findClosestFilm('/films/rocky-1977/', films)?.slug, 'rocky-1976');
});

test('a URL with a broken percent-escape still gets a guess instead of throwing', () => {
	assert.equal(findClosestFilm('/films/parasite-2019%A/', films)?.slug, 'parasite-2019');
});

test('nothing close enough, or too short to guess, finds nothing', () => {
	assert.equal(findClosestFilm('/films/oppenheimer-2023/', films), null);
	assert.equal(findClosestFilm('/x/', films), null);
});

test('a typed search with a typo in the start of a long title finds it, a short miss does not', () => {
	assert.equal(findClosestFilm('crouching tigre', films)?.slug, 'crouching-tiger-hidden-dragon-2000');
	assert.equal(findClosestFilm('/blog/', films), null);
});
