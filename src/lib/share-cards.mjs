// The link-preview card of the home page, each film, director and year (DECISIONS.md, 2026-12-02: Q2): a question
// naming the page over its still, tinted in its era colour, and its strips. src/pages/share-cards/ draws each card as a
// page; scripts/render-share-cards.mjs screenshots them to dist/share/ after the build.
import { films } from './film-index.mjs';
import { directors, years } from './groups.mjs';
import { eraOf } from './format.mjs';
import { langName } from './languages.mjs';
import { othersOf } from './film.mjs';

/** A language needs a minute of talk to get its own colour on a card; less is too thin to see at feed size */
const CARD_LANGUAGE_SECONDS = 60;
/** Named languages on a film card's key, so the key fits on one line */
const CARD_LANGUAGES = 3;
const NUMBER_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

/** The image a page's link preview uses, e.g. /share/films/rocky-1976.jpg */
export const shareImagePath = (card) => `/share/${card}.jpg`;

const mostForeign = (group) => [...group].sort((a, b) => b.share - a.share)[0];
const named = (film) => othersOf(film).filter(([, seconds]) => seconds >= CARD_LANGUAGE_SECONDS);

/** One film's strip label on the home card: 'all English', 'Korean' or 'four languages' */
function sayLanguages(film) {
	if (film.share < 0.01) return 'all English';
	const spoken = named(film).length + (film.english >= CARD_LANGUAGE_SECONDS ? 1 : 0);
	return spoken > 2 ? `${NUMBER_WORDS[spoken] ?? spoken} languages` : langName(named(film)[0][0]);
}

// A group's rows: every film by year; up to four are each named, more name only the film with the most other talk
function groupRows(group) {
	const top = mostForeign(group);
	return group.map((film) => ({
		film,
		name: group.length <= 4 ? film.title.replace(/ or \(.*\)$/, '') : film === top && top.share >= 0.2 ? `${film.title}: ${langName(named(film)[0]?.[0] ?? top.languages[0][0])}` : '',
	}));
}

function filmCard(film) {
	const languages = named(film).slice(0, CARD_LANGUAGES);
	return {
		card: `films/${film.slug}`, era: eraOf(film.year)[2], still: film.backdrop ? film : null, question: `How much of ${film.title} is in English?`,
		film, languages: languages.map(([code, , color]) => ({ code, name: langName(code), color })),
	};
}

export const shareCards = [
	{
		card: 'home', era: 'e1', still: films.find((f) => f.slug === 'babel-2006'), question: 'How much of an Oscar movie is in English?',
		rows: ['rocky-1976', 'babel-2006', 'parasite-2019'].map((slug) => films.find((f) => f.slug === slug)).map((film) => ({ film, name: `${film.title}: ${sayLanguages(film)}` })),
	},
	...films.map(filmCard),
	...directors.map((d) => ({ card: `directors/${d.slug}`, era: eraOf(mostForeign(d.films).year)[2], still: mostForeign(d.films.filter((f) => f.backdrop)) ?? null, question: `How much of ${d.name}’s Oscar films are in English?`, rows: groupRows(d.films) })),
	...years.map((y) => ({ card: `years/${y.name}`, era: eraOf(+y.name)[2], still: mostForeign(y.films.filter((f) => f.backdrop)) ?? null, question: `How much of ${y.name}’s Oscar films were in English?`, rows: groupRows(y.films) })),
];
