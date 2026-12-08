// Drawing a film's minute strip on a canvas, shared by every page: English in the era's tint (white),
// any other language in ink, no one talking left as the era's colour.
import { eraOf } from '../lib/format.mjs';

// The page's colour tokens never change after load, and a wall draw asks for them about 90,000 times
const tokens = new Map();
export const css = (name) => {
	if (!tokens.has(name)) tokens.set(name, getComputedStyle(document.documentElement).getPropertyValue(name).trim());
	return tokens.get(name);
};

/** Resolves once any of the elements comes within 300px of the screen, so work below the first screen waits for it */
export const nearScreen = (...elements) => new Promise((resolve) => {
	const observer = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { observer.disconnect(); resolve(); } }, { rootMargin: '300px' });
	elements.forEach((el) => observer.observe(el));
});

/** The spotlit language's minute character, or null for all; with one on, every other language drops to the tint */
export const spotlight = { char: null };

/** Sizes a canvas for the screen's pixel density and returns its context, in CSS pixels */
export function fit(canvas, w, h) {
	const ratio = devicePixelRatio || 1;
	canvas.width = Math.round(w * ratio);
	canvas.height = Math.round(h * ratio);
	// a border-box canvas's CSS height includes its border; without it the drawing is squeezed into h minus the border
	const border = getComputedStyle(canvas).boxSizing === 'border-box' ? canvas.offsetHeight - canvas.clientHeight : 0;
	canvas.style.height = h + border + 'px';
	const ctx = canvas.getContext('2d');
	ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
	return ctx;
}

const TINT = '--paper';
export const minuteColor = (ch) => ch === 'e' ? css(TINT) : spotlight.char && ch !== spotlight.char ? css(TINT) : css('--ink');

/** Narrower white than this stays unedged: two 1 px edges would leave it reading as dark grey (DECISIONS.md, 2026-12-08) */
export const MIN_EDGED_PX = 4;

/**
 * A 1 px dark line wherever a run of white minutes at least MIN_EDGED_PX wide meets bare ground, the era colour or the grey
 * past a film's end: white is under 3:1 against both (DECISIONS.md, 2026-12-08). Dark grey, not ink, so it never reads as a
 * moment of another language. Minutes 0 to n - 1 start at x0, mw wide; bare(n) says what follows the last.
 */
export function edgeWhite(ctx, n, white, bare, mw, top, h, x0 = 0) {
	ctx.fillStyle = css('--edge');
	for (let s = 0; s < n; s++) {
		if (!white(s)) continue;
		let e = s;
		while (e < n && white(e)) e++;
		if ((e - s) * mw >= MIN_EDGED_PX) {
			if (s > 0 && bare(s - 1)) ctx.fillRect(x0 + s * mw - 0.5, top, 1, h);
			if (bare(e)) ctx.fillRect(x0 + e * mw - 0.5, top, 1, h);
		}
		s = e;
	}
}

/** A film's strip, `scaleTo` minutes wide (the longest film, to compare films; its own length otherwise) */
export function drawStrip(canvas, f, w, h, scaleTo = f.minutes.length, playhead = -1) {
	const band = eraOf(f.year)[2], ctx = fit(canvas, w, h), mw = w / scaleTo, ms = f.minutes;
	// past the film's end in grey, as zoomStrip does: paper would read as more English
	ctx.fillStyle = '#d4d4d4'; ctx.fillRect(0, 0, w, h);
	ctx.fillStyle = css('--' + band); ctx.fillRect(0, 0, ms.length * mw, h);
	for (let m = 0; m < ms.length;) {
		let end = m + 1;
		if (ms[m] === '.') { m = end; continue; }
		const color = minuteColor(ms[m]);
		while (end < ms.length && ms[end] !== '.' && minuteColor(ms[end]) === color) end++;
		ctx.fillStyle = color; ctx.fillRect(m * mw, 0, (end - m) * mw, h);
		m = end;
	}
	edgeWhite(ctx, ms.length, (i) => i < ms.length && ms[i] !== '.' && minuteColor(ms[i]) === css(TINT), (i) => i < ms.length ? ms[i] === '.' : scaleTo > ms.length, mw, 0, h);
	if (playhead >= 0) markMinute(ctx, playhead, mw, h);
}

