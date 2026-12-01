// The genre and director pages: each film row's strip on one scale for all 351, and each genre tile's tiny wall,
// one row per film
import { loadFilmIndex } from './film-index.js';
import { css, drawStrip, fit, minuteColor, watchSize } from './strip.js';
import { eraOf } from '../lib/format.mjs';

const index = await loadFilmIndex();
// Each strip is drawn as it nears the screen: drawing Drama's 322 at once held a phone's main thread for 383 ms
const nearing = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target: c }) => {
	if (!isIntersecting) return;
	nearing.unobserve(c);
	watchSize(c, () => drawStrip(c, index.byId[c.dataset.strip], c.clientWidth, 20, index.maxMinutes));
}), { rootMargin: '400px' });
document.querySelectorAll('canvas[data-strip]').forEach((c) => nearing.observe(c));
// every tile's wall is 110 px tall (reserved in CSS, so nothing jumps): a big genre packs its rows thinner, a small one
// leaves paper under its rows
const WALL_HEIGHT = 110, MAX_ROW = 4;
document.querySelectorAll('canvas[data-wall]').forEach((c) => {
	const group = c.dataset.wall.split(' ').map((id) => index.byId[id]);
	watchSize(c, () => {
		const w = c.clientWidth, row = Math.min(MAX_ROW, WALL_HEIGHT / group.length), ctx = fit(c, w, WALL_HEIGHT), mw = w / index.maxMinutes;
		ctx.fillStyle = css('--paper'); ctx.fillRect(0, 0, w, WALL_HEIGHT);
		group.forEach((f, r) => {
			// whole-pixel rows: a big genre's sub-pixel rows would blend into pastel
			const top = Math.round(r * row), height = Math.max(1, Math.round((r + 1) * row) - top);
			ctx.fillStyle = '#d4d4d4'; ctx.fillRect(0, top, w, height);
			ctx.fillStyle = css('--' + eraOf(f.year)[2]); ctx.fillRect(0, top, f.minutes.length * mw, height);
			[...f.minutes].forEach((ch, m) => { if (ch === '.') return; ctx.fillStyle = minuteColor(ch); ctx.fillRect(m * mw, top, mw + 0.35, height); });
		});
	});
});
