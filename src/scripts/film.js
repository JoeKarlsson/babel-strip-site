// A film page: the strip of every stretch of talking, to the second, that drives the still's caption; the languages
// that light up and step through their scenes; where it sits among all 351; the script against the screen; the other
// nominees' strips.
import { dur, eraOf, hms, pct } from '../lib/format.mjs';
import { minuteLanguages } from '../lib/data.mjs';
import { LANG_COLORS, stretchesOf } from '../lib/film.mjs';
import { langName, plainCaption, sayLanguage, sayLine } from '../lib/languages.mjs';
import { loadFilmIndex } from './film-index.js';
import { setWidths } from './widths.js';
import { css, fit, MIN_EDGED_PX, nearScreen, prefersReducedMotion, standLabels, watchSize } from './strip.js';
import { drawCards, filmTip, nearest, pointAtFilms, SHARE_TICKS, shareScale, tickLabel } from './charts.js';
import { everyFilm, viewButtons } from './every-film.js';

const page = JSON.parse(document.getElementById('film-data').textContent);
const { total, windows, year } = page;
const view = document.getElementById('view');
const colorOf = Object.fromEntries(page.others.map(([code, color]) => [code, LANG_COLORS[color]]));
const fillClass = (code) => code === 'en' ? 'bg-white' : code === 'uncertain' ? 'hatch' : `c${page.others.find(([c]) => c === code)?.[1] ?? 0}`;

// the bars and scene blocks the page renders with their sizes in data attributes, which the CSP lets only a script apply
setWidths(view);
view.querySelectorAll('[data-left]').forEach((el) => { el.style.left = el.dataset.left + '%'; });
view.querySelectorAll('[data-flex]').forEach((el) => { el.style.flex = `${el.dataset.flex} 1 0`; });

