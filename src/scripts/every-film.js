// The 351 nominees as dots that move between views (DECISIONS.md, 2026-12-02): the numbers page's "Every film" and a
// film page's "Among the nominees". The chart draws its dots once per width; a view change only moves them, so each dot
// stays the same film on screen. A view change comes in three beats (web-motion #27, #29): the old labels fade out,
// the dots travel on an arc in a left-to-right wave, the new labels settle once the dots have landed.
import { css } from './strip.js';
import { escapeHtml as esc, pct } from '../lib/format.mjs';
import { DECADES, decadeOf } from '../lib/format.mjs';

export const VIEWS = {
	year: { q: 'Has the Oscar film got less English?', label: "Each nominee's share of talk not in English, by release year." },
	decade: { q: 'Which decades had more other languages?', label: 'The nominees stacked by decade, most English at the bottom, with how many have some other language.' },
	genre: { q: 'Which genres speak other languages?', label: 'The nominees stacked by their first IMDb genre, with how many have some other language.' },
	won: { q: 'Do winners speak more English?', label: 'The winners and the other nominees stacked, with how many have some other language.' },
};
/** The dots' wave: each leaves up to this long after the leftmost, in order of where it is now */
const WAVE_MS = 450;
const someOther = (s) => s >= 0.01;
const tick = (x, y, text, anchor) => `<text class="tick" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;

/**
 * films: [{ id, t, y, s, g, w }] (title, year, share not in English, first genre, won).
 * size: { wide, phone } heights of the year view. me: a film's id to mark, with its year's rivals ringed.
 * attrs(f): extra attributes for a film's dot, such as a hover card's.
 * Returns draw(W), an SVG string; place(chart), to call once it's in the page; show(view); points(), each film's place.
 */
export function everyFilm(films, { size, me = null, attrs = () => '' }) {
	const INK = css('--ink'), PAPER = css('--paper'), SOME = css('--pale');
	const colour = (s) => s >= 0.5 ? INK : someOther(s) ? SOME : PAPER;
	const self = films.find((f) => f.id === me);
	const topGenres = Object.entries(films.reduce((m, f) => ({ ...m, [f.g]: (m[f.g] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([g]) => g);
	const GROUPS = {
		decade: { key: (f) => decadeOf(f.y), keys: DECADES },
		genre: { key: (f) => topGenres.includes(f.g) ? f.g : 'Other', keys: [...topGenres, 'Other'] },
		won: { key: (f) => f.w ? 'Won' : 'Nominated', keys: ['Won', 'Nominated'] },
	};
	// a steady spread inside each year, so films of one year don't stack on one line
	const jitter = (id) => ([...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % 100) / 100 - 0.5;
	let view = 'year', svg = null, layoutOf = null, now = [];

	function draw(W) {
		const phone = W < 600, H = phone ? size.phone : size.wide, L = phone ? 52 : 64, R = 14, T = 34, B = 34, step = phone ? 11 : 13, r = phone ? 4.3 : 5.2;
		const yOf = (s) => H - B - Math.sqrt(s) * (H - B - T), xOf = (y) => L + (y - 1970) / 56 * (W - L - R);
		const count = (g) => `${g.filter(([f]) => someOther(f.s)).length} of ${g.length}`;
		layoutOf = (k) => {
			const pos = [];
			if (k === 'year') {
				films.forEach((f, j) => { pos[j] = [xOf(f.y + 0.5 + jitter(f.id) * 0.7), yOf(f.s)]; });
				const guides = [0, 0.25, 1].map((s) => `<line x1="${L}" x2="${W - R}" y1="${yOf(s)}" y2="${yOf(s)}" stroke="${INK}" stroke-opacity="${s ? 0.15 : 1}" stroke-width="${s ? 1 : 2}"/>`).join('');
				const labels = (phone ? [1970, 1990, 2010] : [1970, 1980, 1990, 2000, 2010, 2020]).map((y) => tick(xOf(y), H - 8, y, 'middle')).join('')
					+ [[0, '0%'], [0.25, '25%'], [1, '100%']].map(([s, t]) => tick(L - 8, yOf(s) + 4, t, 'end')).join('') + `<text class="axis-title" x="${L}" y="16">${W < 400 ? 'Not in English (stretched) ↑' : 'Not in English, stretched near 0% ↑'}</text>`;
				return { pos, guides, labels, h: H };
			}
			const { key, keys } = GROUPS[k];
			const groups = keys.map((name) => films.map((f, j) => [f, j]).filter(([f]) => key(f) === name).sort((a, b) => a[0].s - b[0].s));
			if (phone) {
				// on a phone the groups stack as bands, a name and count over the group's dots wrapping across the width; the
				// chart takes the bands' height; decades newest on top, like every list on the site
				const per = Math.floor((W - 24) / step), order = keys.map((_, i) => i);
				if (k === 'decade') order.reverse();
				let y = 20, labels = '';
				order.forEach((i) => {
					const name = keys[i];
					labels += `<text class="lab" x="12" y="${y}">${esc(name)}</text>${tick(W - 12, y, count(groups[i]), 'end')}`;
					y += 14;
					groups[i].forEach(([, j], n) => { pos[j] = [16 + (n % per) * step, y + Math.floor(n / per) * step]; });
					y += Math.ceil(groups[i].length / per) * step + 18;
				});
				return { pos, guides: '', labels, h: y - 8 };
			}
			// side by side, one width for every group, narrow enough that the biggest fills the height, so stacks compare like bars
			const cw = (W - 2 * R) / keys.length, rows = Math.floor((H - B - T - 24) / step), biggest = Math.max(...groups.map((g) => g.length));
			const per = Math.min(Math.max(1, Math.floor((cw - 24) / step)), Math.ceil(biggest / rows));
			let labels = '';
			keys.forEach((name, i) => {
				const centre = R + i * cw + cw / 2, x0 = centre - (per - 1) * step / 2;
				groups[i].forEach(([, j], n) => { pos[j] = [x0 + (n % per) * step, H - B - Math.floor(n / per) * step]; });
				labels += `<text class="lab" x="${centre}" y="${H - 8}" text-anchor="middle">${esc(name)}</text>` + tick(centre, H - B - Math.ceil(groups[i].length / per) * step - 6, count(groups[i]), 'middle');
			});
			return { pos, guides: `<line x1="${R}" x2="${W - R}" y1="${H - B + 6}" y2="${H - B + 6}" stroke="${INK}" stroke-width="2"/>`, labels, h: H };
		};
		// this film is drawn last, so it sits on top, with its name and share beside it
		const dot = (f, j) => {
			const mine = f === self, rival = self && !mine && f.y === self.y;
			const circle = `<circle r="${mine ? r + 3 : r}" fill="${mine ? css('--e3') : colour(f.s)}" stroke="${INK}" stroke-width="${mine || rival ? 2.5 : 1.2}"${attrs(f)}/>`;
			return `<g class="dot" data-i="${j}"><g>${circle}${mine ? `<text class="lab me" x="${r + 8}" y="5" paint-order="stroke">${esc(f.t)}, ${pct(f.s)}</text>` : ''}</g></g>`;
		};
		const order = films.map((f, j) => [f, j]).sort(([a], [b]) => (a === self) - (b === self));
		return `<svg class="every-film still" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g class="old"></g><g class="guides"></g>${order.map(([f, j]) => dot(f, j)).join('')}<g class="labels"></g><g class="old"></g></svg>`;
	}

	function show(k, still = false) {
		view = k;
		if (!svg) return;
		const W = +svg.getAttribute('width'), dots = [];
		for (const g of svg.querySelectorAll('g.dot')) dots[+g.dataset.i] = g;
		const [oldGuides, oldLabels] = svg.querySelectorAll('g.old'), guides = svg.querySelector('g.guides'), labels = svg.querySelector('g.labels');
		const before = dots.map((g) => new DOMMatrix(getComputedStyle(g).transform).e);
		if (!still) {
			oldGuides.innerHTML = guides.innerHTML; oldLabels.innerHTML = labels.innerHTML;
			for (const g of [oldGuides, oldLabels]) { g.classList.add('hold'); g.getBoundingClientRect(); g.classList.remove('hold'); }
		}
		const next = layoutOf(k);
		// the chart takes the new view's height as the move starts, while the change is still the visitor's own
		svg.setAttribute('height', next.h); svg.setAttribute('viewBox', `0 0 ${W} ${next.h}`);
		guides.innerHTML = next.guides; labels.innerHTML = next.labels;
		if (!still) for (const g of [guides, labels]) { g.classList.add('hidden'); g.getBoundingClientRect(); g.classList.remove('hidden'); }
		dots.forEach((g, j) => {
			const [x, y] = next.pos[j], delay = `${Math.round(before[j] / W * WAVE_MS)}ms`, inner = g.firstElementChild;
			g.style.transitionDelay = inner.style.transitionDelay = delay;
			g.style.transform = `translateX(${x}px)`; inner.style.transform = `translateY(${y}px)`;
			// this film's name goes on whichever side has room
			const name = inner.querySelector('.me');
			if (name) { const left = x > W * 0.6; name.setAttribute('x', left ? -(+inner.firstElementChild.getAttribute('r') + 8) : +inner.firstElementChild.getAttribute('r') + 8); name.setAttribute('text-anchor', left ? 'end' : 'start'); }
		});
		now = next.pos.map(([x, y], j) => ({ f: films[j], x, y }));
		// reduced motion on a touch screen: the dots land at once, under a short fade, so the change doesn't read as a glitch
		if (!still && matchMedia('(prefers-reduced-motion: reduce) and (pointer: coarse)').matches) svg.animate([{ opacity: 0.001 }, { opacity: 1 }], 200);
	}

	// the view at each width the chart is drawn appears in place; only a button press moves the dots
	function place(chart) {
		svg = chart.querySelector('svg.every-film');
		show(view, true);
		svg.getBoundingClientRect();
		svg.classList.remove('still');
		if (chart.dataset.moves === undefined) chart.addEventListener('transitionend', (e) => { if (e.target.matches('g.old')) e.target.innerHTML = ''; });
		chart.dataset.moves = '';
	}

	return { draw, place, show, points: () => now };
}

/** Buttons (each a [data-view]) that switch a chart's view, pressed state and all; onView(view) says what it shows */
export function viewButtons(root, chart, onView) {
	const buttons = root.querySelectorAll('[data-view]');
	const press = (k) => { buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === k))); chart.show(k); onView(k, VIEWS[k]); };
	buttons.forEach((b) => b.addEventListener('click', () => press(b.dataset.view)));
}
