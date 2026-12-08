// The genre, director and year pages: the group's wall (one row per film), the cards and their sort; and the index
// pages' rulers (each group's films as dots on one share line)
import { loadFilmIndex } from './film-index.js';
import { css, edgeWhite, fit, minuteColor, spotlight, watchSize } from './strip.js';
import { drawCards, nearest, pointAtFilms, SHARE_TICKS, shareScale, tickLabel } from './charts.js';
import { eraOf } from '../lib/format.mjs';

const index = await loadFilmIndex();
// a language's page lights only that language, on the wall and the cards. A language that never fills a whole minute
// has no minute character; it gets one no minute has, so nothing lights instead of everything
const NO_MINUTE = '-';
const pageLanguage = document.querySelector('.gwall')?.dataset.lang;
if (pageLanguage) spotlight.char = Object.keys(index.chars).find((ch) => index.chars[ch] === pageLanguage) ?? NO_MINUTE;
drawCards(index);

// ---------- a group's wall ----------
const wall = document.querySelector('.gwall');
if (wall) {
	const canvas = wall.querySelector('canvas');
	let order = [...wall.querySelectorAll('i')].map((row) => index.byId[row.dataset.id]), hot = null, queued = false;
	const rowHeight = () => wall.clientHeight / order.length;
	// a minute's colour, or for every row but the one pointed at, a grey that keeps its shape
	const dimColor = (ch) => ch === 'e' ? '#ffffff' : '#b4b4b4';
	const draw = () => {
		queued = false;
		const w = wall.clientWidth, h = wall.clientHeight, ctx = fit(canvas, w, h), rh = h / order.length, mw = w / index.maxMinutes;
		ctx.fillStyle = '#d4d4d4'; ctx.fillRect(0, 0, w, h);
		order.forEach((f, r) => {
			const dim = hot && f !== hot, top = Math.round(r * rh), height = Math.max(1, Math.round((r + 1) * rh) - top - (rh >= 6 ? 1 : 0));
			ctx.fillStyle = dim ? '#ececec' : css('--' + eraOf(f.year)[2]); ctx.fillRect(0, top, f.minutes.length * mw, height);
			// one rect per stretch of the same language, not per minute: Drama's 322 rows were 40,000 calls and a
			// 100 ms block on a phone
			for (let m = 0, end; m < f.minutes.length; m = end) {
				const ch = f.minutes[m];
				for (end = m + 1; f.minutes[end] === ch;) end++;
				if (ch === '.') continue;
				ctx.fillStyle = dim ? dimColor(ch) : minuteColor(ch);
				ctx.fillRect(m * mw, top, (end - m) * mw + 0.35, height);
			}
			// the grey dimmed rows step back on purpose; only the rows in colour get the edge
			const ms = f.minutes;
			if (!dim) edgeWhite(ctx, ms.length, (i) => i < ms.length && ms[i] !== '.' && minuteColor(ms[i]) === css('--paper'), (i) => i >= ms.length || ms[i] === '.', mw, top, height);
		});
	};
	watchSize(wall, draw);
	pointAtFilms(canvas, (x, y) => order[Math.floor(y / rowHeight())] ?? null, { onHot: (f) => { hot = f; if (!queued) { queued = true; requestAnimationFrame(draw); } } });

	const CAPPED_CARDS = 24; // matches .fcards.capped in global.css
	// the sort: the cards and the wall's rows in the same order
	const sortby = document.querySelector('.sortby'), cards = document.querySelector('.fcards');
	sortby.classList.add('ready');
	sortby.addEventListener('click', (e) => {
		const button = e.target.closest('[data-sort]');
		if (!button) return;
		sortby.querySelectorAll('[data-sort]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
		const byShare = button.dataset.sort === 'share';
		const items = [...cards.children].sort((p, q) => byShare ? q.dataset.share - p.dataset.share || p.dataset.order - q.dataset.order : p.dataset.order - q.dataset.order);
		cards.append(...items);
		order = items.map((li) => index.byId[li.querySelector('a').dataset.id]);
		draw();
	});
	// on a phone a big group shows its first cards, the rest a press away, so its related links aren't a 40,000 px scroll
	const more = document.querySelector('.more-cards');
	if (more && matchMedia('(max-width: 760px)').matches) {
		cards.classList.add('capped'); more.hidden = false;
		more.addEventListener('click', () => {
			cards.classList.remove('capped'); more.remove();
			cards.children[CAPPED_CARDS]?.querySelector('a').focus();
		});
	}
}

// ---------- the index pages' rulers ----------
const PAD = 8, DOT = 3.5;
const xOf = (share, w) => PAD + shareScale(share) * (w - 2 * PAD);
const rulers = document.querySelectorAll('.rrows canvas');
rulers.forEach((canvas) => {
	const films = canvas.dataset.ids.split(' ').map((id) => index.byId[id]).sort((a, b) => a.share - b.share);
	const share = +canvas.closest('a').querySelector('.pc').dataset.share;
	let points = [], hot = null;
	const draw = () => {
		const w = canvas.clientWidth, h = canvas.clientHeight, ctx = fit(canvas, w, h), mid = h / 2, maxLane = Math.floor((mid - DOT) / (DOT * 2)) * 2;
		// films too close to sit side by side stack up and down from the line; past the canvas's height they overlap
		points = [];
		for (const f of films) {
			const x = xOf(f.share, w);
			let lane = 0;
			while (lane < maxLane && points.some((p) => p.lane === lane && Math.abs(p.x - x) < DOT * 2)) lane++;
			points.push({ f, x, lane, y: mid + (lane % 2 ? -1 : 1) * Math.ceil(lane / 2) * DOT * 2 });
		}
		ctx.fillStyle = '#d4d4d4'; ctx.fillRect(PAD, mid, w - 2 * PAD, 1);
		ctx.fillStyle = css('--ink'); ctx.fillRect(xOf(share, w) - 1.5, 2, 3, h - 4);
		for (const p of points) {
			ctx.beginPath(); ctx.arc(p.x, p.y, p.f === hot ? DOT + 1.5 : DOT, 0, Math.PI * 2);
			ctx.fillStyle = p.f === hot ? css('--ink') : css('--' + eraOf(p.f.year)[2]); ctx.fill();
			ctx.lineWidth = 1; ctx.strokeStyle = css('--ink'); ctx.stroke();
		}
	};
	watchSize(canvas, draw);
	// the row is a link to the group; a dot names its film, and clicking the dot opens it
	pointAtFilms(canvas, (x, y) => nearest(points, x, y, 10)?.f ?? null, { onHot: (f) => { hot = f; draw(); } });
});
const ticks = document.querySelector('.raxis .ticks');
if (ticks) watchSize(ticks, () => {
	const w = ticks.clientWidth;
	// a phone's ruler is about 150 px: 0%, 1% and 5% sit too close to print side by side
	ticks.replaceChildren(...SHARE_TICKS.filter((t) => w >= 300 || (w >= 160 ? [0, 0.25, 1] : [0, 1]).includes(t)).map((t) => {
		const span = document.createElement('span');
		span.textContent = tickLabel(t);
		span.style.left = xOf(t, w) + 'px';
		return span;
	}));
});