// ---------- the strip, the playhead and the still's caption ----------
const screen = view.querySelector('.screen'), sub = screen.querySelector('.sub'), tc = screen.querySelector('.tc');
const c = view.querySelector('canvas.strip'), range = view.querySelector('.stripwrap .range'), wrap = view.querySelector('.stripwrap'), playhead = view.querySelector('.playhead');
const labels = view.querySelector('.labels'), hours = view.querySelector('.hours');
const talk = view.querySelector('canvas.talk'), talkhead = view.querySelector('.talkhead');
const minuteCodes = minuteLanguages(windows.map(([start, end, label]) => ({ start, end, label })), total);
// One scale for every film, so a talky film looks talkier than a quiet one: 250 words a minute fills the lane, and
// the few minutes past it are cut at the top
const TALK_FULL = 250;
// lit: the language a click lit up; previewed: the one the sorted strip is pointed at, shown while the pointer is there
let pxPerSec = 1, lit = null, previewed = null, cur = page.start;
const shown = () => previewed ?? lit;
const step = {};
const windowAt = (sec) => windows.find(([a, b]) => sec >= a && sec < b);
const caption = (code) => code === 'uncertain' ? "[speech the models couldn't place]" : sayLanguage(code);
// the film's own subtitle line for the minute, kept only for minutes spoken in another language (scripts/build-media.mjs)
const lineAt = (sec) => page.captions.find(([a]) => Math.floor(a / 60) === Math.floor(sec / 60));
// The still is the film's TMDB still until the visitor moves the playhead; after that, where the film has saved
// frames, it's the frame from that minute
const still = screen.querySelector('img');
let moved = false;
// One frame request at a time: a fast drag asks for the minute it ends on, not all 200 it passed (a megabyte on a phone)
let frameShown = -1, frameLoading = false, frameWanted = -1;
function showFrame(minute) {
	frameWanted = minute;
	if (frameLoading || minute === frameShown) return;
	frameLoading = true; frameShown = minute;
	still.src = `/frames/${encodeURIComponent(page.id)}/${minute}.webp`;
	// a frame that fails to load rejects here and reaches the error reporter (analytics.js) as an unhandled rejection
	still.decode().finally(() => { frameLoading = false; if (frameWanted !== frameShown) showFrame(frameWanted); });
}
function move(sec) {
	if (!moved && page.frames) { moved = true; still.removeAttribute('srcset'); still.removeAttribute('sizes'); still.alt = 'A frame from this minute of the film'; }
	at(sec);
}
function at(sec) {
	cur = Math.max(0, Math.min(total - 1, sec));
	const w = windowAt(cur);
	const line = w && w[2] !== 'en' && w[2] !== 'uncertain' && lineAt(cur);
	sub.innerHTML = line ? sayLine(line[2], line[3], line[4]) : w ? caption(w[2]) : sayLanguage(null);
	if (moved) showFrame(Math.min(page.frames - 1, Math.floor(cur / 60)));
	tc.textContent = `${hms(cur)} of ${hms(total)}`;
	playhead.style.display = 'block';
	playhead.style.translate = c.offsetLeft + c.clientLeft + cur * pxPerSec - 1.5 + 'px 0';
	talkhead.style.display = 'block';
	talkhead.style.height = talk.offsetHeight + 'px';
	talkhead.style.translate = talk.offsetLeft + talk.clientLeft + cur * (talk.clientWidth / total) - 1.5 + 'px 0';
	range.value = String(Math.round(cur));
	range.setAttribute('aria-valuetext', `${hms(cur)}, ${plainCaption(sub.innerHTML)}, ${page.talk[Math.floor(cur / 60)] ?? 0} words that minute`);
}
const hatchPattern = (ctx) => {
	const tile = document.createElement('canvas');
	tile.width = tile.height = 6;
	const t = tile.getContext('2d');
	t.fillStyle = '#d4d4d4'; t.fillRect(0, 0, 6, 6); t.strokeStyle = '#111'; t.beginPath(); t.moveTo(0, 6); t.lineTo(6, 0); t.stroke();
	return ctx.createPattern(tile, 'repeat');
};
// The strip itself, repainted when a language lights up
function paint() {
	const w = c.clientWidth, h = innerWidth < 760 ? 64 : 110, ctx = fit(c, w, h);
	pxPerSec = w / total;
	ctx.fillStyle = css('--' + eraOf(year)[2]); ctx.fillRect(0, 0, w, h);
	const hatch = hatchPattern(ctx);
	// a language under MIN_LANGUAGE_SECONDS has no colour of its own; drawing it in the first language's would misname it
	const drawn = windows.filter(([, , code]) => code === 'en' || code === 'uncertain' || colorOf[code]);
	const white = (code) => (shown() && code !== shown()) || code === 'en';
	for (const [a, b, code] of drawn) {
		ctx.fillStyle = white(code) ? '#ffffff' : code === 'uncertain' ? hatch : colorOf[code];
		// every window at its true width: any minimum, even 1 px for other languages only, inflated them on a phone
		// (Babel drew 78% other-language against a true 55%)
		ctx.fillRect(a * pxPerSec, 0, (b - a) * pxPerSec, h);
	}
	// a dark line where a white window wide enough to stay white meets the era colour, which white is under 3:1 against
	// (DECISIONS.md, 2026-12-08)
	ctx.fillStyle = css('--edge');
	const edged = (win) => white(win[2]) && (win[1] - win[0]) * pxPerSec >= MIN_EDGED_PX;
	const edge = (sec) => ctx.fillRect(sec * pxPerSec - 0.5, 0, 1, h);
	let reach = 0, last = null;
	for (const win of drawn) {
		if (win[0] - reach > 0.05) { if (last && edged(last)) edge(reach); if (edged(win)) edge(win[0]); }
		if (win[1] >= reach) { reach = win[1]; last = win; }
	}
	if (last && edged(last) && total - reach > 0.05) edge(reach);
	paintTalk(hatch);
	at(cur);
}
// Words per minute as bars, in each minute's language; a minute without enough labeled speech for one is hatched
function paintTalk(hatch) {
	const w = talk.clientWidth, h = innerWidth < 760 ? 44 : 72, ctx = fit(talk, w, h), mw = w / (total / 60);
	ctx.fillStyle = css('--' + eraOf(year)[2]); ctx.fillRect(0, 0, w, h);
	page.talk.forEach((words, m) => {
		if (!words) return;
		const code = minuteCodes[m], bh = Math.max(2, Math.min(words / TALK_FULL, 1) * h);
		ctx.fillStyle = !code ? hatch : (shown() && code !== shown()) || code === 'en' ? '#ffffff' : colorOf[code] || '#111111';
		ctx.fillRect(m * mw, h - bh, Math.max(mw - 0.5, 1), bh);
		// a white bar stands on the era colour, so it gets a dark outline (DECISIONS.md, 2026-12-08)
		if (code && mw - 0.5 >= MIN_EDGED_PX && ((shown() && code !== shown()) || code === 'en')) { ctx.strokeStyle = css('--edge'); ctx.lineWidth = 1; ctx.strokeRect(m * mw + 0.5, h - bh + 0.5, Math.max(mw - 0.5, 1) - 1, bh - 1); }
	});
}
/** '1:24' under an hour, '2:02:23' after */
const when = (sec) => sec < 3600 ? `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}` : hms(sec);
// The labels and hour marks, laid out again only when the width changes: rebuilding them on a click would take away
// the focus of the label just pressed
function layout() {
	paint();
	const w = c.clientWidth;
	// each language named once, where it's first heard, as on the home page: the time, a swatch and the name, with its
	// length when it's under a minute. Three rows, the top one filling .labels' 128 px; the languages heard longest
	// take the room first, so a few seconds can't crowd out a main language. One that fits no row is left out, since
	// the table below names every language (DECISIONS.md)
	const firsts = [['en', page.english], ...page.others.map(([code, , seconds]) => [code, seconds])]
		.map(([code, seconds]) => [code, stretchesOf(windows, code)[0]?.[0], seconds]).filter(([, sec]) => sec !== undefined).sort((p, q) => p[1] - q[1]);
	labels.replaceChildren(...firsts.map(([code, sec, seconds]) => {
		const el = document.createElement('button');
		el.type = 'button'; el.className = 'flab'; el.dataset.step = code;
		// built from nodes, not an HTML string, so nothing read from the page's data can become markup
		const time = document.createElement('b');
		time.textContent = when(sec);
		const swatch = document.createElement('i');
		swatch.className = fillClass(code);
		const name = document.createElement('span');
		name.className = 'n';
		name.append(swatch, `${code === 'en' ? 'English' : langName(code)}${seconds < 60 ? ` · ${dur(seconds)}` : ''}`);
		const wrap = document.createElement('span');
		wrap.className = 't';
		wrap.append(time, name);
		el.append(wrap);
		return el;
	}));
	standLabels([...labels.children].map((el, k) => [el, c.clientLeft + firsts[k][1] * pxPerSec - 1, firsts[k][2]]).sort((p, q) => q[2] - p[2]), w, [40, 84, 128]);
	hours.replaceChildren(...[0, 60, 120, 180].filter((m) => m * 60 < total).map((m) => {
		const span = document.createElement('span');
		span.textContent = m ? m / 60 + ' h' : '0 min';
		span.style.left = m * 60 * pxPerSec + 'px';
		return span;
	}));
}
watchSize(wrap, layout);
// The labels are measured to place them, so measure again once the font arrives: a narrower fallback (Linux's) grows on the swap
document.fonts.load('800 17px "Bricolage Grotesque"').then(layout);
for (const lane of [c, talk]) {
	const scrub = (e) => { const r = lane.getBoundingClientRect(); move((e.clientX - r.left - lane.clientLeft) / (lane.clientWidth / total)); };
	lane.addEventListener('pointermove', scrub);
	lane.addEventListener('pointerdown', scrub);
}
// the keyboard and screen readers move the strip through its native range input; the pointer works on the canvas
range.addEventListener('input', () => move(+range.value));

