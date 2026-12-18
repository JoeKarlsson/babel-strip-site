// Each numbers chart's figures as a table for screen readers (WCAG 1.1.1), hidden from sight; Joe didn't want tables on
// the page (DECISIONS.md, 2026-12-02). The build writes them into the HTML, so search engines and readers without
// JavaScript get every figure too. Most links leave the Tab order, but the genre and director names keep it, since a
// hover is the only other way to their pages; their table shows while it has the focus (numbers.css), so the keyboard
// sees where it is.
import { DECADES, escapeHtml as esc, filmPath, pct } from './format.mjs';

export const mins = (m) => m < 1 ? `${Math.round(m * 60)} s` : `${Math.round(m)} min`;

const link = (href, text, tabbable = false) => `<a href="${href}"${tabbable ? '' : ' tabindex="-1"'}>${text}</a>`;
const film = (t, y, slug) => link(filmPath(slug), `${esc(t)} (${y})`);
const num = (v) => `<td class="n">${v}</td>`;

/** Each chart's [column heads, rows], keyed by the chart's id; D is the page's numbers (numbers.astro) */
const TABLES = {
	'c-year': (D) => [['Film', 'Not in English'], [...D.dots].sort((a, b) => b.y - a.y || a.t.localeCompare(b.t)).map((d) => [film(d.t, d.y, d.slug), num(pct(d.s))])],
	'c-cer': (D) => [['Ceremony', 'Nominees', 'Mostly not in English'], D.ceremonies.filter((c) => c.foreign.length).map((c) => [c.c, num(c.n), c.foreign.map((f) => `${film(f.t, c.c - 1, f.slug)}, ${pct(f.s)}${f.won ? ', won' : ''}`).join('; ')])],
	'c-imdb': (D) => [['Film', 'Language IMDb lists', 'Heard'], D.listed.toSorted((a, b) => b.sec - a.sec).map((l) => [film(D.dots[l.i].t, D.dots[l.i].y, D.dots[l.i].slug), esc(l.lang), num(l.sec ? mins(l.sec / 60) : 'not detected')])],
	'c-page': (D) => [['Film', 'In the script', 'In the film'], D.scripts.map((f) => [film(f.t, f.y, f.slug), num(pct(f.p)), num(pct(f.m))])],
	'c-dec': (D) => [['Decade', 'Films', 'Under 1%', '1 to 10%', 'Over 10%'], D.decades.toReversed().map((d) => [d.d, num(d.n), ...d.bands.map((k) => num(`${k} (${Math.round(k / d.n * 100)}%)`))])],
	'c-pos': (D) => [['Part of the film', 'Share of its non-English talk'], D.position.map((v, i) => [`${i * 5}–${i * 5 + 5}%`, num(pct(v))])],
	'c-lang': (D) => [['Language', ...DECADES, 'Total'], D.languages.map((l) => [l.path ? link(l.path, esc(l.name)) : esc(l.name), ...l.decades.map((m) => num(m ? mins(m) : '–')), num(mins(l.total))])],
	'c-conc': (D) => [['Film', 'Minutes not in English'], D.minutes.map((f) => [film(f.t, f.y, f.slug), num(mins(f.min))])],
	'c-genre': (D) => [['Genre', 'Films', 'Not in English'], D.genres.map((g) => [link(g.path, esc(g.name), true), num(g.n), num(pct(g.share))])],
	'c-trust': (D) => [['Decade', 'Clips agreeing', 'Films', 'Talk left unsure (median)'], D.trust.toReversed().map((a) => [a.decade, num(`${a.agree} of ${a.clear}`), num(a.films), num(pct(a.uncertain))])],
	'c-dir': (D) => [['Director', 'Not in English', 'Films'], D.directors.map((d) => [link(d.path, esc(d.name), true), num(pct(d.share)), d.films.map((f) => `${film(f.t, f.y, f.slug)}, ${pct(f.s)}`).join('; ')])],
};

/** The table for chart `id`, captioned after its section's heading */
export function dataTable(id, D, heading) {
	const [head, rows] = TABLES[id](D);
	return `<table><caption>${esc(heading)}, as a table</caption><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => c.startsWith('<td') ? c : `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
