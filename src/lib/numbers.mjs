// The numbers page: what each chart draws, computed from every film's data at build time. Data only, no tests or
// verdicts (DECISIONS.md, 2026-12-01).
import WHISPER from '../data/whisper-languages.json' with { type: 'json' };
import { NOT_LANGUAGES } from './data.mjs';
import { langName } from './languages.mjs';
import { DECADES, decadeOf } from './format.mjs';

// IMDb's language names to codes the way the paper's H4 does (babel-strip-data scripts/sanity.py language_codes):
// Whisper's names (whisper-languages.json, from transformers 5.24.1), plus IMDb's spellings where Whisper's differ.
// Names Whisper has no code for (Sioux, Sicilian) are left out of the IMDb chart.
// built on first use, not at import: the charts' scripts import this module, and a table built at load would ship Whisper's
// language list to every page that does
let codeOf = null;
export function imdbCodes(names) {
	codeOf ??= { ...Object.fromEntries(Object.entries(WHISPER).map(([code, name]) => [name, code])), mandarin: 'zh', 'central khmer': 'km', filipino: 'tl', pashtu: 'ps' };
	return [...new Set(names.map((n) => codeOf[n.toLowerCase()]).filter(Boolean))];
}

/** The Academy's international share of members, published from 2016 (Kay 2019, Kay 2020, AP 2025, AP 2026: sources in the post) */
export const ACADEMY_INTERNATIONAL = [[2016, 0.13], [2019, 0.2], [2020, 0.22], [2025, 0.21], [2026, 0.22]];

/** How many films Best Picture nominated, by ceremony: first year, last year, the rule */
export const NOMINEE_RULES = [[1971, 2009, '5 nominees a year'], [2010, 2011, '10'], [2012, 2021, '5 to 10'], [2022, 2026, '10']];
/** The ceremony the Academy started recruiting members abroad (its A2020 push, announced January 2016) */
export const RECRUITING_FROM = 2016;

const POSITION_BINS = 20;
const ONE_MINUTE = 60;

const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** How long a language is heard, in words: '8 seconds', '1 minute', '28 minutes' */
const heardFor = (seconds) => seconds < 60 ? `${seconds} second${seconds === 1 ? '' : 's'}` : `${Math.round(seconds / 60)} minute${Math.round(seconds / 60) === 1 ? '' : 's'}`;

/**
 * What you hear of the languages IMDb lists for a film, as a sentence. heard: [[name, seconds]] in IMDb's order.
 * 'Spanish, for 28 minutes. The other four: never.' or 'None of them.'
 */
export function heardSentence(heard) {
	const spoken = heard.filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]), never = heard.length - spoken.length;
	if (!spoken.length) return 'None of them.';
	const said = spoken.map(([name, s]) => `${name}, for ${heardFor(s)}.`).join(' ');
	return never ? `${said} The other ${NUMBER_WORDS[never] ?? never}: never.` : said;
}

const otherSeconds = (f) => f.languages.reduce((sum, [, seconds]) => sum + seconds, 0);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * Where each mostly-foreign nominee's still goes on the ceremony chart. Latest first: a still that would cover another
 * slides left (up to 1.6 widths, never across the line before the `recruiting` ceremony, at `lineX`), else rises a
 * row. An empty row always takes a still, so a side of the line narrower than one still can't loop forever.
 * ceremonies: [{ c, foreign: [...] }]; x(c): the ceremony's centre; tw: still width. Returns { placed, rows }.
 */
export function placeStills(ceremonies, x, width, tw, recruiting, lineX, gap = 3) {
	const rowLefts = [];
	const placed = ceremonies.toReversed().flatMap(({ c, foreign }) => foreign.map((f) => {
		const lo = c >= recruiting ? lineX + gap : 0, hi = c >= recruiting ? width : lineX - gap;
		for (let row = 0; ; row++) {
			const right = Math.min(hi, (rowLefts[row] ?? Infinity) - gap), left = Math.max(lo, Math.min(x(c) - tw / 2, right - tw));
			if (rowLefts[row] === undefined || (left + tw <= right && x(c) - (left + tw / 2) <= tw * 1.6)) {
				rowLefts[row] = left;
				return { f, c, left, row };
			}
		}
	}));
	return { tw, placed, rows: rowLefts.length };
}

