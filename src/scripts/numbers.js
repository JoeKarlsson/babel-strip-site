// The numbers page's charts: SVG drawn at the chart's own width, redrawn when it changes. Every mark has a hover card
// and opens its film.
import { css, drawStrip, watchSize } from './strip.js';
import { loadFilmIndex } from './film-index.js';
import { setWidths } from './widths.js';
import { placeStills, shortName } from '../lib/numbers.mjs';
import { everyFilm, viewButtons } from './every-film.js';
import { DECADES, decadeOf, escapeHtml as esc, filmPath, pct, stillUrl } from '../lib/format.mjs';
import { langName } from '../lib/languages.mjs';
import { awardsHtml } from '../lib/awards.mjs';

const D = JSON.parse(document.getElementById('numbers-data').textContent);
const INK = css('--ink'), PAPER = css('--paper'), ERA = [css('--e1'), css('--e2'), css('--e3')];
const mins = (m) => m < 1 ? `${Math.round(m * 60)} s` : `${Math.round(m)} min`;
/** hex mixed with white: k 1 is the colour itself, 0.5 halfway to white */
const tint = (hex, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k + 255 * (1 - k)).toString(16).padStart(2, '0')).join('')}`;
const lighten = (hex) => tint(hex, 0.5);
// each decade in its era's colour: light for the era's first decade, full for its second
const DECADE_COLOURS = ERA.flatMap((c) => [lighten(c), c]);
const eraOf = (y) => y < 1990 ? 0 : y < 2010 ? 1 : 2;
// most shares sit near 0, so share axes are square-root
const sq = Math.sqrt;
const SHARE_TICKS = [0, 0.01, 0.05, 0.1, 0.25, 0.5, 1];
const label = (s) => `${Math.round(s * 1000) / 10}%`;
// a mark's hover text (title, then lines). slug: the film page a click opens, whose card shows instead of the text;
// href: any other page a click opens (a genre, a director, a language)
const mark = (title, lines, slug, href) => ` data-tip="${esc(`<b>${esc(title)}</b>${lines.map(esc).join('<br>')}`)}"${slug ? ` data-slug="${esc(slug)}" data-line="${esc(lines.join('. '))}"` : ''}${href ? ` data-href="${esc(href)}"` : ''}`;
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">${body}</svg>`;
const grid = (x1, x2, y1, y2) => `<line x1="${x1}" x2="${x2}" y1="${y1}" y2="${y2}" stroke="${INK}" stroke-opacity="0.15"/>`;
const tick = (x, y, text, anchor = 'start') => `<text class="tick" x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;

// "Every film": the 351 dots, which the buttons above the chart move between views
const everyFilmChart = everyFilm(D.dots, { size: { wide: 430, phone: 440 }, attrs: (f) => mark(`${f.t} (${f.y})`, [`${pct(f.s)} not in English`], f.slug) });
viewButtons(document.querySelector('#c-year').closest('.box'), everyFilmChart, (k, v) => {
	document.getElementById('c-year-say').textContent = v.q;
	document.getElementById('c-year').setAttribute('aria-label', v.label);
});

const charts = {
	'c-year': (W) => everyFilmChart.draw(W),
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
	'c-page'(W) {
		// a named row per film: an open circle for what the script marks, the film's dot in its era's colour for what you hear
		const phone = W < 560, L = phone ? 140 : 210, R = W - (phone ? 46 : 64), rh = 30, H = D.scripts.length * rh + 34, max = 0.35;
		const x = (v) => L + Math.min(v, max) / max * (R - L);
		let b = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.35].filter((v) => !phone || Math.round(v * 100) % 10 === 0).map((v) => grid(x(v), x(v), 0, H - 28) + tick(x(v), H - 8, label(v), 'middle')).join('');
		D.scripts.forEach((f, i) => {
			const y = i * rh + 15, name = phone && f.t.length > 17 ? `${f.t.slice(0, 15).trimEnd()}…` : f.t, tip = mark(`${f.t} (${f.y})`, [`The script marks ${pct(f.p)} as another language`, `You hear ${pct(f.m)}`], f.slug);
			b += `<text class="lab" x="${L - 14}" y="${y + 5}" text-anchor="end"${tip}>${esc(name)}</text>`;
			b += `<line x1="${x(f.p)}" x2="${x(f.m)}" y1="${y}" y2="${y}" stroke="${INK}" stroke-width="2"/>`;
			b += `<circle cx="${x(f.p)}" cy="${y}" r="7" fill="${PAPER}" stroke="${INK}" stroke-width="2.5"${tip}/><circle cx="${x(f.m)}" cy="${y}" r="8" fill="${ERA[eraOf(f.y)]}" stroke="${INK}" stroke-width="2.5"${tip}/>`;
			// the value goes beside the film's dot: right of it, or left when the script marks more and there's room
				b += f.m >= f.p ? tick(x(f.m) + 14, y + 5, pct(f.m)) : x(f.m) - L > 50 ? tick(x(f.m) - 14, y + 5, pct(f.m), 'end') : tick(x(f.p) + 14, y + 5, `heard ${pct(f.m)}`);
		});
		return svg(W, H, b);
	},
	'c-dec'(W) {
		// each decade's nominees in three bands (newest decade on top) of how much isn't in English, in the decade's era colour: white, light, full
		const phone = W < 560, L = phone ? 70 : 96, R = W - (phone ? 66 : 96), bh = 44, gap = 14;
		let b = '';
		D.decades.forEach((d, i) => {
			const y = (D.decades.length - 1 - i) * (bh + gap), era = ERA[Math.min(2, i >> 1)], fills = [PAPER, lighten(era), era];
			let at = L;
			b += `<text class="lab" x="${L - 12}" y="${y + bh / 2 + 6}" text-anchor="end">${d.d}</text>`;
			d.bands.forEach((k, band) => {
				const w = k / d.n * (R - L);
				b += `<rect x="${at}" y="${y}" width="${w}" height="${bh}" fill="${fills[band]}" stroke="${INK}" stroke-width="2.5"${mark(d.d, [`${k} of ${d.n} films ${['under 1% not in English', '1 to 10% not in English', 'over 10% not in English'][band]}`])}/>`;
				// a phone's narrower bands take the smaller tick type, so most keep their share
				if (w > (phone ? 34 : 40)) b += `<text class="${phone ? 'tick' : 'lab'}" x="${at + w / 2}" y="${y + bh / 2 + 5}" text-anchor="middle" pointer-events="none">${Math.round(k / d.n * 100)}%</text>`;
				at += w;
			});
			b += tick(R + 10, y + bh / 2 + 5, `${d.n} films`);
		});
		return svg(W, D.decades.length * (bh + gap), b);
	},
	'c-declang'(W) {
		// a row per language heard for a minute or more in some decade, in the order they first turn up; a square per decade
		const rows = D.languages.filter((l) => l.code !== 'other:by-ear' && l.decades.some((m) => m >= 1))
			.sort((a, z) => a.decades.findIndex((m) => m >= 1) - z.decades.findIndex((m) => m >= 1) || z.total - a.total);
		// one size of square, shaded from a quarter of its era's colour (a minute) to full (the most minutes) on a log scale,
		// since the minutes run from 1 to over 100
		const phone = W < 560, tiny = W < 300, L = tiny ? 84 : phone ? 100 : 130, cw = (W - L) / DECADES.length, rh = 24, top = 44, max = Math.max(...rows.flatMap((l) => l.decades)), s = 16;
		let b = DECADES.map((d, i) => `<text class="${tiny ? 'tick' : 'lab'}" x="${L + cw * (i + 0.5)}" y="16" text-anchor="middle">${tiny ? `${d.slice(2, 4)}s` : phone ? `’${d.slice(2, 4)}s` : d}</text>${tick(L + cw * (i + 0.5), 32, phone ? D.decades[i].n : `${D.decades[i].n} films`, 'middle')}`).join('');
		rows.forEach((l, r) => {
			const y = top + r * rh + rh / 2;
			b += `<text class="lab" x="${L - 10}" y="${y + 5}" text-anchor="end"${mark(l.name, [`Heard for ${mins(l.total)} in all`], null, l.path)}>${esc(l.name)}</text>${grid(L, W, y, y)}`;
			l.decades.forEach((m, i) => {
				if (m < 1) return;
				b += `<rect x="${L + cw * (i + 0.5) - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" fill="${tint(ERA[Math.min(2, i >> 1)], 0.25 + 0.75 * Math.log(m) / Math.log(max))}" stroke="${INK}" stroke-width="2"${mark(`${l.name}, ${DECADES[i]}`, [`Heard for ${mins(m)}`], null, l.path)}/>`;
			});
		});
		return svg(W, top + rows.length * rh + 6, b);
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
			b += `<text class="lab" x="0" y="${yy + 17}"${l.path ? mark(l.name, [`Heard for ${mins(l.total)} in all`], null, l.path) : ''}>${esc(W < 400 && l.name.startsWith('Not English') ? 'By ear' : l.name)}</text>`;
			let at = L;
			l.decades.forEach((m, i) => {
				// under half a minute in a decade would draw as a sliver of outline, not a colour; the total still counts it
				if (m < 0.5) return;
				const w = Math.max(2, x(m));
				b += `<rect x="${at}" y="${yy}" width="${w}" height="${rh}" fill="${DECADE_COLOURS[i]}" stroke="${INK}" stroke-width="2"${mark(l.name, [DECADES[i], mins(m)], null, l.path)}/>`;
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
		let at = 0, b = '', names = '';
		films.forEach((f, i) => {
			const w = f.min / total * W;
			b += `<rect x="${at}" y="${T}" width="${Math.max(w - (w > 3 ? 2 : 0), 0.6)}" height="56" fill="${DECADE_COLOURS[DECADES.indexOf(decadeOf(f.y))]}"${mark(`${f.t} (${f.y})`, [`${mins(f.min)} not in English`], f.slug)}/>`;
			// every leader line goes down before any name, so a name's paper halo covers the lines it crosses
			if (i < 3) {
				b += `<line x1="${at + 1}" x2="${at + 1}" y1="${T + 56}" y2="${T + 66 + i * 16}" stroke="${INK}" stroke-width="2"/>`;
				names += `<text class="lab" x="${at + 5}" y="${T + 70 + i * 16}" paint-order="stroke" stroke="${PAPER}" stroke-width="4">${esc(f.t)}</text>`;
			}
			at += w;
		});
		b += names;
		const edge = topShare * W - 2;
		b += `<line x1="0" x2="${edge}" y1="18" y2="18" stroke="${INK}" stroke-width="3"/><line x1="${edge}" x2="${edge}" y1="12" y2="${T - 4}" stroke="${INK}" stroke-width="3"/><text class="lab" x="0" y="12">Top ${tenth} films</text>`;
		// the rest's count only where it clears the bracket's end; on a phone the top films take nearly the whole width
		if (W - edge > 100) b += `<text class="lab" x="${W}" y="12" text-anchor="end">${films.length - tenth} more</text>`;
		return svg(W, H, b);
	},
	'c-genre'(W) {
		const L = W < 500 ? 118 : 140, rh = 20, max = D.genres[0].share;
		return svg(W, D.genres.length * (rh + 6), D.genres.map((g, i) => {
			const yy = i * (rh + 6), w = g.share / max * (W - L - 60);
			const tip = mark(g.name, [`${g.n} films`, `${pct(g.share)} not in English`, `${g.oneMinute} with a minute or more`], null, g.path);
			// the bar split by decade, each piece that decade's share of the genre's talk
			let at = L, bar = '';
			g.byDecade.forEach((s, d) => {
				const piece = s / max * (W - L - 60);
				if (piece > 0) bar += `<rect x="${at}" y="${yy}" width="${piece}" height="${rh}" fill="${DECADE_COLOURS[d]}" stroke="${INK}" stroke-width="1.5"${mark(`${g.name}, ${DECADES[d]}`, [`${s / g.share < 0.005 ? 'Under 1%' : `${Math.round(s / g.share * 100)}%`} of ${g.name}'s minutes not in English are from the ${DECADES[d]}`, `Biggest: ${g.topByDecade[d][0]} (${g.topByDecade[d][1]}), ${mins(g.topByDecade[d][2])}`, `${pct(g.share)} of the genre's talk in all`], null, g.path)}/>`;
				at += piece;
			});
			return `<text class="lab" x="0" y="${yy + 15}"${tip}>${esc(g.name)} <tspan class="tick">(${g.n})</tspan></text>${bar || `<rect x="${L}" y="${yy}" width="2" height="${rh}" fill="${INK}"${tip}/>`}${tick(L + w + 6, yy + 15, pct(g.share))}`;
		}).join(''));
	},
	'c-dir'(W) {
		const L = W < 500 ? 130 : 180, rh = 22, x = (s) => L + sq(s) * (W - L - 10), H = D.directors.length * rh + 44, keep = L < 180 ? 15 : 24;
		let b = SHARE_TICKS.filter((s) => W >= 500 || ![0.01, 0.05, ...(W < 300 ? [0.25, 0.5] : [])].includes(s)).map((s) => grid(x(s), x(s), 0, H - 42) + tick(x(s), H - 26, label(s), s === 1 ? 'end' : 'middle')).join('');
		b += `<text class="axis-title" x="${W - 10}" y="${H - 4}" text-anchor="end">${W < 300 ? 'Not in English (stretched) →' : W < 500 ? 'Not in English, stretched near 0% →' : "Share of the film's talk not in English, stretched near 0% →"}</text>`;
		D.directors.forEach((d, i) => {
			const yy = i * rh + 11, name = shortName(d.name, keep);
			b += `<text x="0" y="${yy + 5}" class="lab"${mark(d.name, [`${d.n} nominees`, `${pct(d.share)} not in English`], null, d.path)}>${esc(name)}</text>${grid(L, W - 10, yy, yy)}`;
			b += d.films.map((f) => `<circle cx="${x(f.s)}" cy="${yy}" r="6" fill="${ERA[eraOf(f.y)]}" stroke="${INK}" stroke-width="2"${mark(`${f.t} (${f.y})`, [d.name, `${pct(f.s)} not in English`], f.slug)}/>`).join('');
		});
		return svg(W, H, b);
	},
	'c-trust'(W) {
		const L = 80, rh = 26, x = (v) => L + v * (W - L - (W < 500 ? 84 : 210));
		let b = '';
		D.trust.forEach((a, i) => {
			const yy = (D.trust.length - 1 - i) * (rh + 8), p = a.agree / a.clear; // newest decade on top
			b += `<text class="lab" x="0" y="${yy + 18}">${a.decade.replace(/-\d\d(\d\d)$/, '–$1')}</text><rect x="${L}" y="${yy}" width="${x(1) - L}" height="${rh}" fill="${PAPER}" stroke="${INK}" stroke-width="2"/>`;
			b += `<rect x="${L}" y="${yy}" width="${x(p) - L}" height="${rh}" fill="${DECADE_COLOURS[i]}" stroke="${INK}" stroke-width="2"${mark(a.decade, [`${a.agree} of ${a.clear} clips agree, from ${a.films} films`, `Median talk left unsure: ${pct(a.uncertain)}`])}/>`;
			b += W < 500 ? tick(x(1) + 8, yy + 11, `${a.agree} of ${a.clear}`) + tick(x(1) + 8, yy + 25, `${a.films} films`) : tick(x(1) + 8, yy + 18, `${a.agree} of ${a.clear} clips (${Math.round(p * 100)}%), ${a.films} films`);
		});
		return svg(W, D.trust.length * (rh + 8), b);
	},
};

// Each chart's numbers as a table for screen readers (WCAG 1.1.1), hidden from sight; Joe didn't want tables on the page
// (DECISIONS.md, 2026-12-02). Most links leave the Tab order, but the genre and director names keep it, since a hover is
// the only other way to their pages; their table shows while it has the focus (numbers.css), so the keyboard sees where it is.
const KEYBOARD_TABLES = new Set(['c-genre', 'c-dir']);
const film = (t, y, slug) => `<a href="${filmPath(slug)}">${esc(t)} (${y})</a>`;
const num = (v) => `<td class="n">${v}</td>`;
const tables = {
	'c-year': () => [['Film', 'Not in English'], [...D.dots].sort((a, b) => b.y - a.y || a.t.localeCompare(b.t)).map((d) => [film(d.t, d.y, d.slug), num(pct(d.s))])],
	'c-cer': () => [['Ceremony', 'Nominees', 'Mostly not in English'], D.ceremonies.filter((c) => c.foreign.length).map((c) => [c.c, num(c.n), c.foreign.map((f) => `${film(f.t, c.c - 1, f.slug)}, ${pct(f.s)}${f.won ? ', won' : ''}`).join('; ')])],
	'c-imdb': () => [['Film', 'Language IMDb lists', 'Heard'], D.listed.toSorted((a, b) => b.sec - a.sec).map((l) => [film(D.dots[l.i].t, D.dots[l.i].y, D.dots[l.i].slug), esc(l.lang), num(l.sec ? mins(l.sec / 60) : 'not detected')])],
	'c-page': () => [['Film', 'In the script', 'In the film'], D.scripts.map((f) => [film(f.t, f.y, f.slug), num(pct(f.p)), num(pct(f.m))])],
	'c-dec': () => [['Decade', 'Films', 'Under 1%', '1 to 10%', 'Over 10%'], D.decades.toReversed().map((d) => [d.d, num(d.n), ...d.bands.map((k) => num(`${k} (${Math.round(k / d.n * 100)}%)`))])],
	'c-pos': () => [['Part of the film', 'Share of its non-English talk'], D.position.map((v, i) => [`${i * 5}–${i * 5 + 5}%`, num(pct(v))])],
	'c-lang': () => [['Language', ...DECADES, 'Total'], D.languages.map((l) => [l.path ? `<a href="${l.path}">${esc(l.name)}</a>` : esc(l.name), ...l.decades.map((m) => num(m ? mins(m) : '–')), num(mins(l.total))])],
	'c-conc': () => [['Film', 'Minutes not in English'], D.minutes.map((f) => [film(f.t, f.y, f.slug), num(mins(f.min))])],
	'c-genre': () => [['Genre', 'Films', 'Not in English'], D.genres.map((g) => [`<a href="${g.path}">${esc(g.name)}</a>`, num(g.n), num(pct(g.share))])],
	'c-trust': () => [['Decade', 'Clips agreeing', 'Films', 'Talk left unsure (median)'], D.trust.toReversed().map((a) => [a.decade, num(`${a.agree} of ${a.clear}`), num(a.films), num(pct(a.uncertain))])],
	'c-dir': () => [['Director', 'Not in English', 'Films'], D.directors.map((d) => [`<a href="${d.path}">${esc(d.name)}</a>`, num(pct(d.share)), d.films.map((f) => `${film(f.t, f.y, f.slug)}, ${pct(f.s)}`).join('; ')])],
};
function addTable(holder) {
	const [head, rows] = tables[holder.dataset.for]();
	holder.innerHTML = `<table><caption>${esc(holder.closest('.box').querySelector('h2').textContent)}, as a table</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => c.startsWith('<td') ? c : `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
	for (const a of holder.querySelectorAll('a')) if (!(KEYBOARD_TABLES.has(holder.dataset.for) && a.closest('th'))) a.tabIndex = -1;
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
// IMDb's languages, one square each, heard ones first; drawn here from the data rather than shipped as 408 elements of HTML
const heardFor = (sec) => sec >= 60 ? `heard for ${Math.round(sec / 60)} min` : sec > 0 ? `heard for ${Math.round(sec)} seconds` : 'not detected in the speech';
const heardKind = (sec) => sec >= 60 ? 'heard' : sec > 0 ? 'brief' : 'never';
const KIND_ORDER = { heard: 0, brief: 1, never: 2 };
document.getElementById('c-imdb').innerHTML = D.listed.toSorted((a, b) => KIND_ORDER[heardKind(a.sec)] - KIND_ORDER[heardKind(b.sec)])
	.map(({ i, lang, sec }) => `<i class="${heardKind(sec)}"${mark(`${lang} in ${D.dots[i].t} (${D.dots[i].y})`, [`${lang}: ${heardFor(sec)}`], D.dots[i].slug)}></i>`).join('');
const cameBack = performance.getEntriesByType('navigation')[0]?.type === 'back_forward';
(async () => {
	for (const [id, draw] of Object.entries(charts)) {
		await new Promise((resolve) => setTimeout(resolve));
		const el = document.getElementById(id);
		watchSize(el, () => { el.innerHTML = draw(Math.round(el.clientWidth)); if (id === 'c-year') everyFilmChart.place(el); });
	}
	const saved = cameBack && JSON.parse(sessionStorage.getItem(SCROLL_KEY) ?? 'null');
	const box = saved && document.querySelectorAll('main .box')[saved.i];
	if (box) scrollTo({ top: box.getBoundingClientRect().top + scrollY - saved.top, behavior: 'instant' });
	// the tables take no room on screen, so they come after the charts, one task each
	for (const holder of document.querySelectorAll('.data[data-for]')) {
		await new Promise((resolve) => setTimeout(resolve));
		addTable(holder);
	}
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
	const to = el.dataset.slug ? filmPath(el.dataset.slug) : el.dataset.href;
	if (to && (shown === el || matchMedia('(hover: hover)').matches)) location.href = to;
	else show(el, e.clientX, e.clientY);
});
addEventListener('scroll', () => { if (!matchMedia('(hover: hover)').matches) hide(); }, { passive: true });
