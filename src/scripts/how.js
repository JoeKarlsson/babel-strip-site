// How it works: one film's audio, step by step, from speech windows to its strip. The graphic stays put while the
// steps scroll past; with reduced motion, every step carries its own still drawing instead.
import { hm, hms } from '../lib/format.mjs';
import { langName, ownName } from '../lib/languages.mjs';
import { edgeWhite, fit, prefersReducedMotion, watchSize } from './strip.js';

const { windows, minutes, duration: T } = JSON.parse(document.getElementById('walk-data').textContent);
const INK = '#111111', TINT = '#ffffff', BAND = '#ff8126', SPEECH = '#3a3a3a';
const ms = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const firstOther = minutes.findIndex((code) => code && code !== 'en');

// Step 3 zooms in on four minutes from just before the first Italian window
const firstItalian = windows.find(([, , label]) => label === 'it')[0];
const zoomFrom = Math.floor((firstItalian - 10) / 10) * 10;
// Each step: a caption and the stretch of film it shows, in seconds
const STEPS = [
	{ cap: `The audio track, 0:00 to ${hm(Math.round(T / 60))}`, view: [0, T] },
	{ cap: 'Speech windows: where someone talks', view: [0, T] },
	{ cap: `Each window named: ${hms(zoomFrom)} to ${hms(zoomFrom + 240)}`, view: [zoomFrom, zoomFrom + 240] },
	{ cap: 'Windows, then one block per minute', view: [0, T] },
	{ cap: 'The strip', view: [0, T] },
];

function hatch(ctx) {
	const tile = document.createElement('canvas');
	tile.width = tile.height = 6;
	const t = tile.getContext('2d');
	t.fillStyle = '#d9d9d9'; t.fillRect(0, 0, 6, 6); t.strokeStyle = '#555555'; t.lineWidth = 2; t.beginPath(); t.moveTo(-1, 7); t.lineTo(7, -1); t.stroke();
	return ctx.createPattern(tile, 'repeat');
}
const colorOf = (ctx, label) => label === 'en' ? TINT : label === 'uncertain' ? hatch(ctx) : INK;

/** Draws step `s` into `canvas`, showing the stretch [a, b] seconds */
function draw(canvas, s, [a, b]) {
	const w = canvas.clientWidth || canvas.parentElement.clientWidth, H = w < 600 ? 230 : 380, ctx = fit(canvas, w, H);
	const pad = 16, X = (t) => pad + ((t - a) / (b - a)) * (w - pad * 2), mid = H * 0.46;
	ctx.fillStyle = BAND; ctx.fillRect(0, 0, w, H);
	ctx.font = '600 14px "Bricolage Grotesque"'; ctx.fillStyle = INK;
	// time axis along the bottom
	const span = b - a, tick = span > 3600 ? 3600 : 60;
	ctx.fillRect(pad, H - 34, w - pad * 2, 2);
	for (let t = Math.ceil(a / tick) * tick; t <= b; t += tick) {
		const x = X(t);
		ctx.fillRect(x - 1, H - 40, 2, 8);
		ctx.fillText(span > 3600 ? (t ? t / 3600 + ' h' : '0') : ms(t), Math.min(x + 4, w - 40), H - 14);
	}
	const inView = windows.filter(([s0, e0]) => e0 >= a && s0 <= b);
	if (s === 0) {
		// the whole track as one bar: nothing is known about it yet, so drawing the speech here would give step 2 away
		const h = H * 0.2;
		ctx.fillStyle = SPEECH; ctx.fillRect(X(a), mid - h, X(b) - X(a), h * 2);
		ctx.fillStyle = INK; ctx.font = '800 15px "Bricolage Grotesque"'; ctx.fillText(w < 500 ? 'Nothing named yet' : 'The whole dialogue channel, nothing named yet', pad, mid - h - 10);
	} else if (s === 1 || s === 2) {
		const top = mid - 40, h = 80;
		inView.forEach(([s0, e0, label]) => {
			ctx.fillStyle = s === 1 ? SPEECH : colorOf(ctx, label);
			const x = X(Math.max(s0, a)), ww = Math.max(X(Math.min(e0, b)) - x, s === 2 ? 2 : 0.8);
			ctx.fillRect(x, top, ww, h);
			if (s === 2) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.strokeRect(x, top, ww, h); }
		});
		if (s === 2) {
			// name the windows: language over each, its length under, where the label clears the previous one
			ctx.fillStyle = INK;
			let lastEnd = -1e9;
			inView.forEach(([s0, e0, label]) => {
				const x = X(s0), name = label === 'en' ? 'English' : label === 'uncertain' ? 'not sure' : langName(label);
				ctx.font = '800 15px "Bricolage Grotesque"';
				if (x < lastEnd + 10) return;
				lastEnd = x + ctx.measureText(name).width;
				ctx.fillText(name, x, top - 10);
				ctx.font = '600 13px "Bricolage Grotesque"'; ctx.fillText(`${(e0 - s0).toFixed(1)} s`, x, top + h + 18);
			});
		}
	} else {
		// step 4: windows on a thin row over the minute strip; step 5: the strip alone, big
		const thin = s === 3, mw = (w - pad * 2) / minutes.length, sy = thin ? mid + 6 : mid - 50, sh = thin ? 72 : 110;
		if (thin) inView.forEach(([s0, e0, label]) => { ctx.fillStyle = colorOf(ctx, label); ctx.fillRect(X(s0), mid - 70, Math.max(X(e0) - X(s0), 0.8), 34); });
		if (thin) { ctx.fillStyle = INK; ctx.fillText('every window', pad, mid - 78); ctx.fillText('one block per minute', pad, sy - 8); }
		ctx.fillStyle = INK; ctx.fillRect(pad - 2, sy - 2, w - pad * 2 + 4, sh + 4);
		ctx.fillStyle = BAND; ctx.fillRect(pad, sy, w - pad * 2, sh);
		minutes.forEach((code, m) => { if (!code) return; ctx.fillStyle = code === 'en' ? TINT : INK; ctx.fillRect(pad + m * mw, sy, mw + 0.35, sh); });
		edgeWhite(ctx, minutes.length, (m) => minutes[m] === 'en', (m) => m < minutes.length && !minutes[m], mw, sy, sh, pad);
		if (!thin && firstOther >= 0) {
			ctx.fillStyle = INK; ctx.font = '800 18px "Bricolage Grotesque"';
			ctx.fillRect(pad + firstOther * mw, sy - 30, 2, 30);
			ctx.fillText(`${ownName(minutes[firstOther])}, from ${hm(firstOther)}`, pad + firstOther * mw + 6, sy - 14);
		}
	}
}

