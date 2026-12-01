// A film page's languages and stretches, shared by the page (at build time) and its script (in the browser).

/** A language needs this many seconds in a film to get its own colour, row and label */
export const MIN_LANGUAGE_SECONDS = 3;
/** Windows of one language closer than this many seconds are one stretch */
const STRETCH_GAP_SECONDS = 20;

// One colour per language, by how much of the film it takes; English stays white. Black first: it's the site's one
// mark for 'another language'. The same colours, in the same order, are the .c0 to .c7 classes in global.css. Each is
// dark enough for 3:1 on every era colour, so a stretch stands off "no one talking" (DECISIONS.md, test/colors.test.mjs).
export const LANG_COLORS = ['#111111', '#a60d26', '#1a46c2', '#105f2d', '#7c3f00', '#055a6e', '#56524d', '#9d174d'];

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
