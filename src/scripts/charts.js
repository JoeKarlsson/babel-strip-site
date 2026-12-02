// What the film, group and index pages' charts share: the hover tip, the square-root share scale, pointing at a film
// on a canvas, and the film cards' strips
import { escapeHtml, filmPath, pct, stillUrl } from '../lib/format.mjs';
import { drawStrip, watchSize } from './strip.js';

const tip = document.querySelector('.tip');
export function showTip(html, x, y) {
	tip.innerHTML = html; tip.style.display = 'block';
	tip.style.translate = `${Math.min(x + 14, innerWidth - tip.offsetWidth - 8)}px ${y + 16 + tip.offsetHeight > innerHeight ? y - tip.offsetHeight - 10 : y + 16}px`;
}
export const hideTip = () => { tip.style.display = 'none'; };
// Esc dismisses the tip without moving the pointer (WCAG 1.4.13)
addEventListener('keydown', (e) => { if (e.key === 'Escape') hideTip(); });
/** A film's tip: its still, title, year and share; `more` adds a line */
export const filmTip = (f, more = `${pct(f.share)} not in English`) =>
	`${f.backdrop ? `<img src="${stillUrl(f, 400)}" width="1280" height="720" alt="">` : ''}<b>${escapeHtml(f.title)} (${f.year})</b>${more}`;

/** Shares on a square-root scale, 0..1 to 0..1, so the many films near 0% spread out instead of piling up */
export const shareScale = Math.sqrt;
export const SHARE_TICKS = [0, 0.01, 0.05, 0.25, 0.5, 1];
export const tickLabel = (t) => `${t * 100}%`;

/** The point nearest (x, y) within `reach` px, or null */
export function nearest(points, x, y, reach) {
	let best = null, distance = reach;
	for (const p of points) {
		const d = Math.hypot(p.x - x, p.y - y);
		if (d < distance) { distance = d; best = p; }
	}
	return best;
}

/**
 * Pointing at a canvas names the film under the pointer, and a click opens it. A finger can't point first,
 * so its first tap names the film and a second tap on the same one opens it.
 * pick(x, y) returns the film at canvas coordinates; onHot(film or null) redraws its highlight.
 */
export function pointAtFilms(canvas, pick, { label = filmTip, onHot = () => {} } = {}) {
	let hot = null, pointer = 'mouse', named = null;
	const at = (e) => { const r = canvas.getBoundingClientRect(); return pick(e.clientX - r.left, e.clientY - r.top); };
	const set = (f) => { if (f !== hot) { hot = f; onHot(f); } };
	canvas.addEventListener('pointermove', (e) => { const f = at(e); set(f); if (f) showTip(label(f), e.clientX, e.clientY); else hideTip(); });
	canvas.addEventListener('pointerleave', () => { set(null); hideTip(); });
	canvas.addEventListener('pointerdown', (e) => { pointer = e.pointerType; });
	canvas.addEventListener('click', (e) => {
		const f = at(e);
		if (!f) return;
		// a chart inside a link (an index page's ruler) opens the film, not the link
		e.preventDefault();
		if (pointer !== 'mouse' && named !== f) { named = f; set(f); return showTip(`${label(f)}<br>Tap again to open it.`, e.clientX, e.clientY); }
		location.href = filmPath(f.slug);
	});
}

/** Each film card's strip, drawn as it nears the screen */
export function drawCards(index) {
	const nearing = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target: c }) => {
		if (!isIntersecting) return;
		nearing.unobserve(c);
		const f = index.byId[c.closest('a').dataset.id];
		watchSize(c, () => drawStrip(c, f, c.clientWidth, 12, index.maxMinutes));
	}), { rootMargin: '400px' });
	document.querySelectorAll('.fcards canvas').forEach((c) => nearing.observe(c));
}