await document.fonts.load('600 14px "Bricolage Grotesque"');
if (prefersReducedMotion()) {
	// every step drawn once, in place
	document.querySelectorAll('.step').forEach((el) => { const s = +el.dataset.step, c = el.querySelector('canvas'); watchSize(el, () => draw(c, s, STEPS[s].view)); });
} else {
	const graphic = document.querySelector('.graphic'), canvas = graphic.querySelector('canvas'), cap = graphic.querySelector('.cap');
	let cur = 0, view = STEPS[0].view.slice(), frame = 0, first = true;
	const show = (s) => {
		cur = s; cap.textContent = `${s + 1}. ${STEPS[s].cap}`;
		// the first step shown, say after the browser restores a scrolled page, is drawn in place: nobody asked for a zoom
		if (first) { first = false; view = STEPS[s].view.slice(); return draw(canvas, s, view); }
		// a zoom between views, under 250 ms; other changes redraw at once
		const from = view.slice(), to = STEPS[s].view, t0 = performance.now();
		cancelAnimationFrame(frame);
		const stepFrame = (now) => {
			const k = Math.min(1, (now - t0) / 240), eased = 1 - (1 - k) ** 3;
			// the span grows or shrinks geometrically, so a zoom from the whole film to four minutes eases out as it looks,
			// instead of covering most of the visible change in the first frames
			const s0 = from[1] - from[0], s1 = to[1] - to[0], g = s0 === s1 ? eased : (s0 * (s1 / s0) ** eased - s0) / (s1 - s0);
			view = [from[0] + (to[0] - from[0]) * g, from[1] + (to[1] - from[1]) * g];
			draw(canvas, cur, view);
			if (k < 1) frame = requestAnimationFrame(stepFrame);
		};
		if (from[0] === to[0] && from[1] === to[1]) draw(canvas, s, view); else frame = requestAnimationFrame(stepFrame);
	};
	// design-ok: scroll-driven steps, Joe's concept-site exception (2026-11-24); reduced motion gets static drawings
	const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && show(+e.target.dataset.step)), { rootMargin: '-45% 0px -45% 0px' });
	document.querySelectorAll('.step').forEach((el) => io.observe(el));
	watchSize(graphic, () => draw(canvas, cur, view));
	cap.textContent = `1. ${STEPS[0].cap}`;
}
