// A film page: the strip of every stretch of talking, to the second, that drives the still's caption; the languages
// that light up and step through their scenes; the ranking among all 351; the other nominees' strips.
import { eraOf, escapeHtml, filmPath, hms, pct } from '../lib/format.mjs';
import { minuteLanguages } from '../lib/data.mjs';
import { LANG_COLORS, stretchesOf } from '../lib/film.mjs';
import { langName, plainCaption, sayLanguage, sayLine } from '../lib/languages.mjs';
import { loadFilmIndex } from './film-index.js';
import { css, drawStrip, fit, nearScreen, prefersReducedMotion, standLabels, watchSize } from './strip.js';

const page = JSON.parse(document.getElementById('film-data').textContent);
const { total, windows, year } = page;
const view = document.getElementById('view');
const colorOf = Object.fromEntries(page.others.map(([code, color]) => [code, LANG_COLORS[color]]));
const fillClass = (code) => code === 'en' ? 'bg-white' : code === 'uncertain' ? 'hatch' : `c${page.others.find(([c]) => c === code)?.[1] ?? 0}`;

// the bars and scene blocks the page renders with their sizes in data attributes, which the CSP lets only a script apply
view.querySelectorAll('[data-w]').forEach((el) => { el.style.width = el.dataset.w + '%'; });
view.querySelectorAll('[data-left]').forEach((el) => { el.style.left = el.dataset.left + '%'; });

