// The numbers page: what each chart draws, computed from every film's data at build time. Data only, no tests or
// verdicts (DECISIONS.md, 2026-12-01).
import WHISPER from '../data/whisper-languages.json' with { type: 'json' };
import { NOT_LANGUAGES } from './data.mjs';
import { langName } from './languages.mjs';

// IMDb's language names to codes the way the paper's H4 does (babel-strip-data scripts/sanity.py language_codes):
// Whisper's names (whisper-languages.json, from transformers 5.24.1), plus IMDb's spellings where Whisper's differ.
// Names Whisper has no code for (Sioux, Sicilian) are left out of the IMDb chart.
const CODE_OF = { ...Object.fromEntries(Object.entries(WHISPER).map(([code, name]) => [name, code])), mandarin: 'zh', 'central khmer': 'km', filipino: 'tl', pashtu: 'ps' };
export const imdbCodes = (names) => [...new Set(names.map((n) => CODE_OF[n.toLowerCase()]).filter(Boolean))];

/** The Academy's international share of members, published from 2016 (Kay 2019, Kay 2020, AP 2025, AP 2026: sources in the post) */
export const ACADEMY_INTERNATIONAL = [[2016, 0.13], [2019, 0.2], [2020, 0.22], [2025, 0.21], [2026, 0.22]];

/** Rule changes marked on the ceremony chart, by ceremony year */
export const ACADEMY_CHANGES = [[2010, 'Up to 10 nominees'], [2016, 'Academy recruits abroad'], [2020, 'Parasite wins'], [2022, 'Back to a fixed 10']];

export const DECADES = ['1970s', '1980s', '1990s', '2000s', '2010s', '2020-25'];
export const decadeOf = (year) => year >= 2020 ? '2020-25' : `${Math.floor(year / 10) * 10}s`;
const POSITION_BINS = 20;
const ONE_MINUTE = 60;

const otherSeconds = (f) => f.languages.reduce((sum, [, seconds]) => sum + seconds, 0);
const median = (xs) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Share of a group's talk not in English, weighted by talk, as groups.mjs groupShare */
const talkShare = (group) => group.reduce((s, f) => s + otherSeconds(f), 0) / group.reduce((s, f) => s + f.speech - f.unclear, 0);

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

function groupsBy(films, keysOf) {
	const groups = new Map();
	for (const f of films) for (const key of keysOf(f)) groups.set(key, [...(groups.get(key) ?? []), f]);
	return [...groups].filter(([, g]) => g.length >= 3).map(([name, g]) => ({
		name, n: g.length, share: talkShare(g), oneMinute: g.filter((f) => otherSeconds(f) >= ONE_MINUTE).length,
		films: g.map((f) => ({ t: f.title, y: f.year, s: f.share, slug: f.slug })).sort((a, b) => a.y - b.y),
	})).sort((a, b) => b.share - a.share);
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

	const eraIndex = (y) => y < 1990 ? 0 : y < 2010 ? 1 : 2;
	const byLanguage = new Map();
	for (const f of films) for (const [code, seconds] of f.languages) {
		const l = byLanguage.get(code) ?? { name: langName(code), eras: [0, 0, 0], total: 0 };
		l.eras[eraIndex(f.year)] += seconds / 60;
		l.total += seconds / 60;
		byLanguage.set(code, l);
	}

	const ceremonies = new Map();
	for (const f of films) ceremonies.set(f.year + 1, [...(ceremonies.get(f.year + 1) ?? []), { t: f.title, s: f.share, won: f.won, slug: f.slug }]);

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
		dots: films.map((f) => ({ id: f.id, t: f.title, y: f.year, s: f.share, slug: f.slug })),
		ceremonies: [...ceremonies].sort((a, b) => a[0] - b[0]).map(([c, fs]) => ({ c, films: fs.sort((a, b) => b.s - a.s) })),
		academy: { international: ACADEMY_INTERNATIONAL, changes: ACADEMY_CHANGES },
		listed,
		scripts: films.filter((f) => f.script).map((f) => ({ t: f.title, y: f.year, p: f.script[0], m: f.script[1], committed: otherSeconds(f) >= ONE_MINUTE, slug: f.slug })),
		position, positionFilms: committed.length,
		trust: trust.agreement.map((a, i) => ({ ...a, uncertain: trust.uncertain[i].share })),
		genres: groupsBy(films, (f) => f.genres),
		directors: groupsBy(films, (f) => f.director.split(', ').filter(Boolean)),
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