/** Share of a film's non-English talk in each twentieth of its runtime; a window running past the end counts in the last */
export function positionOf(windows, duration, bins = POSITION_BINS) {
	const out = new Array(bins).fill(0);
	for (const [start, end, label] of windows) {
		if (NOT_LANGUAGES.has(label)) continue;
		// overlap with each bin it touches, never stepping time: a float edge can't stall a loop
		const first = Math.min(Math.floor(start / duration * bins), bins - 1), last = Math.min(Math.floor(end / duration * bins), bins - 1);
		for (let i = first; i <= last; i++) {
			const binEnd = i === bins - 1 ? Infinity : (i + 1) * duration / bins;
			out[i] += Math.max(0, Math.min(end, binEnd) - Math.max(start, i * duration / bins));
		}
	}
	const total = out.reduce((a, b) => a + b, 0);
	return total ? out.map((v) => v / total) : out;
}

/** Longest run of minutes not in English, and switches between English and another language, over talking minutes */
export function runsOf(minutes) {
	let longest = 0, run = 0, switches = 0, previous = null;
	for (const m of minutes) {
		if (!m) continue;
		const english = m === 'en';
		run = english ? 0 : run + 1;
		longest = Math.max(longest, run);
		if (previous !== null && previous !== english) switches++;
		previous = english;
	}
	return { longest, switches };
}

/**
 * Everything the page draws. films: films.json's films; windowsOf(id): that film's [start, end, label] windows;
 * trust: films.json's hand-label agreement and uncertain share by decade.
 */