/**
 * The minute under the pointer: a box around its block, and a line at the pointer's exact spot.
 * playhead is in minutes; a whole number means "this minute" and the line goes in its middle.
 */
export function markMinute(ctx, playhead, mw, h, at = Number.isInteger(playhead) ? playhead + 0.5 : playhead) {
	const m = Math.floor(playhead);
	ctx.strokeStyle = css('--ink'); ctx.lineWidth = 2; ctx.strokeRect(m * mw - 1, 1, mw + 2, h - 2);
	ctx.fillStyle = '#ffffff'; ctx.fillRect(at * mw - 1.5, 0, 3, h);
	ctx.fillStyle = css('--ink'); ctx.fillRect(at * mw - 0.5, 0, 1, h);
}

/** The hover card's close-up: 31 minutes around `m`, each one wide enough to see and aim at */
export function zoomStrip(canvas, f, m, w, h, span = 31) {
	const band = eraOf(f.year)[2], ctx = fit(canvas, w, h), mw = w / span, first = m - Math.floor(span / 2), ms = f.minutes;
	ctx.fillStyle = '#d4d4d4'; ctx.fillRect(0, 0, w, h); // before the start or after the end: no colour from the key
	// the hairlines between the film's minutes in the edge colour, so white stands off the era colour and the grey (DECISIONS.md, 2026-12-08)
	const k0 = Math.max(0, -first), k1 = Math.min(span, ms.length - first);
	ctx.fillStyle = css('--edge'); ctx.fillRect(k0 * mw - 1, 0, (k1 - k0) * mw + 1, h);
	for (let k = 0; k < span; k++) {
		const i = first + k;
		if (i < 0 || i >= ms.length) continue;
		ctx.fillStyle = ms[i] === '.' ? css('--' + band) : minuteColor(ms[i]);
		ctx.fillRect(k * mw, 0, mw - 1, h);
	}
	markMinute(ctx, Math.floor(span / 2), mw, h);
	return [Math.max(0, first), Math.min(ms.length, first + span)];
}

/**
 * Calls `draw` now, so no frame shows a blank canvas, and again whenever `element`'s width changes.
 * Every drawing here follows the width (heights come from it), and drawing changes heights, so redrawing on height
 * changes, or inside the observer's own callback, would feed the observer its own changes: WebKit reports that as
 * "ResizeObserver loop completed with undelivered notifications".
 */
export function watchSize(element, draw) {
	let lastWidth = Math.round(element.getBoundingClientRect().width), queued = false;
	draw();
	const observer = new ResizeObserver(([entry]) => {
		const width = Math.round(entry.contentRect.width);
		if (width === lastWidth || queued) return;
		lastWidth = width; queued = true;
		requestAnimationFrame(() => { queued = false; draw(); });
	});
	observer.observe(element);
	return observer;
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Stands labels on a strip, as on the home page and film pages: each [element, x] goes at x px from the strip's left,
 * hangs to the left of its line near the right edge (class "flip"), and takes the lowest row where it clears every
 * label placed before it, in the order given. One that fits no row is removed. rowHeights: each row's box height,
 * lowest first; the box's left border is the line down to the strip, and lower rows sit in front so a taller label's
 * line passes behind their words.
 */
export function standLabels(labels, width, rowHeights) {
	// each row's labels as [left, right], so the labels given first get the room wherever they sit along the strip
	const placed = rowHeights.map(() => []);
	for (const [el, x] of labels) {
		el.style.left = x + 'px';
		let left = x, right = x + el.offsetWidth;
		if (right > width) { el.classList.add('flip'); right = left; left -= el.offsetWidth; }
		const row = placed.findIndex((spans) => spans.every(([l, r]) => left > r + 8 || right < l - 8));
		if (row < 0) { el.remove(); continue; }
		placed[row].push([left, right]);
		el.style.height = rowHeights[row] + 'px'; el.style.zIndex = String(rowHeights.length - row);
	}
}
