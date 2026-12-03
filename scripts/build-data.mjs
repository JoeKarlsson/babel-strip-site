// Builds the site's data from the public babel-strip-data repo at the commit pinned in data-source.json.
// Writes src/data/generated/films.json (every film, for the home page and search) and
// src/data/generated/films/<imdb>.json (one film's windows and words per minute, for its page). Never committed: see .gitignore.
//
// Usage: npm run data                       clones the pinned commit into .data/ the first time
//        BABEL_DATA_DIR=../babel-strip-data npm run data    reads a checkout you already have (must be at the pinned commit)
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { builderStamp } from '../src/lib/dataset-freshness.mjs';
import { correct, fold, minuteLanguages, shares, wordsPerMinute } from '../src/lib/data.mjs';
import { newestFirst } from '../src/lib/format.mjs';
import { parseCsv, slugify } from '../src/lib/text.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const source = JSON.parse(readFileSync(join(ROOT, 'data-source.json'), 'utf8'));
const dir = process.env.BABEL_DATA_DIR ?? join(ROOT, '.data/babel-strip-data');
const git = (...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim();

if (!existsSync(dir)) {
	mkdirSync(join(ROOT, '.data'), { recursive: true });
	execFileSync('git', ['clone', '--quiet', '--filter=blob:none', '--no-checkout', source.repo, dir], { stdio: 'inherit' });
	git('checkout', '--quiet', source.commit);
}
const head = git('rev-parse', 'HEAD');
if (!head.startsWith(source.commit) && !source.commit.startsWith(head)) {
	throw new Error(`${dir} is at ${head}, but data-source.json pins ${source.commit}: check that commit out, or update the pin`);
}

const read = (path) => readFileSync(join(dir, path), 'utf8');
const json = (path) => JSON.parse(read(path));
const nominees = new Map(parseCsv(read('lists/best-picture-nominees.csv')).map((r) => [r.imdb_id, r]));
const details = new Map(parseCsv(read('data/film-details.csv')).map((r) => [r.imdb_id, r]));
const published = new Map(parseCsv(read('analysis/shares.csv')).map((r) => [r.imdb_id, r]));
const tmdb = JSON.parse(readFileSync(join(ROOT, 'src/data/tmdb.json'), 'utf8'));
const scripts = new Map(json('analysis/rq6/rq6.json').films.filter((x) => x.status === 'aligned').map((x) => [x.imdb_id, x]));

// Hand labels, second listens (the -review files) applied last, as fold_judges.hand_labels does
const heard = {};
for (const name of readdirSync(join(dir, 'analysis')).filter((n) => /^hand-labels-.*\.json$/.test(n)).sort((a, b) => Number(a.includes('-review')) - Number(b.includes('-review')) || a.localeCompare(b))) {
	for (const item of json(`analysis/${name}`)) (heard[item.film] ??= {})[item.start] = item.heard;
}
const renames = {};
for (const c of json('analysis/language-corrections.json')) (renames[c.film] ??= {})[c.from] = c.to;

const out = join(ROOT, 'src/data/generated');
mkdirSync(join(out, 'films'), { recursive: true });
const films = [];
const mismatches = [];
for (const id of readdirSync(join(dir, 'films')).filter((n) => /^tt\d+$/.test(n)).sort()) {
	const strip = json(`films/${id}/strip.json`);
	const judged = existsSync(join(dir, `films/${id}/judged.json`)) ? json(`films/${id}/judged.json`).windows : [];
	const segs = correct(fold(strip.segments, judged, heard[id]), renames[id]);
	const s = shares(segs);
	const pub = published.get(id), nom = nominees.get(id), det = details.get(id) ?? {};
	if (!pub || !nom) throw new Error(`${id} is in films/ but not in shares.csv or the nominee list`);
	// The site must say what the published data says
	for (const [mine, theirs] of [[s.nonEnglish, pub.non_english], [s.low, pub.low], [s.high, pub.high]]) {
		if (String(mine ?? '') !== String(theirs === '' ? '' : Number(theirs))) mismatches.push(`${id} ${pub.title}: ${mine} vs ${theirs}`);
	}
	// How the talking was settled: by the two local models, by the judges' vote, or still unclear
	const judgedStarts = new Set(judged.filter((w) => w.label === 'uncertain').map((w) => w.start));
	const settled = { models: 0, judges: 0, unclear: 0 };
	for (const seg of segs) settled[seg.label === 'uncertain' ? 'unclear' : judgedStarts.has(seg.start) ? 'judges' : 'models'] += seg.end - seg.start;
	const script = scripts.get(id);
	const film = {
		id, slug: slugify(pub.title, Number(pub.year)), title: pub.title, year: Number(pub.year), won: pub.won === 'yes',
		runtime: Number(det.runtime_min) || null, director: det.director || '', genres: (det.genres || '').split(',').map((x) => x.trim()).filter(Boolean), imdbLanguages: (det.imdb_languages || '').split(',').map((x) => x.trim()).filter(Boolean),
		setIn: (det.narrative_countries || '').split(';').map((x) => x.trim()).filter(Boolean), backdrop: tmdb[id]?.backdrop ?? null,
		share: s.nonEnglish ?? 0, low: s.low ?? 0, high: s.high ?? 0, speech: Math.round(s.speech), duration: Math.round(strip.duration),
		languages: Object.entries(s.seconds).filter(([l]) => l !== 'en' && l !== 'uncertain').sort((a, b) => b[1] - a[1]).map(([l, v]) => [l, Math.round(v * 10) / 10]),
		english: Math.round(s.seconds.en ?? 0), unclear: Math.round(s.seconds.uncertain ?? 0),
		settled: Object.fromEntries(Object.entries(settled).map(([k, v]) => [k, Math.round(v)])),
		script: script ? [Math.round(script.planned_share * 10000) / 10000, Math.round(script.measured_share * 10000) / 10000, Math.round(script.planned_share_prose * 10000) / 10000] : null,
		minutes: minuteLanguages(segs, strip.duration),
	};
	films.push(film);
	// counted in each window's final language, after the judges and corrections: a Japanese window the local models left
	// uncertain must still be counted by characters
	const finalLabel = new Map(segs.map((g) => [g.start, g.label]));
	const talk = wordsPerMinute(json(`films/${id}/enrich.json`).windows.map((w) => ({ ...w, label: finalLabel.get(w.start) ?? w.label })), strip.duration);
	writeFileSync(join(out, `films/${id}.json`), JSON.stringify({ id, windows: segs.map((g) => [Math.round(g.start * 10) / 10, Math.round(g.end * 10) / 10, g.label]), talk }));
}
if (mismatches.length) throw new Error(`${mismatches.length} films' shares differ from analysis/shares.csv:\n${mismatches.slice(0, 20).join('\n')}`);
const slugs = new Set(films.map((f) => f.slug));
if (slugs.size !== films.length) throw new Error('two films share a URL slug');
films.sort(newestFirst);
// how far to trust the labels, for the numbers page: hand labels against the pipeline, and the talk left unsure, by decade
const confirm = json('analysis/confirm/results.json');
const trust = {
	agreement: Object.entries(confirm.hand_label_agreement_by_decade).map(([decade, v]) => ({ decade, films: v.films, clear: v.clear, agree: v.agree, otherHeard: v.heard_not_english, otherCaught: v.caught_not_english })),
	uncertain: confirm.accuracy_by_decade.map((x) => ({ decade: x.decade, share: x.median_uncertain_share })),
};
// the dataset commit's date is when every page last changed: the sitemap's lastmod
writeFileSync(join(out, 'films.json'), JSON.stringify({ commit: head, builder: builderStamp(readFileSync(new URL(import.meta.url))), committed: git('show', '-s', '--format=%cs', head), films, trust }));
console.log(`${films.length} films from babel-strip-data@${head.slice(0, 7)}; every share matches analysis/shares.csv -> src/data/generated/`);