export function numbersOf(films, windowsOf, trust) {
	const listed = films.flatMap((f) => {
		const heard = Object.fromEntries(f.languages);
		return imdbCodes(f.imdbLanguages).filter((c) => c !== 'en').map((code) => ({ t: f.title, y: f.year, lang: langName(code), sec: heard[code] ?? 0, slug: f.slug }));
	});
	const committed = films.filter((f) => otherSeconds(f) >= ONE_MINUTE);
	const position = new Array(POSITION_BINS).fill(0);
	for (const f of committed) positionOf(windowsOf(f.id), f.duration).forEach((v, i) => { position[i] += v / committed.length; });

	const byLanguage = new Map();
	for (const f of films) for (const [code, seconds] of f.languages) {
		const l = byLanguage.get(code) ?? { name: langName(code), decades: DECADES.map(() => 0), total: 0 };
		l.decades[DECADES.indexOf(decadeOf(f.year))] += seconds / 60;
		l.total += seconds / 60;
		byLanguage.set(code, l);
	}

	const ceremonies = new Map();
	for (const f of films) ceremonies.set(f.year + 1, [...(ceremonies.get(f.year + 1) ?? []), f]);

	const mostlyEnglish = films.filter((f) => f.share < 0.5);
	const withRuns = films.map((f) => ({ f, ...runsOf(f.minutes), languages: f.languages.filter(([, s]) => s >= ONE_MINUTE) }));
	const most = (list, score) => list.reduce((best, x) => score(x) > score(best) ? x : best);
	const unheard = (f) => imdbCodes(f.imdbLanguages).filter((c) => c !== 'en' && !f.languages.some(([code, s]) => code === c && s > 0));
	const card = (f, big, unit, label, extra = '') => ({ id: f.id, t: f.title, y: f.year, slug: f.slug, backdrop: f.backdrop, big, unit, label, extra });
	const manyLanguages = most(withRuns, (x) => x.languages.length);
	const switching = most(withRuns, (x) => x.switches);
	const longRun = most(withRuns.filter((x) => x.f.share < 0.5), (x) => x.longest);
	const mostMinutes = most(mostlyEnglish, otherSeconds);
	const listedNotHeard = most(films, (f) => unheard(f).length);
	const allForeign = most(films, (f) => f.share);

	return {
		totals: { films: films.length, hours: films.reduce((s, f) => s + f.speech, 0) / 3600, otherHours: films.reduce((s, f) => s + otherSeconds(f), 0) / 3600, none: films.filter((f) => f.share === 0).length },
		// g: the film's first IMDb genre, w: whether it won, for the views the dots move between
		dots: films.map((f) => ({ id: f.id, t: f.title, y: f.year, s: f.share, slug: f.slug, g: f.genres[0], w: f.won })),
		// each ceremony's nominee count, and its nominees mostly not in English
		ceremonies: [...ceremonies].sort((a, b) => a[0] - b[0]).map(([c, fs]) => ({ c, n: fs.length,
			foreign: fs.filter((f) => f.share > 0.5).sort((a, b) => b.share - a.share).map((f) => ({ id: f.id, backdrop: f.backdrop, t: f.title, s: f.share, won: f.won, slug: f.slug })) })),
		academy: { international: ACADEMY_INTERNATIONAL, rules: NOMINEE_RULES, recruiting: RECRUITING_FROM },
		listed,
		// the four films with the most IMDb languages you never hear (more languages listed breaks a tie): IMDb's list against what you hear
		imdbExamples: [...films].sort((a, b) => unheard(b).length - unheard(a).length || imdbCodes(b.imdbLanguages).length - imdbCodes(a.imdbLanguages).length).slice(0, 4).map((f) => {
			const heard = Object.fromEntries(f.languages), codes = imdbCodes(f.imdbLanguages).filter((c) => c !== 'en');
			return { t: f.title, y: f.year, slug: f.slug, listed: codes.map(langName), heard: heardSentence(codes.map((c) => [langName(c), Math.round(heard[c] ?? 0)])) };
		}),
		scripts: films.filter((f) => f.script).map((f) => ({ t: f.title, y: f.year, p: f.script[0], m: f.script[1], committed: otherSeconds(f) >= ONE_MINUTE, slug: f.slug })),
		position, positionFilms: committed.length,
		trust: trust.agreement.map((a) => ({ ...a, uncertain: trust.uncertain.find((u) => u.decade === a.decade).share })),
		decades: DECADES.map((d) => {
			const g = films.filter((f) => decadeOf(f.year) === d), langs = new Map();
			for (const f of g) for (const [c, s] of f.languages) langs.set(c, (langs.get(c) ?? 0) + s);
			return { d, n: g.length, median: median(g.map((f) => f.share)), mean: mean(g.map((f) => f.share)), over10: g.filter((f) => f.share > 0.1).length,
				none: g.filter((f) => f.share === 0).length, top: [...langs].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([c, s]) => [langName(c), Math.round(s / 60)]) };
		}),
		languages: [...byLanguage.values()].sort((a, b) => b.total - a.total),
		minutes: films.map((f) => ({ t: f.title, y: f.year, min: otherSeconds(f) / 60, slug: f.slug })).filter((f) => f.min > 0).sort((a, b) => b.min - a.min),
		records: [
			card(manyLanguages.f, manyLanguages.languages.length, 'languages', 'heard for a minute or more', manyLanguages.languages.map(([c]) => langName(c)).join(', ')),
			card(switching.f, switching.switches, 'switches', 'between English and another language'),
			card(longRun.f, longRun.longest, 'minutes', 'in a row not in English, in a mostly English film'),
			card(mostMinutes, Math.round(otherSeconds(mostMinutes) / 60), 'minutes', 'not in English, the most in a mostly English film', langName(mostMinutes.languages[0][0])),
			card(listedNotHeard, unheard(listedNotHeard).length, 'languages', 'listed on IMDb and never heard', unheard(listedNotHeard).map(langName).join(', ')),
			card(allForeign, `${Math.round(allForeign.share * 100)}%`, '', 'not in English'),
		],
	};
}

/**
 * A name of more than `keep` characters with its given names cut to initials, so a chart's label column fits it:
 * 'Francis Ford Coppola' -> 'F. F. Coppola'. Lower-case particles stay whole: 'Guillermo del Toro' -> 'G. del Toro'.
 */
export function shortName(name, keep) {
	if (name.length <= keep) return name;
	const words = name.split(' ');
	return [...words.slice(0, -1).map((word) => /^\p{Lu}/u.test(word) ? `${[...word][0]}.` : word), words.at(-1)].join(' ');
}
