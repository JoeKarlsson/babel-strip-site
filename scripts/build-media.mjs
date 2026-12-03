// Builds the film-page media that only exist on the machine that measured the films, not in the public dataset:
// one saved frame per minute for the 25 films whose frames were kept, and one line a minute of each film's own English
// subtitles for what's spoken in another language, where its subtitle track covers it. Joe approved both as short excerpts
// (DECISIONS.md, 2026-12-01). The output is committed, since CI can't reach the media:
//   public/frames/<imdb>/<minute>.webp     src/data/captions/<imdb>.json     src/data/media.json (what exists)
// and, for every film, a still from each of its longest scenes in another language (Joe, 2026-12-02: images from those
// scenes on all the film pages): public/scenes/<imdb>/<second>.webp
//
// Usage: BABEL_MEDIA_DIR=../babel-strip/media/kept npm run media    (after npm run data)
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { isDialogue, parseSrt, soundOnly } from '../src/lib/captions.mjs';
import { othersOf, scenesOf } from '../src/lib/film.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const MEDIA = process.env.BABEL_MEDIA_DIR;
if (!MEDIA || !existsSync(MEDIA)) throw new Error('Set BABEL_MEDIA_DIR to the measuring repo\'s media/kept folder');

// the measuring run saved a frame a minute for its first films, then one every 10 seconds
const FRAME_INTERVALS = [10, 60];
// the pilot films whose frame a minute Joe approved for the strip's scrubbing (DECISIONS.md, 2026-12-01)
const PILOT_FRAMES = new Set(['tt0068646', 'tt0071562', 'tt0072684', 'tt0077928', 'tt0077416', 'tt0082971', 'tt0099348', 'tt0099674', 'tt0253474', 'tt0335266', 'tt0449467', 'tt1010048', 'tt0361748', 'tt0887912', 'tt1193138', 'tt1024648', 'tt5726616', 'tt1825683', 'tt6155172', 'tt1950186', 'tt10633456', 'tt3581652', 'tt6710474', 'tt14444726', 'tt13238346']);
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
const OTHER = (label) => label !== 'en' && label !== 'uncertain';

const films = JSON.parse(readFileSync(join(ROOT, 'src/data/generated/films.json'), 'utf8')).films;
const windowsOf = (id) => JSON.parse(readFileSync(join(ROOT, 'src/data/generated/films', `${id}.json`), 'utf8')).windows;

const overlap = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c));

const frames = {}, captions = [], scenes = [];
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
	if (names.length && PILOT_FRAMES.has(f.id)) {
		const out = join(ROOT, 'public/frames', f.id), minutes = Math.ceil(f.duration / 60);
		mkdirSync(out);
		// the frame from the middle of each minute, so it shows that minute's block on the strip
		await Promise.all(Array.from({ length: minutes }, (_, m) => {
			const name = names[Math.min(names.length - 1, Math.floor((m * 60 + 30) / every))];
			return sharp(join(frameDir, name)).webp({ quality: 62 }).toFile(join(out, `${m}.webp`));
		}));
		frames[f.id] = minutes;
	}

	let sceneLines = [];
	const subDir = join(dir, 'subtitles');
	if (other.reduce((sum, [a, b]) => sum + b - a, 0) >= MIN_OTHER_SECONDS && existsSync(subDir)) {
		const tracks = readdirSync(subDir).filter((n) => /eng/.test(n) && n.endsWith('.srt')).map((name) => {
			const cues = parseSrt(readFileSync(join(subDir, name), 'utf8')).filter(([, , text]) => !soundOnly(text));
			const coverage = other.filter(([a, b]) => cues.some(([c, d]) => overlap(a, b, c, d) > 0)).length / other.length;
			return { name, cues, coverage };
		}).sort((p, q) => q.coverage - p.coverage);
		const best = tracks[0];
		if (best?.coverage >= MIN_COVERAGE) {
			// only the lines spoken in another language, each tagged with that language: never the film's English dialogue
			const lines = best.cues.flatMap(([a, b, text]) => {
				const spans = other.map(([c, d, label]) => [overlap(a, b, c, d), label]).filter(([o]) => o > 0).sort((p, q) => q[0] - p[0]);
				return spans.length && spans[0][0] >= (b - a) / 2 ? [[Math.round(a * 10) / 10, Math.round(b * 10) / 10, spans[0][1], text]] : [];
			});
			// short excerpts, not the script: one line a minute, the minute's first of three words or more if it has one
			const perMinute = new Map();
			for (const line of lines) {
				const m = Math.floor(line[0] / 60), kept = perMinute.get(m);
				if (!kept || (kept[3].split(' ').length < 3 && line[3].split(' ').length >= 3)) perMinute.set(m, line);
			}
			// what was said in the film's own language during each kept line, transcribed from just that span on the GPU
			// server (originals.json, beside the film's audio); a line Whisper filled with a stock phrase is left out
			const originalsFile = join(dir, 'originals.json');
			const originals = new Map((existsSync(originalsFile) ? JSON.parse(readFileSync(originalsFile, 'utf8')).lines : []).map(([start, ...rest]) => [start, rest]));
			const kept = [...perMinute.values()].map((line) => {
				const [original, logprob, noSpeech] = originals.get(line[0]) ?? [];
				return isDialogue(original) && logprob >= MIN_LOGPROB && noSpeech <= MAX_NO_SPEECH ? [...line, original] : line;
			});
			writeFileSync(join(ROOT, 'src/data/captions', `${f.id}.json`), JSON.stringify({ track: best.name, coverage: Math.round(best.coverage * 100) / 100, lines: kept }));
			captions.push(f.id);
			sceneLines = kept;
		}
	}

	const { top } = scenesOf(windows, othersOf(f), sceneLines);
	if (top.length && !names.length) throw new Error(`${f.id} ${f.title}: no saved frames for its scene cards`);
	if (top.length) {
		const out = join(ROOT, 'public/scenes', f.id);
		mkdirSync(out);
		await Promise.all(top.map(({ still }) => sharp(join(frameDir, names[Math.min(names.length - 1, Math.floor(still / every))]))
			.resize({ width: SCENE_WIDTH, withoutEnlargement: true }).webp({ quality: 66 }).toFile(join(out, `${still}.webp`))));
		scenes.push(f.id);
	}
}
writeFileSync(join(ROOT, 'src/data/media.json'), JSON.stringify({ frames, captions, scenes }, null, '\t') + '\n');
console.log(`frames for ${Object.keys(frames).length} films, scene stills for ${scenes.length}, captions for ${captions.length}: ${captions.map((id) => films.find((f) => f.id === id).title).join(', ')}`);