// a language's name lights it on the strip, and each click after steps to its next scene
view.addEventListener('click', (e) => {
	const button = e.target.closest('[data-step]');
	if (!button) return;
	const code = button.dataset.step, stretches = stretchesOf(windows, code);
	if (lit !== code) { lit = code; step[code] = 0; } else step[code] = (step[code] + 1) % stretches.length;
	view.querySelectorAll('.lrow, .seg').forEach((r) => r.classList.toggle('on', r.dataset.code === code));
	view.querySelectorAll('.lrow').forEach((r) => { r.querySelector('.stepnote').textContent = r.dataset.code === code ? `Scene ${step[code] + 1} of ${stretches.length}. ${matchMedia('(hover: hover)').matches ? 'Click' : 'Tap'} again for the next.` : ''; });
	paint(); move(stretches[step[code]][0] + 0.5);
	c.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
});
// pointing at the sorted strip lights that language up on the film's strip
const sortedStrip = view.querySelector('.lsort');
sortedStrip?.addEventListener('pointerover', (e) => { const code = e.target.closest('.seg')?.dataset.code; if (code && code !== previewed) { previewed = code; paint(); } });
sortedStrip?.addEventListener('pointerleave', () => { previewed = null; paint(); });
// a scene card jumps the strip there
view.querySelectorAll('.scards [data-a]').forEach((b) => b.addEventListener('click', () => { move(+b.dataset.a + 0.1); c.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); }));

