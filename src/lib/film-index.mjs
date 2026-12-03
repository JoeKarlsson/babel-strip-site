// The compact list of all 351 films the client scripts draw from: the wall, search, the hover card, the footer reel
// and the film page's ranking. Each film's minutes become one character per minute ('e' English, '.' no one
// talking, any other character a language in `chars`), which keeps the whole list near 60 KB.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import data from '../data/generated/films.json';
import { awardsOf } from './awards.mjs';
import { assertDatasetFresh } from './dataset-freshness.mjs';

const fromRoot = (path) => readFileSync(join(process.cwd(), path), 'utf8');
assertDatasetFresh(data, fromRoot('scripts/build-data.mjs'), JSON.parse(fromRoot('data-source.json')).commit);

const ENGLISH = 'e', SILENT = '.';
const CHAR_POOL = 'abcdfghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const HOVER_CARD_MIN_SECONDS = 6; // a language under this isn't worth a bar on the hover card

export const films = data.films;
export const trust = data.trust;
export const datasetDate = data.committed;
/** A file in babel-strip-data at the commit the site was built from, so a link always matches the site's numbers */
export const datasetFile = (path) => `https://github.com/JoeKarlsson/babel-strip-data/blob/${data.commit}/${path}`;
export const datasetRaw = (path) => `https://raw.githubusercontent.com/JoeKarlsson/babel-strip-data/${data.commit}/${path}`;

export function buildFilmIndex() {
	const minutesPerCode = new Map();
	for (const f of films) for (const code of f.minutes) if (code && code !== 'en') minutesPerCode.set(code, (minutesPerCode.get(code) ?? 0) + 1);
	const codes = [...minutesPerCode.keys()].sort((a, b) => minutesPerCode.get(b) - minutesPerCode.get(a));
	if (codes.length > CHAR_POOL.length) throw new Error(`${codes.length} languages in the minute strips, only ${CHAR_POOL.length} characters to draw them with`);
	const charOf = new Map(codes.map((code, i) => [code, CHAR_POOL[i]]));
	return {
		chars: Object.fromEntries(codes.map((code) => [charOf.get(code), code])),
		films: films.map((f) => ({
			id: f.id,
			slug: f.slug,
			title: f.title,
			year: f.year,
			won: f.won,
			// the first of IMDb's genres, for the dots' By genre view
			genre: f.genres[0],
			awards: awardsOf(f),
			runtime: f.runtime,
			director: f.director,
			share: f.share,
			backdrop: f.backdrop,
			speech: f.speech,
			english: f.english,
			languages: f.languages.filter(([, seconds]) => seconds >= HOVER_CARD_MIN_SECONDS).slice(0, 3),
			minutes: f.minutes.map((code) => code === null ? SILENT : code === 'en' ? ENGLISH : charOf.get(code)).join(''),
			// [the screenplay's share in another language, the share heard], for a film page's slope chart
			...(f.script && { script: f.script }),
		})),
	};
}

/** JSON for a <script type="application/json"> element: '<' escaped so no title can close the element */
export const jsonForScriptElement = (value) => JSON.stringify(value).replace(/</g, '\\u003c');
