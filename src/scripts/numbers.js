// The numbers page's charts: SVG drawn at the chart's own width, redrawn when it changes. Every mark has a hover card
// and opens its film.
import { css, drawStrip, watchSize } from './strip.js';
import { loadFilmIndex } from './film-index.js';
import { setWidths } from './widths.js';
import { DECADES, decadeOf, placeStills, shortName } from '../lib/numbers.mjs';
import { escapeHtml as esc, filmPath, pct, stillUrl } from '../lib/format.mjs';
import { langName } from '../lib/languages.mjs';
import { awardsHtml } from '../lib/awards.mjs';

const D = JSON.parse(document.getElementById('numbers-data').textContent);
const INK = css('--ink'), PAPER = css('--paper'), ERA = [css('--e1'), css('--e2'), css('--e3')];
const mins = (m) => m < 1 ? `${Math.round(m * 60)} s` : `${Math.round(m)} min`;
// each decade in its era's colour: light for the era's first decade, full for its second
const lighten = (hex) => `#${[1, 3, 5].map((i) => Math.round((parseInt(hex.slice(i, i + 2), 16) + 255) / 2).toString(16).padStart(2, '0')).join('')}`;
const DECADE_COLOURS = ERA.flatMap((c) => [lighten(c), c]);
const eraOf = (y) => y < 1990 ? 0 : y < 2010 ? 1 : 2;
// most shares sit near 0, so share axes are square-root
const sq = Math.sqrt;
const SHARE_TICKS = [0, 0.01, 0.05, 0.1, 0.25, 0.5, 1];
const label = (s) => `${Math.round(s * 1000) / 10}%`;
/** a mark's hover text (title, then lines); a film's mark also names the film, whose card shows instead */
const mark = (title, lines, slug) => ` data-tip="${esc(`<b>${esc(title)}</b>${lines.map(esc).join('<br>')}`)}"${slug ? ` data-slug="${slug}" data-line="${esc(lines.join('. '))}"` : ''}`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
const grid = (x1, x2, y1, y2) => `<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" stroke="${INK}" stroke-opacity="0.15"/>`;
const tick = (x, y, text, anchor = 'start') => `<text class="tick" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;

// "Every film": the 351 dots, which the buttons above the chart move between views (DECISIONS.md, 2026-12-02). The
// chart draws the dots once per width; a view change only moves them, so each dot stays the same film on screen.
const someOther = (f) => f.s >= 0.01;
const dotColour = (s) => s >= 0.5 ? INK : someOther({ s }) ? ERA[1] : PAPER;
const topGenres = Object.entries(D.dots.reduce((m, f) => ({ ...m, [f.g]: (m[f.g] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([g]) => g);
const VIEWS = {
	year: { q: 'Has the Oscar film got less English?', label: "Each nominee's share of talk not in English, by release year." },
	decade: { q: 'Which decades had more other languages?', label: 'The nominees stacked by decade, most English at the bottom, with how many have some other language.', key: (f) => decadeOf(f.y), keys: DECADES },
	genre: { q: 'Which genres speak other languages?', label: 'The nominees stacked by their first IMDb genre, with how many have some other language.', key: (f) => topGenres.includes(f.g) ? f.g : 'Other', keys: [...topGenres, 'Other'] },
	won: { q: 'Do winners speak more English?', label: 'The winners and the other nominees stacked, with how many have some other language.', key: (f) => f.w ? 'Won' : 'Nominated', keys: ['Won', 'Nominated'] },
};
let view = 'year', layoutOf = null;
function drawEveryFilm(W) {
	const phone = W < 600, H = phone ? 440 : 430, L = phone ? 52 : 64, R = 14, T = 34, B = 34, step = phone ? 11 : 13, r = phone ? 4.3 : 5.2;
	const yOf = (s) => H - B - sq(s) * (H - B - T), xOf = (y) => L + (y - 1970) / 56 * (W - L - R);
	// a steady spread inside each year, so films of one year don't stack on one line
	const jitter = (id) => ([...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % 100) / 100 - 0.5;
	const groups = (v) => v.keys.map((k) => D.dots.map((f, j) => [f, j]).filter(([f]) => v.key(f) === k).sort((a, b) => a[0].s - b[0].s));
	const count = (g) => `${g.filter(([f]) => someOther(f)).length} of ${g.length}`;
	layoutOf = (k) => {
		const v = VIEWS[k], pos = [];
		if (k === 'year') {
			D.dots.forEach((f, j) => { pos[j] = [xOf(f.y + 0.5 + jitter(f.id) * 0.7), yOf(f.s)]; });
			const guides = [0, 0.25, 1].map((s) => `<line x1="${L}" x2="${W - R}" y1="${yOf(s)}" y2="${yOf(s)}" stroke="${INK}" stroke-opacity="${s ? 0.15 : 1}" stroke-width="${s ? 1 : 2}"/>`).join('');
			const labels = (phone ? [1970, 1990, 2010] : [1970, 1980, 1990, 2000, 2010, 2020]).map((y) => tick(xOf(y), H - 8, y, 'middle')).join('')
				+ [0, 0.25, 1].map((s) => tick(L - 8, yOf(s) + 4, label(s), 'end')).join('') + `<text class="axis-title" x="${L}" y="16">Not in English ↑</text>`;
			return { pos, guides, labels };
		}
		const gs = groups(v);
		if (phone) {
			// on a phone the groups stack as bands: a name and count, then the group's dots wrapping across the width
			const per = Math.floor((W - 24) / step);
			let y = 20, labels = '';
			v.keys.forEach((name, i) => {
				labels += `<text class="lab" x="12" y="${y}">${esc(name)}</text>${tick(W - 12, y, count(gs[i]), 'end')}`;
				y += 14;
				gs[i].forEach(([, j], n) => { pos[j] = [16 + (n % per) * step, y + Math.floor(n / per) * step]; });
				y += Math.ceil(gs[i].length / per) * step + 18;
			});
			return { pos, guides: '', labels };
		}
		// side by side, one width for every group, narrow enough that the biggest fills the height, so stacks compare like bars
		const cw = (W - 2 * R) / v.keys.length, rows = Math.floor((H - B - T - 24) / step), biggest = Math.max(...gs.map((g) => g.length));
		const per = Math.min(Math.max(1, Math.floor((cw - 24) / step)), Math.ceil(biggest / rows));
		let labels = '';
		v.keys.forEach((name, i) => {
			const centre = R + i * cw + cw / 2, x0 = centre - (per - 1) * step / 2;
			gs[i].forEach(([, j], n) => { pos[j] = [x0 + (n % per) * step, H - B - Math.floor(n / per) * step]; });
			labels += `<text class="lab" x="${centre}" y="${H - 8}" text-anchor="middle">${esc(name)}</text>` + tick(centre, H - B - Math.ceil(gs[i].length / per) * step - 6, count(gs[i]), 'middle');
		});
		return { pos, guides: `<line x1="${R}" x2="${W - R}" y1="${H - B + 6}" y2="${H - B + 6}" stroke="${INK}" stroke-width="2"/>`, labels };
	};
	const dots = D.dots.map((f) => `<g class="dot"><circle r="${r}" fill="${dotColour(f.s)}" stroke="${INK}" stroke-width="1.2"${mark(`${f.t} (${f.y})`, [`${pct(f.s)} not in English`], f.slug)}/></g>`).join('');
	return `<svg class="still" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><g class="old"></g><g class="guides"></g>${dots}<g class="labels"></g><g class="old"></g></svg>`;
}
// A view change in three beats (web-motion #27, #29): the old labels fade out, the dots travel, the new labels settle
// once they've landed. Each dot leaves in order of where it is now, a wave across the chart the eye can follow.
const WAVE_MS = 450;
function moveDots(k, still = false) {
	const svgEl = document.querySelector('#c-year svg');
	view = k;
	const v = VIEWS[k];
	document.getElementById('c-year-say').textContent = v.q;
	document.getElementById('c-year').setAttribute('aria-label', v.label);
	document.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === k)));
	if (!svgEl) return;
	const W = +svgEl.getAttribute('width'), dots = svgEl.querySelectorAll('g.dot');
	const [oldGuides, oldLabels] = svgEl.querySelectorAll('g.old'), guides = svgEl.querySelector('g.guides'), labels = svgEl.querySelector('g.labels');
	const before = [...dots].map((g) => new DOMMatrix(getComputedStyle(g).transform).e);
	if (!still) {
		oldGuides.innerHTML = guides.innerHTML; oldLabels.innerHTML = labels.innerHTML;
		for (const g of [oldGuides, oldLabels]) { g.classList.add('hold'); g.getBoundingClientRect(); g.classList.remove('hold'); }
	}
	const next = layoutOf(k);
	guides.innerHTML = next.guides; labels.innerHTML = next.labels;
	if (!still) for (const g of [guides, labels]) { g.classList.add('hidden'); g.getBoundingClientRect(); g.classList.remove('hidden'); }
	dots.forEach((g, j) => {
		const [x, y] = next.pos[j], delay = `${Math.round(before[j] / W * WAVE_MS)}ms`;
		g.style.transitionDelay = g.firstChild.style.transitionDelay = delay;
		g.style.transform = `translateX(${x}px)`; g.firstChild.style.transform = `translateY(${y}px)`;
	});
	// reduced motion on a touch screen: the dots land at once, under a short fade, so the change doesn't read as a glitch
	if (!still && matchMedia('(prefers-reduced-motion: reduce) and (pointer: coarse)').matches) svgEl.animate([{ opacity: 0.001 }, { opacity: 1 }], 200);
}
// the first view, at each width the chart is drawn, appears in place; only a button press moves the dots
function placeDots() {
	const svgEl = document.querySelector('#c-year svg');
	moveDots(view, true);
	svgEl.getBoundingClientRect();
	svgEl.classList.remove('still');
}
for (const button of document.querySelectorAll('[data-view]')) button.addEventListener('click', () => moveDots(button.dataset.view));
document.getElementById('c-year').addEventListener('transitionend', (e) => { if (e.target.matches('g.old')) e.target.innerHTML = ''; });

const charts = {
	'c-year': drawEveryFilm,
	'c-cer'(W) {
		// each mostly-foreign nominee's still over its ceremony, with a line down to it (placeStills); the stills shrink
		// until the crowded 2020s stack at most MAX_ROWS high; at 84 px wide or less, the 200 px still covers a 2x screen
		const cs = D.ceremonies, first = cs[0].c, col = W / cs.length, x = (c) => (c - first) * col + col / 2;
		const { rules, recruiting } = D.academy, rx = x(recruiting) - col / 2;
		const MAX_ROWS = 4, MIN_WIDTH = W < 500 ? 30 : 44;
		const layout = (tw) => placeStills(cs, x, W, tw, recruiting, rx);
		let fit = layout(Math.round(Math.max(48, Math.min(84, col * 2.6))));
		while (fit.rows > MAX_ROWS && fit.tw > MIN_WIDTH) fit = layout(Math.max(MIN_WIDTH, fit.tw - 4));
		const { tw, placed } = fit, th = Math.round(tw * 9 / 16);
		const top = 26, base = top + fit.rows * (th + 6);
		let b = `<line x1="0" x2="${W}" y1="${base}" y2="${base}" stroke="${INK}" stroke-width="2"/>`;
		// the first and last ceremonies and the decades between, each kept only if it doesn't crowd the one before
		const years = [];
		for (const c of [first, ...cs.map((x) => x.c).filter((c) => c % (W < 500 ? 20 : 10) === 0), cs.at(-1).c]) if (!years.length || x(c) - x(years.at(-1)) > 60) years.push(c);
		b += years.map((c) => tick(x(c), base + 18, c, c === first ? 'start' : c === cs.at(-1).c ? 'end' : 'middle')).join('');
		// a label too wide for its box goes under the band, a line lower when it would touch the one before
		let underEnd = -Infinity, underRow = 0, underRows = 0;
		b += rules.map(([a, z, l]) => {
			const left = x(a) - col / 2 + 1, w = (z - a + 1) * col - 2, labelWidth = l.length * 8;
			let text = `<text class="lab" x="${left + 6}" y="${base + 44}" pointer-events="none">${l}</text>`;
			if (w <= labelWidth + 12) {
				const centre = left + w / 2;
				underRow = centre - labelWidth / 2 < underEnd + 6 ? underRow + 1 : 0;
				underEnd = centre + labelWidth / 2; underRows = Math.max(underRows, underRow + 1);
				text = `<text class="lab" x="${centre}" y="${base + 66 + underRow * 16}" text-anchor="middle" pointer-events="none">${l}</text>`;
			}
			return `<rect x="${left}" y="${base + 28}" width="${w}" height="22" fill="${PAPER}" stroke="${INK}" stroke-width="2"${mark(`Ceremonies ${a}–${z}`, [`Best Picture nominated ${l === '5 to 10' ? '5 to 10 films' : l.startsWith('5') ? '5 films' : '10 films'} a year`])}/>${text}`;
		}).join('');
		b += `<line x1="${rx}" x2="${rx}" y1="${top - 14}" y2="${base}" stroke="${INK}" stroke-width="2" stroke-dasharray="5 4"/><text class="lab" x="${rx - 6}" y="${top - 4}" text-anchor="end">${W < 500 ? '2016: recruiting abroad' : '2016: the Academy starts recruiting abroad'}</text>`;
		for (const { f, c, left, row } of placed) {
			const y = base - (row + 1) * (th + 6) + 2;
			b += `<line x1="${left + tw / 2}" x2="${x(c)}" y1="${y + th}" y2="${base}" stroke="${INK}" stroke-width="1"/>`;
			const lines = [`${c} ceremony: ${pct(f.s)} not in English${f.won ? ', won' : ''}`];
			b += f.backdrop ? `<image href="${stillUrl(f, 200)}" x="${left}" y="${y}" width="${tw}" height="${th}" preserveAspectRatio="xMidYMid slice"${mark(f.t, lines, f.slug)}/>` : `<rect x="${left}" y="${y}" width="${tw}" height="${th}" fill="${INK}"${mark(f.t, lines, f.slug)}/>`;
			b += `<rect x="${left}" y="${y}" width="${tw}" height="${th}" fill="none" stroke="${INK}" stroke-width="2" pointer-events="none"/>`;
		}
		return svg(W, base + 56 + underRows * 16, b);
	},
	'c-intl'(W) {
		const cs = D.ceremonies, col = W / cs.length, x = (c) => (c - cs[0].c) * col + col / 2, h = 120, y = (v) => h - 20 - v / 0.25 * (h - 50), pts = D.academy.international;
		const first = pts[0][0], narrow = x(first) < 260;
		let s = `<text class="lab" x="${narrow ? 0 : x(first) - 12}" y="${narrow ? 14 : y(0.1)}" text-anchor="${narrow ? 'start' : 'end'}">${narrow ? 'Academy members from abroad' : 'International members of the Academy'}</text>`;
		s += narrow ? tick(0, 30, 'not published before 2016') : tick(x(first) - 12, y(0.1) + 18, 'not published before 2016', 'end');
		s += grid(x(first), W, y(0), y(0)) + `<polyline fill="none" stroke="${INK}" stroke-width="2" points="${pts.map(([c, v]) => `${x(c)},${y(v)}`).join(' ')}"/>`;
		s += pts.map(([c, v], i) => `<circle cx="${x(c)}" cy="${y(v)}" r="5" fill="${INK}" stroke="${PAPER}" stroke-width="2"${mark(String(c), [`${Math.round(v * 100)}% of members`])}/>`
			+ ((narrow ? i === 0 || i === pts.length - 1 : i === 0 || i === 2 || i === pts.length - 1) ? tick(x(c), y(v) - 10, `${Math.round(v * 100)}%`, 'middle') : '')).join('');
		return svg(W, h, s);
	},
	'c-imdb'(W) {
		// IMDb's languages for all the films by how long you hear them, as one bar; on a phone, one bar per group
		const total = D.listed.length, groups = [['Never', (s) => s === 0, PAPER], ['Under a minute', (s) => s > 0 && s < 60, '#d4d4d4'], ['A minute or more', (s) => s >= 60, INK]]
			.map(([name, test, fill]) => ({ name, fill, n: D.listed.filter((l) => test(l.sec)).length }));
		const tip = (g) => mark(g.name, [`${g.n} of the ${total} languages IMDb lists`]);
		if (W < 600) return svg(W, groups.length * 58, groups.map((g, i) => `<text class="lab" x="0" y="${i * 58 + 15}">${g.name}: ${g.n}</text><rect x="1" y="${i * 58 + 22}" width="${Math.max(2, g.n / total * (W - 2))}" height="26" fill="${g.fill}" stroke="${INK}" stroke-width="2"${tip(g)}/>`).join(''));
		let at = 1, b = '';
		for (const g of groups) {
			const w = g.n / total * (W - 2);
			b += `<rect x="${at}" y="1" width="${w}" height="60" fill="${g.fill}" stroke="${INK}" stroke-width="2"${tip(g)}/><text class="lab${g.fill === INK ? ' on-ink' : ''}" x="${at + 12}" y="37" pointer-events="none">${g.name}: ${g.n}</text>`;
			at += w;
		}
		return svg(W, 62, b);
	},
	'c-page'(W) {
		const H = Math.round(Math.min(W, 380)), L = 44, B = 30, T = 24, R = 10;
		const x = (v) => L + sq(Math.min(v, 0.1)) / sq(0.1) * (W - L - R), y = (v) => H - B - sq(v) * (H - B - T);
		let b = [0, 0.01, 0.05, 0.1].map((t) => grid(x(t), x(t), T, H - B) + tick(x(t), H - B + 16, label(t), 'middle')).join('');
		b += SHARE_TICKS.map((t) => grid(L, W - R, y(t), y(t)) + tick(L - 6, y(t) + 4, label(t), 'end')).join('');
		b += `<polyline fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5" points="${Array.from({ length: 21 }, (_, i) => `${x(i / 200)},${y(i / 200)}`).join(' ')}"/>`;
		b += `<text class="lab" x="${W - R}" y="${H - 2}" text-anchor="end">In the script →</text><text class="axis-title" x="0" y="12">On screen ↑</text>`;
		b += [...D.scripts].sort((a, z) => a.committed - z.committed).map((f) => `<circle cx="${x(f.p)}" cy="${y(f.m)}" r="5" fill="${f.committed ? INK : PAPER}" stroke="${f.committed ? PAPER : INK}" stroke-width="1.5"${mark(`${f.t} (${f.y})`, [`Script ${pct(f.p)}, screen ${pct(f.m)}`], f.slug)}/>`).join('');
		return svg(W, H, b);
	},
	'c-pos'(W) {
		const H = Math.round(Math.min(W * 0.8, 300)), L = 36, B = 26, T = 24, n = D.position.length, max = 0.08, bw = (W - L) / n;
		const y = (v) => H - B - v / max * (H - B - T);
		let b = [0, 0.02, 0.04, 0.06, 0.08].map((t) => grid(L, W, y(t), y(t)) + tick(L - 6, y(t) + 4, label(t), 'end')).join('');
		b += D.position.map((v, i) => `<rect x="${L + i * bw + 1}" y="${y(v)}" width="${bw - 2}" height="${y(0) - y(v)}" fill="${INK}"${mark(`${i * 5}–${i * 5 + 5}% of the runtime`, [`${pct(v)} of the non-English talk`])}/>`).join('');
		b += `<line x1="${L}" x2="${W}" y1="${y(1 / n)}" y2="${y(1 / n)}" stroke="${PAPER}" stroke-width="5"/><line x1="${L}" x2="${W}" y1="${y(1 / n)}" y2="${y(1 / n)}" stroke="${INK}" stroke-width="3" stroke-dasharray="8 5"/>`;
		b += `<text class="axis-title" x="0" y="12">Share of the non-English talk ↑</text>`;
		b += [['Opening', 'start'], ['Middle', 'middle'], ['End', 'end']].map(([l, a], i) => tick(L + i * (W - L) / 2, H - 6, l, a)).join('');
		return svg(W, H, b);
	},
	'c-lang'(W) {
		// a narrow chart keeps a short label column, so the bars still have room to differ
		const top = D.languages.slice(0, 14), rest = D.languages.slice(14), L = W < 400 ? 104 : 150, rh = 24;
		const rows = [...top, { name: `${rest.length} more`, decades: DECADES.map((_, i) => rest.reduce((s, l) => s + l.decades[i], 0)), total: rest.reduce((s, l) => s + l.total, 0) }];
		const max = Math.max(...rows.map((l) => l.total)), x = (m) => m / max * (W - L - 70);
		let b = '';
		rows.forEach((l, r) => {
			const yy = r * (rh + 6);
			b += `<text class="lab" x="0" y="${yy + 17}">${esc(W < 400 && l.name.startsWith('Not English') ? 'By ear' : l.name)}</text>`;
			let at = L;
			l.decades.forEach((m, i) => {
				// under half a minute in a decade would draw as a sliver of outline, not a colour; the total still counts it
				if (m < 0.5) return;
				const w = Math.max(2, x(m));
				b += `<rect x="${at}" y="${yy}" width="${w}" height="${rh}" fill="${DECADE_COLOURS[i]}" stroke="${INK}" stroke-width="2"${mark(l.name, [DECADES[i], mins(m)])}/>`;
				at += w + 2;
			});
			b += tick(at + 6, yy + 17, mins(l.total));
		});
		return svg(W, rows.length * (rh + 6), b);
	},
	'c-conc'(W) {
		const films = D.minutes, total = films.reduce((s, f) => s + f.min, 0), tenth = Math.round(D.dots.length / 10);
		const topShare = films.slice(0, tenth).reduce((s, f) => s + f.min, 0) / total;
		document.getElementById('conc-say').textContent = `The top ${tenth} films hold ${Math.round(topShare * 100)}% of the ${Math.round(total / 60)} hours not in English.`;
		const H = 150, T = 34;
		let at = 0, b = '';
		films.forEach((f, i) => {
			const w = f.min / total * W;
			b += `<rect x="${at}" y="${T}" width="${Math.max(w - (w > 3 ? 2 : 0), 0.6)}" height="56" fill="${i < tenth ? INK : '#8a8a8a'}"${mark(`${f.t} (${f.y})`, [`${mins(f.min)} not in English`], f.slug)}/>`;
			if (i < 3) b += `<line x1="${at + 1}" x2="${at + 1}" y1="${T + 56}" y2="${T + 66 + i * 16}" stroke="${INK}" stroke-width="2"/><text class="lab" x="${at + 5}" y="${T + 70 + i * 16}" paint-order="stroke" stroke="${PAPER}" stroke-width="4">${esc(f.t)}</text>`;
			at += w;
		});
		const edge = topShare * W - 2;
		b += `<line x1="0" x2="${edge}" y1="18" y2="18" stroke="${INK}" stroke-width="3"/><line x1="${edge}" x2="${edge}" y1="12" y2="${T - 4}" stroke="${INK}" stroke-width="3"/><text class="lab" x="0" y="12">Top ${tenth} films</text>`;
		b += `<text class="lab" x="${W}" y="12" text-anchor="end">${films.length - tenth} more</text>`;
		return svg(W, H, b);
	},
	'c-genre'(W) {
		const L = 110, rh = 20, max = D.genres[0].share;
		return svg(W, D.genres.length * (rh + 6), D.genres.map((g, i) => {
			const yy = i * (rh + 6), w = g.share / max * (W - L - 60);
			return `<text class="lab" x="0" y="${yy + 15}">${esc(g.name)}</text><rect x="${L}" y="${yy}" width="${Math.max(w, 2)}" height="${rh}" fill="${INK}"${mark(g.name, [`${g.n} films`, `${pct(g.share)} not in English`, `${g.oneMinute} with a minute or more`])}/>${tick(L + w + 6, yy + 15, pct(g.share))}`;
		}).join(''));
	},
	'c-dir'(W) {
		const L = W < 500 ? 130 : 180, rh = 22, x = (s) => L + sq(s) * (W - L - 10), H = D.directors.length * rh + 44, keep = L < 180 ? 15 : 24;
		let b = SHARE_TICKS.filter((s) => W >= 500 || ![0.01, 0.05, ...(W < 300 ? [0.25, 0.5] : [])].includes(s)).map((s) => grid(x(s), x(s), 0, H - 42) + tick(x(s), H - 26, label(s), s === 1 ? 'end' : 'middle')).join('');
		b += `<text class="axis-title" x="${W - 10}" y="${H - 4}" text-anchor="end">${W < 300 ? 'Not in English →' : "Share of the film's talk not in English →"}</text>`;
		D.directors.forEach((d, i) => {
			const yy = i * rh + 11, name = shortName(d.name, keep);
			b += `<text x="0" y="${yy + 5}" class="lab">${esc(name)}</text>${grid(L, W - 10, yy, yy)}`;
			b += d.films.map((f) => `<circle cx="${x(f.s)}" cy="${yy}" r="6" fill="${ERA[eraOf(f.y)]}" stroke="${INK}" stroke-width="2"${mark(`${f.t} (${f.y})`, [d.name, `${pct(f.s)} not in English`], f.slug)}/>`).join('');
		});
		return svg(W, H, b);
	},
	'c-trust'(W) {
		const L = 80, rh = 26, x = (v) => L + v * (W - L - (W < 500 ? 110 : 140));
		let b = '';
		D.trust.forEach((a, i) => {
			const yy = i * (rh + 8), p = a.agree / a.clear;
			b += `<text class="lab" x="0" y="${yy + 18}">${a.decade.replace(/-\d\d(\d\d)$/, '–$1')}</text><rect x="${L}" y="${yy}" width="${x(1) - L}" height="${rh}" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`;
			b += `<rect x="${L}" y="${yy}" width="${x(p) - L}" height="${rh}" fill="${INK}"${mark(a.decade, [`${a.agree} of ${a.clear} clips agree, from ${a.films} films`, `Median talk left unsure: ${pct(a.uncertain)}`])}/>`;
			b += tick(x(1) + 8, yy + 18, `${a.agree} of ${a.clear} (${Math.round(p * 100)}%)`);
		});
		return svg(W, D.trust.length * (rh + 8), b);
	},
};