// ---------- the other nominees' strips and the charts need the list of all 351 ----------
// Loaded once those sections come near the screen, so the list doesn't compete with the still at the top
await nearScreen(...view.querySelectorAll('.mods, .fcards'));
const index = await loadFilmIndex();
const self = index.byId[page.id];
drawCards(index);
await document.fonts.load('800 15px "Bricolage Grotesque"');

/** Text with a paper-coloured halo, so a label drawn over dots or lines stays readable */
function haloText(ctx, text, x, y) {
	const fill = ctx.fillStyle;
	ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = css('--paper'); ctx.strokeText(text, x, y);
	ctx.fillStyle = fill; ctx.fillText(text, x, y);
}

// Among the nominees (DECISIONS.md, 5C, and 2026-12-02): every nominee as a dot the buttons move between views; this
// film named, its year's rivals ringed
const among = view.querySelector('.among');
const amongFilms = index.films.map((g) => ({ id: g.id, t: g.title, y: g.year, s: g.share, g: g.genre, w: g.won, film: g }));
const amongChart = everyFilm(amongFilms, { size: { wide: 340, phone: 380 }, me: self.id });
watchSize(among, () => { among.innerHTML = amongChart.draw(Math.round(among.clientWidth)); amongChart.place(among); });
const amongSay = view.querySelector('[data-among-say]'), yearSay = amongSay.textContent;
viewButtons(among.closest('.mod'), amongChart, (k, v) => { amongSay.textContent = k === 'year' ? yearSay : `${v.q} ${self.title} is the green dot.`; });
pointAtFilms(among, (px, py) => nearest(amongChart.points(), px, py, 12)?.f.film ?? null, {
	onHot: (g) => {
		among.querySelector('.hot')?.classList.remove('hot');
		if (g) among.querySelector(`g.dot[data-i="${index.films.indexOf(g)}"] circle`)?.classList.add('hot');
	},
});

// The script against the screen (DECISIONS.md, 5E): a line per film with a screenplay, from its script's share to the
// share heard; this film in ink
const slope = view.querySelector('canvas[data-v=slope]');
if (slope) {
	const scripted = index.films.filter((g) => g.script);
	let ends = { left: 0, right: 0, y: () => 0 }, slopeHot = null;
	const drawSlope = () => {
		const w = slope.clientWidth, H = 300, top = 26, base = H - 10, left = 64, right = w - 64, ctx = fit(slope, w, H);
		const y = (share) => base - shareScale(share) * (base - top);
		ends = { left, right, y };
		ctx.fillStyle = css('--paper'); ctx.fillRect(0, 0, w, H);
		ctx.font = '600 13px "Bricolage Grotesque"'; ctx.fillStyle = css('--muted');
		for (const t of SHARE_TICKS) ctx.fillText(tickLabel(t), 0, y(t) + 4);
		ctx.font = '800 14px "Bricolage Grotesque"'; ctx.fillStyle = css('--ink');
		ctx.fillText('Script', left - 22, 14); ctx.fillText('Screen', right - 24, 14);
		ctx.fillRect(left - 1, top, 2, base - top); ctx.fillRect(right - 1, top, 2, base - top);
		const line = (g, color, width) => { ctx.beginPath(); ctx.moveTo(left, y(g.script[0])); ctx.lineTo(right, y(g.script[1])); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke(); };
		for (const g of scripted) if (g !== self && g !== slopeHot) line(g, '#8a8a8a', 1); // 3.45:1 on paper: the other films' lines are content (WCAG 1.4.11)
		if (slopeHot && slopeHot !== self) line(slopeHot, css('--muted'), 2.5);
		line(self, css('--ink'), 4);
		ctx.font = '800 15px "Bricolage Grotesque"'; ctx.fillStyle = css('--ink');
		haloText(ctx, self.title, left + 8, Math.max(top + 14, y(self.script[0]) - 8));
	};
	watchSize(slope, drawSlope);
	// the line nearest the pointer at its distance across, within 6 px
	const lineAt = (px, py) => {
		const t = (px - ends.left) / (ends.right - ends.left);
		if (t < 0 || t > 1) return null;
		let best = null, distance = 6;
		for (const g of scripted) {
			const d = Math.abs(ends.y(g.script[0]) + (ends.y(g.script[1]) - ends.y(g.script[0])) * t - py);
			if (d < distance) { distance = d; best = g; }
		}
		return best;
	};
	pointAtFilms(slope, lineAt, { label: (g) => filmTip(g, `script ${pct(g.script[0])}, screen ${pct(g.script[1])}`), onHot: (g) => { slopeHot = g; drawSlope(); } });
}
