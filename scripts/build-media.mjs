// Builds the film-page media that only exist on the machine that measured the films, not in the public dataset:
// one saved frame per minute of every film, a still from each of its longest scenes in another language, and one line a
// minute of each film's own English subtitles for what's spoken in another language, where its subtitle track covers it.
// Joe approved them as short excerpts (DECISIONS.md, 2026-12-01 and 2026-12-02). The output is committed, since CI can't
// reach the media:
//   public/frames/<imdb>/<minute>.webp     public/scenes/<imdb>/<second>.webp
//   src/data/captions/<imdb>.json          src/data/media.json (what exists)
//
// Usage: BABEL_MEDIA_DIR=../babel-strip/media/kept npm run media    (after npm run data)
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { isDialogue, parseSrt, soundOnly, transcriptAgreement } from '../src/lib/captions.mjs';
import { othersOf, scenesOf } from '../src/lib/film.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const MEDIA = process.env.BABEL_MEDIA_DIR;
if (!MEDIA || !existsSync(MEDIA)) throw new Error('Set BABEL_MEDIA_DIR to the measuring repo\'s media/kept folder');

// the measuring run saved a frame a minute for its first films, then one every 10 seconds
const FRAME_INTERVALS = [10, 60];
// scene cards show at most about 430 px wide; twice that covers a Retina screen
const SCENE_WIDTH = 860;
// a subtitle track has to cover this share of a film's other-language windows to be its captions; below it, the
// translations were burned into the picture (Inglourious Basterds) and the track only has the English dialogue
const MIN_COVERAGE = 0.7;
// under two minutes of another language, a stray misheard English window is a real share of it, and its "translation"
// is the film's English dialogue (Platoon's "Chinese" was "Enough! Shut the fuck up!")
const MIN_OTHER_SECONDS = 120;
// Whisper's confidence in an original line: below these it had misheard often enough, checked against the English by
// eye, that the line shows the English alone
const MIN_LOGPROB = -0.6, MAX_NO_SPEECH = 0.5;
// a downloaded subtitle file is used where at least this many of its lines sit on English speech and at least this share
// of them agree with Whisper's words: right files agreed on 74-96%, files at a wrong shift on 0-13%
const MIN_WEB_CHECKED = 20, MIN_WEB_AGREEMENT = 0.5;
const OTHER = (label) => label !== 'en' && label !== 'uncertain';

const films = JSON.parse(readFileSync(join(ROOT, 'src/data/generated/films.json'), 'utf8')).films;
const windowsOf = (id) => JSON.parse(readFileSync(join(ROOT, 'src/data/generated/films', `${id}.json`), 'utf8')).windows;

const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));

