import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchFilms } from '../src/lib/search.mjs';

const films = [
	{ title: 'Star Wars', year: 1977 }, { title: 'Avatar', year: 2009 }, { title: 'Tár', year: 2022 },
	{ title: 'Crouching Tiger, Hidden Dragon', year: 2000 }, { title: 'E.T. the Extra-Terrestrial', year: 1982 }, { title: 'The Godfather', year: 1972 },
	{ title: 'M*A*S*H', year: 1970 }, { title: 'The Godfather Part II', year: 1974 },
];
const titles = (q) => searchFilms(q, films).map((f) => f.title);

test('titles match without their punctuation or accents', () => {
	assert.deepEqual(titles('crouching tiger hidden dragon'), ['Crouching Tiger, Hidden Dragon']);
	assert.deepEqual(titles('et the extra'), ['E.T. the Extra-Terrestrial']);
});

test('an exact or starting match comes before a title that only contains the query', () => {
	assert.deepEqual(titles('tar'), ['Tár', 'Star Wars', 'Avatar']);
});

test('a year finds that year; an empty query finds nothing', () => {
	assert.deepEqual(titles('1972'), ['The Godfather']);
	assert.deepEqual(titles('  '), []);
});

test('asterisks, sequel numbers and words in between still match', () => {
	assert.deepEqual(titles('mash'), ['M*A*S*H']);
	assert.deepEqual(titles('godfather 2'), ['The Godfather Part II']);
	assert.deepEqual(titles('godfather part ii'), ['The Godfather Part II']);
});
