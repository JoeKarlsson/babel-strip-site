// How the site turns the public dataset's files into what its pages draw. Ported from babel-strip-data's
// scripts/fold_judges.py (fold, correct) and the post's paper/export_figures.py (minuteLanguages), so the
// site's strips and shares come out the same as the published analysis/shares.csv. test/data.test.mjs checks that.

const KEEP_UNCERTAIN = new Set([null, undefined, 'mixed']);
const BY_EAR = { en: 'en', other: 'other:by-ear', none: 'none' }; // "mixed" and "unsure" stay uncertain
export const NOT_LANGUAGES = new Set(['en', 'uncertain', 'none', 'mixed']);
const MIN_SPEECH = 2; // seconds of labeled speech a minute needs before it gets a language

/**
 * Each window the local models left "uncertain" takes the judges' verdict (two of three agreeing); with no usable
 * verdict, a hand label where there is one. "none" leaves the speech; windows the local models labeled never change.
 */
export function fold(segments, judgedWindows, heard = {}) {
	const verdicts = new Map(judgedWindows.filter((w) => w.label === 'uncertain').map((w) => [w.start, w.judged]));
	const out = [];
	for (const seg of segments) {
		let verdict = seg.label === 'uncertain' ? verdicts.get(seg.start) : null;
		if (seg.label === 'uncertain' && KEEP_UNCERTAIN.has(verdict)) verdict = BY_EAR[heard[seg.start]] ?? verdict;
		if (verdict === 'none') continue;
		out.push(KEEP_UNCERTAIN.has(verdict) ? seg : { ...seg, label: verdict });
	}
	return out;
}

/** A language correction renames one non-English language to another in one film (Somali heard as Arabic). */
export const correct = (segments, renames = {}) => segments.map((s) => (renames[s.label] ? { ...s, label: renames[s.label] } : s));

/**
 * Per started minute: "en" if labeled English outweighs other languages in it, else the non-English language heard
 * most, or null under MIN_SPEECH seconds of labeled speech. A window crossing a minute boundary is split.
 */
export function minuteLanguages(segments, duration) {
	const minutes = Array.from({ length: Math.ceil(duration / 60) }, () => new Map());
	for (const s of segments) {
		if (NOT_LANGUAGES.has(s.label) && s.label !== 'en') continue;
		for (let t = s.start; t < s.end; ) {
			const m = Math.min(Math.floor(t / 60), minutes.length - 1), edge = Math.min(s.end, (m + 1) * 60);
			minutes[m].set(s.label, (minutes[m].get(s.label) ?? 0) + edge - t);
			t = edge;
		}
	}
	return minutes.map((seconds) => {
		const english = seconds.get('en') ?? 0;
		seconds.delete('en');
		const other = [...seconds.values()].reduce((a, b) => a + b, 0);
		if (english + other < MIN_SPEECH) return null;
		return other > english ? [...seconds].sort((a, b) => b[1] - a[1])[0][0] : 'en';
	});
}

/** Seconds per label, and the share figures the same way babel_strip.non_english_summary computes them. */
export function shares(segments) {
	const seconds = {};
	for (const s of segments) seconds[s.label] = (seconds[s.label] ?? 0) + s.end - s.start;
	const speech = Object.values(seconds).reduce((a, b) => a + b, 0), unsure = seconds.uncertain ?? 0;
	const other = Object.entries(seconds).filter(([l]) => !NOT_LANGUAGES.has(l)).reduce((a, [, v]) => a + v, 0);
	const round3 = (x) => Math.round(x * 1000) / 1000;
	return {
		seconds,
		speech,
		nonEnglish: speech - unsure ? round3(other / (speech - unsure)) : null,
		low: speech ? round3(other / speech) : null,
		high: speech ? round3((other + unsure) / speech) : null,
	};
}

// Japanese, Chinese, Thai, Khmer, Lao and Burmese are written without spaces, so a transcript's whitespace word
// count is near zero for them; about two characters make a word, which keeps their minutes on the same scale
const UNSPACED = new Set(['ja', 'zh', 'th', 'km', 'lo', 'my']);
const CHARS_PER_WORD = 2;

/** Words spoken in each started minute, from enrich.json's windows; a window crossing a minute is split by time. */
export function wordsPerMinute(windows, duration) {
	const minutes = new Array(Math.ceil(duration / 60)).fill(0);
	for (const w of windows) {
		const words = UNSPACED.has(w.label) ? (w.chars ?? 0) / CHARS_PER_WORD : w.words ?? 0, length = w.end - w.start;
		if (!words || length <= 0) continue;
		for (let t = w.start; t < w.end; ) {
			const m = Math.min(Math.floor(t / 60), minutes.length - 1), edge = Math.min(w.end, (m + 1) * 60);
			minutes[m] += words * (edge - t) / length;
			t = edge;
		}
	}
	return minutes.map(Math.round);
}