const frames = {}, captions = [], scenes = [], untranslated = new Map();
// our English for each line as spoken, where the film's subtitles have none; null marks a line that can't be translated
// (Whisper's guess at a language it doesn't know)
const translations = JSON.parse(readFileSync(join(ROOT, 'src/data/translations.json'), 'utf8'));
const words = (text) => (text ?? '').split(' ').length;
// a card's line is its first sentence, cut at a word to fit three lines on the card; scripts without spaces between
// words (Chinese, Japanese, Korean) fill those lines in fewer characters
const CJK = /[぀-鿿가-힯]/;
const shortLine = (text) => {
	const first = text.split(/(?<=[.!?。？！])\s*/)[0], max = CJK.test(first) ? 32 : 80;
	if (first.length <= max) return first;
	const cut = first.slice(0, max), space = cut.lastIndexOf(' ');
	return `${space > max / 2 ? cut.slice(0, space) : cut}…`;
};
// written fresh each run, so a film that no longer qualifies leaves nothing behind
for (const out of ['src/data/captions', 'public/frames', 'public/scenes']) { rmSync(join(ROOT, out), { recursive: true, force: true }); mkdirSync(join(ROOT, out), { recursive: true }); }
for (const f of films) {
	// alternate cuts (redux-, extended-) have their own folders and timings; only the measured cut's media match the strip
	const dir = join(MEDIA, f.id);
	if (!existsSync(dir)) continue;
	const windows = windowsOf(f.id), other = windows.filter(([, , label]) => OTHER(label));

	const frameDir = join(dir, 'frames');
	const names = existsSync(frameDir) ? readdirSync(frameDir).filter((n) => n.endsWith('.jpg')).sort() : [];
	const every = FRAME_INTERVALS.find((s) => Math.abs(names.length * s - f.duration) / f.duration <= 0.05);
	if (names.length && !every) throw new Error(`${f.id} ${f.title}: ${names.length} frames don't fit its ${f.duration} s at one every ${FRAME_INTERVALS.join(' or ')} s`);
	if (names.length) {
		const out = join(ROOT, 'public/frames', f.id), minutes = Math.ceil(f.duration / 60);
		mkdirSync(out);
		// the frame from the middle of each minute, so it shows that minute's block on the strip
		await Promise.all(Array.from({ length: minutes }, (_, m) => {
			const name = names[Math.min(names.length - 1, Math.floor((m * 60 + 30) / every))];
			return sharp(join(frameDir, name)).webp({ quality: 62 }).toFile(join(out, `${m}.webp`));
		}));
		frames[f.id] = minutes;
	}

	// One line a minute of what's said in another language, so a visitor can tell what a scene is about (Joe,
	// 2026-12-03): the film's own English subtitle where its track covers that dialogue, with the words as spoken under
	// it; elsewhere the words as spoken (the run's transcript, enrich.json) with our English (src/data/translations.json)
	const perMinute = new Map();
	// a subtitle track's lines spoken in another language, each tagged with that language: never the film's English dialogue
	const otherLanguageLines = (cues) => cues.flatMap(([a, b, text]) => {
		const spans = other.map(([c, d, label]) => [overlap(a, b, c, d), label]).filter(([o]) => o > 0).sort((p, q) => q[0] - p[0]);
		return spans.length && spans[0][0] >= (b - a) / 2 ? [[Math.round(a * 10) / 10, Math.round(b * 10) / 10, spans[0][1], text]] : [];
	});
	let track = null;
	const subDir = join(dir, 'subtitles');
	if (other.reduce((sum, [a, b]) => sum + b - a, 0) >= MIN_OTHER_SECONDS && existsSync(subDir)) {
		const tracks = readdirSync(subDir).filter((n) => /eng/.test(n) && n.endsWith('.srt') && !n.startsWith('web-')).map((name) => {
			const cues = parseSrt(readFileSync(join(subDir, name), 'utf8')).filter(([, , text]) => !soundOnly(text));
			const coverage = other.filter(([a, b]) => cues.some(([c, d]) => overlap(a, b, c, d) > 0)).length / other.length;
			return { name, cues, coverage };
		}).sort((p, q) => q.coverage - p.coverage);
		const best = tracks[0];
		if (best?.coverage >= MIN_COVERAGE) {
			track = best.name;
			const lines = otherLanguageLines(best.cues);
			// what was said in the film's own language during each kept line, transcribed from just that span on the GPU
			// server (originals.json, beside the film's audio); a line Whisper filled with a stock phrase is left out
			const originalsFile = join(dir, 'originals.json');
			const originals = new Map((existsSync(originalsFile) ? JSON.parse(readFileSync(originalsFile, 'utf8')).lines : []).map(([start, ...rest]) => [start, rest]));
			for (const line of lines) {
				const m = Math.floor(line[0] / 60), kept = perMinute.get(m);
				if (kept && !(words(kept[3]) < 3 && words(line[3]) >= 3)) continue;
				const [original, logprob, noSpeech] = originals.get(line[0]) ?? [];
				perMinute.set(m, isDialogue(original) && logprob >= MIN_LOGPROB && noSpeech <= MAX_NO_SPEECH ? [...line, original] : line);
			}
		}
	}
	// the minutes the subtitles leave out: the run's transcript of the window, where Whisper heard the same language the
	// strip shows (a misheard English window keeps its English transcript, so it never passes as another language)
	const transcripts = new Map(JSON.parse(readFileSync(join(dir, 'enrich.json'), 'utf8')).windows.map((w) => [Math.round(w.start * 10) / 10, w]));
	for (const [a, b, code] of other) {
		const m = Math.floor(a / 60), kept = perMinute.get(m), w = transcripts.get(Math.round(a * 10) / 10);
		if (!w || w.transcript_language !== code || !isDialogue(w.transcript)) continue;
		if (kept && (!kept.fromTranscript || !(words(kept[4]) < 3 && words(w.transcript) >= 3))) continue;
		const original = shortLine(w.transcript);
		if (translations[original] === null) continue;
		if (translations[original] === undefined) untranslated.set(original, code);
		perMinute.set(m, Object.assign([Math.round(a * 10) / 10, Math.round(b * 10) / 10, code, translations[original] ?? '', original], { fromTranscript: true }));
	}
	// the minutes still without a line: English from a subtitle file downloaded for this copy (web-eng-<n>.srt, from the
	// measuring repo's scripts/fetch_subtitles.py), shown without the original, which it doesn't have. Its timing match
	// alone can be luck (Anora's three files landed on its speech but agreed with its words 10-13% of the time), so a file is kept only where its English says
	// what Whisper heard in the film's English: a file with too little English to check is left out
	const english = [...transcripts.values()].filter((w) => w.label === 'en' && w.transcript).map((w) => [w.start, w.end, w.transcript]);
	for (const name of existsSync(subDir) ? readdirSync(subDir).filter((n) => n.startsWith('web-eng-')) : []) {
		const cues = parseSrt(readFileSync(join(subDir, name), 'utf8')).filter(([, , text]) => !soundOnly(text));
		const { checked, share } = transcriptAgreement(cues, english);
		if (checked < MIN_WEB_CHECKED || share < MIN_WEB_AGREEMENT) continue;
		for (const line of otherLanguageLines(cues)) {
			// a language heard for a few seconds is more likely misheard English, whose "translation" is the English itself
			if (other.filter(([, , label]) => label === line[2]).reduce((sum, [a, b]) => sum + b - a, 0) < MIN_OTHER_SECONDS) continue;
			const m = Math.floor(line[0] / 60), kept = perMinute.get(m);
			if (!kept || (kept.fromWeb && words(kept[3]) < 3 && words(line[3]) >= 3)) perMinute.set(m, Object.assign(line, { fromWeb: true }));
		}
	}
	const kept = [...perMinute.values()].sort((p, q) => p[0] - q[0]).map((line) => [...line]);
	if (kept.length) {
		writeFileSync(join(ROOT, 'src/data/captions', `${f.id}.json`), JSON.stringify({ track, lines: kept }));
		captions.push(f.id);
	}

	const { top } = scenesOf(windows, othersOf(f), kept);
	if (top.length && !names.length) throw new Error(`${f.id} ${f.title}: no saved frames for its scene cards`);
	if (top.length) {
		const out = join(ROOT, 'public/scenes', f.id);
		mkdirSync(out);
		await Promise.all(top.map(({ still }) => sharp(join(frameDir, names[Math.min(names.length - 1, Math.floor(still / every))]))
			.resize({ width: SCENE_WIDTH, withoutEnlargement: true }).webp({ quality: 66 }).toFile(join(out, `${still}.webp`))));
		scenes.push(f.id);
	}
}
if (untranslated.size) {
	mkdirSync(join(ROOT, '.cache'), { recursive: true });
	writeFileSync(join(ROOT, '.cache/untranslated.json'), JSON.stringify(Object.fromEntries(untranslated), null, '\t'));
	console.warn(`${untranslated.size} lines have no English yet: add them to src/data/translations.json (.cache/untranslated.json lists them with their language) and rerun`);
}
writeFileSync(join(ROOT, 'src/data/media.json'), JSON.stringify({ frames, captions, scenes }, null, '\t') + '\n');
console.log(`frames for ${Object.keys(frames).length} films, scene stills for ${scenes.length}, captions for ${captions.length}: ${captions.map((id) => films.find((f) => f.id === id).title).join(', ')}`);
