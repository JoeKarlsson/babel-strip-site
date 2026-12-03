// Every page's link-preview card (DECISIONS.md, 2026-12-02: Q2, and a card for every page): a question naming the page
// over its still, tinted in its era colour, and its strips. src/pages/share-cards/ draws each card as a page;
// scripts/render-share-cards.mjs screenshots them to dist/share/ after the build.
import { films } from './film-index.mjs';
import { directors, genres, languages, years } from './groups.mjs';
import { eraOf, newestFirst } from './format.mjs';
import { langName } from './languages.mjs';
import { othersOf } from './film.mjs';

/** A language needs a minute of talk to get its own colour on a card; less is too thin to see at feed size */
const CARD_LANGUAGE_SECONDS = 60;
/** Named languages on a film card's key, so the key fits on one line */
const CARD_LANGUAGES = 3;
/** A card's most rows: past it, each strip is too thin to read at feed size (a group gets a row per decade instead) */
const MAX_ROWS = 12;
/** An index card's rows: its six biggest groups, each named */
const INDEX_ROWS = 6;
const NUMBER_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** The image a page's link preview uses, e.g. /share/films/rocky-1976.jpg */
export const shareImagePath = (card) => `/share/${card}.jpg`;

const mostForeign = (group) => [...group].sort((a, b) => b.share - a.share)[0];
const stillOf = (group) => mostForeign(group.filter((f) => f.backdrop)) ?? null;
const named = (film) => othersOf(film).filter(([, seconds]) => seconds >= CARD_LANGUAGE_SECONDS);

/** One film's strip label on the home card: 'all English', 'Korean' or 'four languages' */
function sayLanguages(film) {
	if (film.share < 0.01) return 'all English';
	const spoken = named(film).length + (film.english >= CARD_LANGUAGE_SECONDS ? 1 : 0);
	return spoken > 2 ? `${NUMBER_WORDS[spoken] ?? spoken} languages` : langName(named(film)[0][0]);
}

// A group's rows: every film by year; up to four are each named, more name only the film with the most other talk.
// A group too big for a row per film gets a row per decade.
function groupRows(group) {
	if (group.length > MAX_ROWS) return groupedRows(decadesOf(group));
	const top = mostForeign(group);
	return group.map((film) => ({
		film,
		name: group.length <= 4 ? film.title.replace(/ or \(.*\)$/, '') : film === top && top.share >= 0.2 ? `${film.title}: ${langName(named(film)[0]?.[0] ?? top.languages[0][0])}` : '',
	}));
}

// Rows of named groups, each its films' strips end to end, newest first, named with their film count
const groupedRows = (groups) => groups.map((g) => ({ minutes: [...g.films].sort(newestFirst).flatMap((f) => f.minutes), name: `${g.name} · ${g.films.length}` }));
// A list of films as groups by decade, newest first, leaving out decades with none
const decadesOf = (list) => ['202', '201', '200', '199', '198', '197']
	.map((d, i) => ({ name: i === 0 ? '2020–25' : `${2020 - i * 10}s`, films: list.filter((f) => String(f.year).startsWith(d)) })).filter((g) => g.films.length);
// An index card's rows: its biggest groups, most nominees first
const biggest = (groups) => groupedRows([...groups].sort((a, b) => b.films.length - a.films.length).slice(0, INDEX_ROWS));

function filmCard(film) {
	const languages = named(film).slice(0, CARD_LANGUAGES);
	return {
		card: `films/${film.slug}`, era: eraOf(film.year)[2], still: film.backdrop ? film : null, question: `How much of ${film.title} is in English?`,
		film, languages: languages.map(([code, , color]) => ({ code, name: langName(code), color })), alt: 'Its strip: every minute, coloured by the language spoken',
	};
}

const babel = films.find((f) => f.slug === 'babel-2006');
const homeRows = ['rocky-1976', 'babel-2006', 'parasite-2019'].map((slug) => films.find((f) => f.slug === slug)).map((film) => ({ film, name: `${film.title}: ${sayLanguages(film)}` }));
const homeAlt = 'The strips of Rocky, all English; Babel, four languages; and Parasite, in Korean';
// the films card's rows: each decade's last winner, named with what you hear
const lastWinners = decadesOf(films).map((d) => d.films.filter((f) => f.won).at(-1)).map((film) => ({ film, name: `${film.title}: ${sayLanguages(film)}` }));