// Each chart's numbers as a table, built when its "As a table" opens, so keyboard and screen-reader readers get what
// the marks and hover cards show (WCAG 1.1.1) without 1,300 extra Tab stops or a heavier page
const film = (t, y, slug) => `<a href="${filmPath(slug)}">${esc(t)} (${y})</a>`;
const num = (v) => `<td class="n">${v}</td>`;
const tables = {
	'c-year': () => [['Film', 'Not in English'], [...D.dots].sort((a, b) => a.y - b.y || a.t.localeCompare(b.t)).map((d) => [film(d.t, d.y, d.slug), num(pct(d.s))])],
	'c-cer': () => [['Ceremony', 'Nominees', 'Mostly not in English'], D.ceremonies.filter((c) => c.foreign.length).map((c) => [c.c, num(c.n), c.foreign.map((f) => `${film(f.t, c.c - 1, f.slug)}, ${pct(f.s)}${f.won ? ', won' : ''}`).join('; ')])],
	'c-imdb': () => [['Film', 'Language IMDb lists', 'Heard'], [...D.listed].sort((a, b) => b.sec - a.sec).map((l) => [film(l.t, l.y, l.slug), esc(l.lang), num(l.sec ? mins(l.sec / 60) : 'never')])],
	'c-page': () => [['Film', 'In the script', 'On screen'], D.scripts.map((f) => [film(f.t, f.y, f.slug), num(pct(f.p)), num(pct(f.m))])],
	'c-pos': () => [['Part of the film', 'Share of its non-English talk'], D.position.map((v, i) => [`${i * 5}–${i * 5 + 5}%`, num(pct(v))])],
	'c-lang': () => [['Language', ...DECADES, 'Total'], D.languages.map((l) => [esc(l.name), ...l.decades.map((m) => num(m ? mins(m) : '–')), num(mins(l.total))])],
	'c-conc': () => [['Film', 'Minutes not in English'], D.minutes.map((f) => [film(f.t, f.y, f.slug), num(mins(f.min))])],
	'c-genre': () => [['Genre', 'Films', 'Not in English'], D.genres.map((g) => [`<a href="${g.path}">${esc(g.name)}</a>`, num(g.n), num(pct(g.share))])],
	'c-dir': () => [['Director', 'Not in English', 'Films'], D.directors.map((d) => [`<a href="${d.path}">${esc(d.name)}</a>`, num(pct(d.share)), d.films.map((f) => `${film(f.t, f.y, f.slug)}, ${pct(f.s)}`).join('; ')])],
};
for (const details of document.querySelectorAll('details.data')) {
	details.addEventListener('toggle', () => {
		if (!details.open || details.querySelector('table')) return;
		const [head, rows] = tables[details.dataset.for]();
		details.insertAdjacentHTML('beforeend', `<div class="tablewrap" tabindex="0" role="region" aria-label="${esc(details.closest('.box').querySelector('h2').textContent)}, as a table"><table class="dec"><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => c.startsWith('<td') ? c : `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
	});
}

// each chart draws in a task of its own, one after another right after load: all twelve in one task blocked a phone's
// main thread for over 100 ms, and drawing each only as it neared the screen left the page short, so Safari's Back
// returned to the wrong chart
// The charts get their height only once drawn, so a browser restoring the scroll on Back (Safari does it before they
// are) lands thousands of px off. The page remembers which section was on screen and returns to it once they're drawn.
const SCROLL_KEY = 'numbers-scroll';
history.scrollRestoration = 'manual';
addEventListener('pagehide', () => {
	const boxes = [...document.querySelectorAll('main .box')], i = boxes.findIndex((b) => b.getBoundingClientRect().bottom > 0);
	if (i >= 0) sessionStorage.setItem(SCROLL_KEY, JSON.stringify({ i, top: boxes[i].getBoundingClientRect().top }));
});
const cameBack = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
(async () => {
	for (const [id, draw] of Object.entries(charts)) {
		await new Promise((resolve) => setTimeout(resolve));
		const el = document.getElementById(id);
		watchSize(el, () => { el.innerHTML = draw(Math.round(el.clientWidth)); if (id === 'c-year') placeDots(); });
	}
	const saved = cameBack && JSON.parse(sessionStorage.getItem(SCROLL_KEY) ?? 'null');
	const box = saved && document.querySelectorAll('main .box')[saved.i];
	if (box) scrollTo({ top: box.getBoundingClientRect().top + scrollY - saved.top, behavior: 'instant' });
})();

// A film's mark shows the film's card (its still, awards, strip and languages, with what this chart says about it);
// other marks show the small .tip. A click opens the film. On touch, the first tap shows the card, the second opens it.
const tip = document.querySelector('.tip'), card = document.querySelector('.hc');
const bySlug = loadFilmIndex().then(({ films, maxMinutes }) => ({ maxMinutes, films: Object.fromEntries(films.map((f) => [f.slug, f])) }));
let index = null;
bySlug.then((i) => { index = i; });
/** A film's talk by language, English first, as [name, share of the talk] */
const breakdown = (f) => [['English', f.english], ...f.languages.map(([code, seconds]) => [langName(code), seconds])].map(([name, seconds]) => [name, f.speech ? seconds / f.speech : 0]);
function fillCard(f, line) {
	card.innerHTML = `<div class="shot">${f.backdrop ? `<img src="${stillUrl(f, 400)}" alt="">` : ''}</div>
		<div class="in"><h3>${esc(f.title)}</h3>${f.awards.length ? `<p class="awards">${awardsHtml(f.awards)}</p>` : ''}<p class="meta">${f.year}.${f.won ? '' : ' Nominated.'} ${esc(f.director)}. ${f.runtime} min.</p>
		<p class="said">${esc(line)}</p><canvas></canvas>
		<ul class="bars">${breakdown(f).slice(0, 4).map(([name, share]) => `<li><b>${esc(name)}</b><span class="t"><i data-w="${Math.max(share * 100, 1)}"></i></span><span class="p">${pct(share)}</span></li>`).join('')}</ul>
		<div class="go"><span class="say-mouse">Click to open the film</span><span class="say-touch">Tap again to open the film</span></div></div>`;
	setWidths(card);
	card.style.display = 'block';
	const strip = card.querySelector('canvas');
	drawStrip(strip, f, strip.clientWidth, 22, index.maxMinutes);
}
let shown = null;
/** Next to the pointer, flipped above or left when it would leave the screen; never over the point itself, so a second tap can land on it */
function place(el, x, y) {
	const w = el.offsetWidth, h = el.offsetHeight, below = innerHeight - y - 16, above = y - 16;
	const top = h <= below ? y + 16 : h <= above ? y - h - 16 : below >= above ? y + 16 : Math.max(8, y - h - 16);
	el.style.translate = `${Math.max(8, x + 16 + w > innerWidth ? x - w - 16 : x + 16)}px ${top}px`;
}
function show(el, x, y) {
	const f = el.dataset.slug && index?.films[el.dataset.slug];
	if (shown !== el) {
		hide();
		if (f) fillCard(f, el.dataset.line); else { tip.innerHTML = el.dataset.tip; tip.style.display = 'block'; }
	}
	shown = el;
	place(f ? card : tip, x, y);
}
function hide() { shown = null; tip.style.display = 'none'; card.style.display = 'none'; }
// Esc dismisses the card without moving the pointer (WCAG 1.4.13)
addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
document.addEventListener('pointermove', (e) => {
	if (e.pointerType === 'touch') return;
	const el = e.target.closest?.('[data-tip]');
	el ? show(el, e.clientX, e.clientY) : hide();
});
/** On a coarse pointer, the chart mark nearest the tap within 12 px: most marks are under the 24 px a finger needs */
function nearestMark(e) {
	const chart = matchMedia('(pointer: coarse)').matches && e.target.closest?.('.chart');
	if (!chart) return null;
	let best = null, distance = 12;
	for (const el of chart.querySelectorAll('[data-tip]')) {
		const r = el.getBoundingClientRect();
		if (r.width < 2) continue; // a sliver in "Where the minutes are" is too thin to aim at
		const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
		if (d < distance) { distance = d; best = el; }
	}
	return best;
}
document.addEventListener('click', (e) => {
	const el = e.target.closest?.('[data-tip]') ?? nearestMark(e);
	if (!el) return hide();
	if (el.dataset.slug && (shown === el || matchMedia('(hover: hover)').matches)) location.href = filmPath(el.dataset.slug);
	else show(el, e.clientX, e.clientY);
});
addEventListener('scroll', () => { if (!matchMedia('(hover: hover)').matches) hide(); }, { passive: true });