// ---------- the strip, the playhead and the still's caption ----------
const screen = view.querySelector('.screen'), sub = screen.querySelector('.sub'), tc = screen.querySelector('.tc');
const c = view.querySelector('canvas.strip'), wrap = view.querySelector('.stripwrap'), playhead = view.querySelector('.playhead');
const labels = view.querySelector('.labels'), hours = view.querySelector('.hours');
const talk = view.querySelector('canvas.talk'), talkhead = view.querySelector('.talkhead');
const minuteCodes = minuteLanguages(windows.map(([start, end, label]) => ({ start, end, label })), total);
// One scale for every film, so a talky film looks talkier than a quiet one: 250 words a minute fills the lane, and
// the few minutes past it are cut at the top
const TALK_FULL = 250;
let pxPerSec = 1, lit = null, cur = page.start;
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
	still.src = `/frames/${page.id}/${minute}.webp`;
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
	c.setAttribute('aria-valuenow', String(Math.round(cur)));
	c.setAttribute('aria-valuetext', `${hms(cur)}, ${plainCaption(sub.innerHTML)}, ${page.talk[Math.floor(cur / 60)] ?? 0} words that minute`);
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
	for (const [a, b, code] of windows) {
		ctx.fillStyle = (lit && code !== lit) || code === 'en' ? '#ffffff' : code === 'uncertain' ? hatch : colorOf[code] || '#111111';
		ctx.fillRect(a * pxPerSec, 0, Math.max((b - a) * pxPerSec, 2), h); // even a 6-second stretch stays visible
	}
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
		ctx.fillStyle = !code ? hatch : (lit && code !== lit) || code === 'en' ? '#ffffff' : colorOf[code] || '#111111';
		ctx.fillRect(m * mw, h - bh, Math.max(mw - 0.5, 1), bh);
	});
}
/** '1:24' under an hour, '2:02:23' after */
const when = (sec) => sec < 3600 ? `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}` : hms(sec);
// The labels and hour marks, laid out again only when the width changes: rebuilding them on a click would take away
// the focus of the label just pressed
function layout() {
	paint();
	const w = c.clientWidth;
	// each language named once, where it's first heard, as on the home page: the time, a swatch and the name. Three
	// rows, the top one filling .labels' 128 px; one that fits none is left out, since the table below names every
	// language (DECISIONS.md)
	const firsts = ['en', ...page.others.map(([code]) => code)]
		.map((code) => [code, stretchesOf(windows, code)[0]?.[0]]).filter(([, sec]) => sec !== undefined).sort((p, q) => p[1] - q[1]);
	labels.replaceChildren(...firsts.map(([code, sec]) => {
		const el = document.createElement('button');
		el.type = 'button'; el.className = 'flab'; el.dataset.step = code;
		el.innerHTML = `<span class="t"><b>${when(sec)}</b><span class="n"><i class="${fillClass(code)}"></i>${code === 'en' ? 'English' : langName(code)}</span></span>`;
		return el;
	}));
	standLabels([...labels.children].map((el, k) => [el, c.clientLeft + firsts[k][1] * pxPerSec - 1]), w, [40, 84, 128]);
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
c.addEventListener('keydown', (e) => {
	const delta = { ArrowLeft: -10, ArrowDown: -10, ArrowRight: 10, ArrowUp: 10, PageDown: 60, PageUp: -60 }[e.key];
	if (delta) { e.preventDefault(); move(cur + delta); }
	if (e.key === 'Home') { e.preventDefault(); move(0); }
	if (e.key === 'End') { e.preventDefault(); move(total - 1); }
});

// a language's name lights it on the strip, and each click after steps to its next scene
view.addEventListener('click', (e) => {
	const button = e.target.closest('[data-step]');
	if (!button) return;
	const code = button.dataset.step, stretches = stretchesOf(windows, code);
	if (lit !== code) { lit = code; step[code] = 0; } else step[code] = (step[code] + 1) % stretches.length;
	view.querySelectorAll('.lrow').forEach((r) => r.classList.toggle('on', r.dataset.code === code));
	view.querySelectorAll('.lrow:not(.head)').forEach((r) => { r.querySelector('.stepnote').textContent = r.dataset.code === code ? `Scene ${step[code] + 1} of ${stretches.length}. ${matchMedia('(hover: hover)').matches ? 'Click' : 'Tap'} again for the next.` : ''; });
	paint(); move(stretches[step[code]][0] + 0.5);
	c.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
});
// a scene card jumps the strip there
view.querySelectorAll('.scards [data-a]').forEach((b) => b.addEventListener('click', () => { move(+b.dataset.a + 0.1); c.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' }); }));

// ---------- the other nominees' strips and the ranking need the list of all 351 ----------
const tip = document.querySelector('.tip');
const showTip = (html, x, y) => {
	tip.innerHTML = html; tip.style.display = 'block';
	tip.style.translate = `${Math.min(x + 14, innerWidth - tip.offsetWidth - 8)}px ${y + 16 + tip.offsetHeight > innerHeight ? y - tip.offsetHeight - 10 : y + 16}px`;
};
const hideTip = () => { tip.style.display = 'none'; };

// Loaded once those sections come near the screen, so the list doesn't compete with the still at the top
await nearScreen(...view.querySelectorAll('.mods, .siblings'));
const index = await loadFilmIndex();
const self = index.byId[page.id];
view.querySelectorAll('.siblings a').forEach((a) => {
	const g = index.byId[a.dataset.id], cv = a.querySelector('canvas');
	watchSize(cv, () => drawStrip(cv, g, cv.clientWidth, 12, index.maxMinutes));
});

// Among the nominees: all 351 as bars, tallest first; this film's bar in ink with its rank
await document.fonts.load('800 15px "Bricolage Grotesque"');
const sorted = [...index.films].sort((p, q) => q.share - p.share), place = sorted.indexOf(self) + 1;
const among = view.querySelector('canvas[data-v=among]');
let barWidth = 1;
watchSize(among, () => {
	const w = among.clientWidth, H = 220, top = 34, base = H - 24, ctx = fit(among, w, H);
	barWidth = w / sorted.length;
	ctx.fillStyle = css('--paper'); ctx.fillRect(0, 0, w, H);
	ctx.strokeStyle = '#d4d4d4'; ctx.lineWidth = 1;
	[0, 0.5, 1].forEach((v) => { const y = base - v * (base - top) + 0.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); });
	sorted.forEach((g, i) => { const h = Math.max(g.share * (base - top), g.share > 0 ? 1 : 0); ctx.fillStyle = g === self ? css('--ink') : '#b4b4b4'; ctx.fillRect(i * barWidth, base - h, Math.max(barWidth - 0.5, 0.5), h); });
	// the scale on the right: the tallest bars, and this film's label, are on the left
	ctx.fillStyle = css('--ink'); ctx.font = '600 13px "Bricolage Grotesque"';
	const right = (t) => w - ctx.measureText(t).width;
	ctx.fillText('100%', right('100%'), top - 4); ctx.fillText('50%', right('50%'), top + (base - top) / 2 - 4);
	const x = (place - 0.5) * barWidth, h = self.share * (base - top);
	ctx.fillRect(x - 1, base - h - 18, 2, 14);
	ctx.font = '800 15px "Bricolage Grotesque"';
	const label = `${self.title}, ${pct(self.share)}`, lw = ctx.measureText(label).width;
	ctx.fillText(label, Math.min(Math.max(x - lw / 2, 0), w - lw), Math.max(14, base - h - 22));
});
const barAt = (e) => sorted[Math.floor((e.clientX - among.getBoundingClientRect().left) / barWidth)];
among.addEventListener('pointermove', (e) => { const g = barAt(e); if (g) showTip(`<b>${escapeHtml(g.title)} (${g.year})</b>number ${sorted.indexOf(g) + 1}, ${pct(g.share)} not in English`, e.clientX, e.clientY); else hideTip(); });
among.addEventListener('pointerleave', hideTip);
// A mouse opens the bar it points at. A finger can't point first, and the bars are a pixel wide on a phone: the first
// tap names the film, a second tap on the same bar opens it
let amongPointer = 'mouse', named = null;
among.addEventListener('pointerdown', (e) => { amongPointer = e.pointerType; });
among.addEventListener('click', (e) => {
	const g = barAt(e);
	if (!g) return;
	if (amongPointer !== 'mouse' && named !== g) { named = g; return showTip(`<b>${escapeHtml(g.title)} (${g.year})</b>number ${sorted.indexOf(g) + 1}, ${pct(g.share)} not in English. Tap again to open it.`, e.clientX, e.clientY); }
	location.href = filmPath(g.slug);
});