export const shareCards = [
	{ card: 'home', era: 'e1', still: babel, question: 'How much of an Oscar movie is in English?', rows: homeRows, alt: homeAlt },
	{ card: 'numbers', era: 'e3', still: stillOf(films), question: 'How much of 56 years of Oscar films is in English?', rows: groupedRows(decadesOf(films)), alt: 'Six strips, one per decade: its nominees minute by minute, English in white' },
	{ ...filmCard(babel), card: 'how-it-works', question: 'How do you hear the language of every minute?', alt: 'Babel (2006) as a strip, minute by minute, coloured by language' },
	{ card: 'privacy', era: 'e2', still: babel, question: 'What does Babel Strip know about you?', rows: homeRows, alt: homeAlt },
	{ card: '404', era: 'e1', still: babel, question: 'How much of this page is in English? It isn’t here.', rows: homeRows, alt: homeAlt },
	{ card: 'films', era: 'e2', still: stillOf(films), question: 'How much of each Oscar movie is in English?', rows: lastWinners, alt: 'The strips of each decade’s last Best Picture winner, minute by minute' },
	{ card: 'years', era: 'e3', still: stillOf(years.at(-1).films), question: 'How much of each year’s Oscar films is in English?', rows: groupedRows(years.slice(-INDEX_ROWS)), alt: `The last ${INDEX_ROWS} years, a strip each: its nominees minute by minute` },
	{ card: 'directors', era: 'e1', still: stillOf(directors[0].films), question: 'How much of each director’s Oscar films is in English?', rows: biggest(directors), alt: `The ${INDEX_ROWS} directors with the most nominees, a strip each: their films minute by minute` },
	{ card: 'languages', era: 'e3', still: stillOf(languages[0].films), question: 'Which Oscar films speak which languages?', rows: biggest(languages), alt: `The ${INDEX_ROWS} languages heard in the most nominees, a strip each: their films minute by minute` },
	{ card: 'genres', era: 'e2', still: stillOf(genres[0].films), question: 'How much of each genre’s Oscar films is in English?', rows: biggest(genres), alt: `The ${INDEX_ROWS} biggest genres, a strip each: their films minute by minute` },
	...films.map(filmCard),
	...directors.map((d) => ({ card: `directors/${d.slug}`, era: eraOf(mostForeign(d.films).year)[2], still: stillOf(d.films), question: `How much of ${d.name}’s Oscar films are in English?`, rows: groupRows(d.films), alt: d.films.length > MAX_ROWS ? 'One strip per decade: their nominees minute by minute' : 'One strip per nominee' })),
	...genres.map((g) => ({ card: `genres/${g.slug}`, era: eraOf(mostForeign(g.films).year)[2], still: stillOf(g.films), question: `How much of the Oscar ${g.name.toLowerCase()} films are in English?`, rows: groupRows(g.films), alt: g.films.length > MAX_ROWS ? 'One strip per decade: its nominees minute by minute' : 'One strip per nominee' })),
	...languages.map((l) => ({ card: `languages/${l.slug}`, era: eraOf(mostForeign(l.films).year)[2], still: stillOf(l.films), question: `Which Oscar films speak ${l.name}?`, rows: groupRows(l.films), alt: l.films.length > MAX_ROWS ? 'One strip per decade: its nominees minute by minute' : 'One strip per nominee' })),
	...years.map((y) => ({ card: `years/${y.name}`, era: eraOf(+y.name)[2], still: stillOf(y.films), question: `How much of ${y.name}’s Oscar films were in English?`, rows: groupRows(y.films), alt: 'One strip per nominee' })),
];

/** A page's card by its name under /share/, e.g. 'numbers' */
export function shareCardOf(card) {
	const found = shareCards.find((c) => c.card === card);
	if (!found) throw new Error(`no share card named ${card}`);
	return found;
}
