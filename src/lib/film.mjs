// A film page's languages and stretches, shared by the page (at build time) and its script (in the browser).

/** A language needs this many seconds in a film to get its own colour, row and label */
export const MIN_LANGUAGE_SECONDS = 3;
/** Windows of one language closer than this many seconds are one stretch */
const STRETCH_GAP_SECONDS = 20;

// One colour per language, by how much of the film it takes; English stays white. Black first: it's the site's one
// mark for 'another language'. The same colours, in the same order, are the .c0 to .c7 classes in global.css. Each is
// dark enough for 3:1 on every era colour, so a stretch stands off "no one talking" (DECISIONS.md, test/colors.test.mjs).
// The order keeps the first colours, the ones most films use together, apart for deuteranopes and protanopes too.
export const LANG_COLORS = ['#111111', '#a60d26', '#1a46c2', '#055a6e', '#5b2a86', '#56524d', '#105f2d', '#9d174d'];

/** Whether any language but English reaches MIN_LANGUAGE_SECONDS: the films that count as having none don't */
export const hasOtherLanguage = (film) => film.languages.some(([, seconds]) => seconds >= MIN_LANGUAGE_SECONDS);

/** The film's other languages with a colour each: [[code, seconds, colour index], ...], most first */
export const othersOf = (film) => film.languages.filter(([, seconds]) => seconds >= MIN_LANGUAGE_SECONDS).map(([code, seconds], i) => [code, seconds, i % LANG_COLORS.length]);

/** The stretches of one language: its windows with gaps under 20 seconds joined, as [start, end] seconds */
export function stretchesOf(windows, code) {
	const stretches = [];
	for (const [start, end, label] of windows) {
		if (label !== code) continue;
		const last = stretches[stretches.length - 1];
		if (last && start - last[1] < STRETCH_GAP_SECONDS) last[1] = end; else stretches.push([start, end]);
	}
	return stretches;
}

/** How many of a film's longest other-language stretches get a scene card */
const SCENE_CARDS = 5;

/**
 * Every stretch in another language, longest first, and the longest few in film order with the film's own subtitle
 * line inside each (where it has one) and the second its still is taken from: the middle of that line, else the middle
 * of the stretch. Most stretches are under a minute, so a frame from the minute's middle would miss half of them.
 * The page and scripts/build-media.mjs both call this, so the still a card asks for is the one the build cut.
 */
export function scenesOf(windows, others, lines = []) {
	const all = others.flatMap(([code]) => stretchesOf(windows, code).map(([a, b]) => ({ code, a, b }))).sort((p, q) => (q.b - q.a) - (p.b - p.a));
	const top = all.slice(0, SCENE_CARDS).sort((p, q) => p.a - q.a).map((s) => {
		const line = lines.find(([start]) => start >= s.a && start < s.b);
		const middle = line ? (line[0] + line[1]) / 2 : (s.a + s.b) / 2;
		return { ...s, line, still: Math.round(Math.min(s.b, Math.max(s.a, middle))) };
	});
	return { all, top };
}
