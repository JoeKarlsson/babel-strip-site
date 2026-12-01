// On every page: search in the header, and the footer's closing reel.
import { escapeHtml, filmPath, pct, stillUrl } from '../lib/format.mjs';
import { loadFilmIndex } from './film-index.js';
import { drawStrip, fit, watchSize } from './strip.js';

// ---------- search: title or year, up to eight results, arrow keys and Enter ----------
const box = document.querySelector('.search'), input = box.querySelector('input'), list = box.querySelector('.results');
let hits = [], selected = -1;
const normalize = (text) => text.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

async function showResults() {
	const index = await loadFilmIndex(), query = normalize(input.value.trim());
	hits = query ? index.films.filter((f) => normalize(f.title).includes(query) || String(f.year) === query).slice(0, 8) : [];
	selected = hits.length ? 0 : -1;
	list.innerHTML = hits.map((f, i) => `<a href="${filmPath(f.slug)}" role="option" id="result-${i}" aria-selected="${i === selected}"><img src="${stillUrl(f.backdrop, 'w300')}" alt=""><span><b>${escapeHtml(f.title)}</b> <span class="y">${f.year}, ${pct(f.share)} not in English</span></span><canvas></canvas></a>`).join('')
		|| (query ? '<div class="none">No nominee by that name. Try part of the title or a year.</div>' : '');
	list.classList.toggle('open', !!query);
	input.setAttribute('aria-expanded', String(!!query));
	input.setAttribute('aria-activedescendant', selected >= 0 ? 'result-' + selected : '');
	list.querySelectorAll('canvas').forEach((c, i) => drawStrip(c, hits[i], c.clientWidth, 10, index.maxMinutes));
}

input.addEventListener('focus', () => loadFilmIndex(), { once: true }); // fetch the list before the first key lands
input.addEventListener('input', showResults);
input.addEventListener('keydown', (e) => {
	if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
		e.preventDefault();
		if (!hits.length) return;
		selected = Math.max(0, Math.min(hits.length - 1, selected + (e.key === 'ArrowDown' ? 1 : -1)));
		list.querySelectorAll('a').forEach((a, i) => a.setAttribute('aria-selected', String(i === selected)));
		input.setAttribute('aria-activedescendant', 'result-' + selected);
		list.querySelector(`#result-${selected}`)?.scrollIntoView({ block: 'nearest' });
	}
	if (e.key === 'Enter' && hits[selected]) location.href = filmPath(hits[selected].slug);
	if (e.key === 'Escape') { input.value = ''; showResults(); }
});

// ---------- footer: a random nominee's strip as the closing reel ----------
const reel = document.querySelector('[data-reel]'), reelLink = document.querySelector('[data-reel-link]');
loadFilmIndex().then(({ films }) => {
	const f = films[Math.floor(Math.random() * films.length)];
	reelLink.textContent = `${f.title} (${f.year})`;
	reelLink.href = filmPath(f.slug);
	// its own colours, not drawStrip's: the spotlight on the home page doesn't reach the reel
	const band = f.year < 1990 ? '#ff8126' : f.year < 2010 ? '#4db3ff' : '#c5f53d';
	watchSize(reel, () => {
		const w = reel.clientWidth, h = 36, ctx = fit(reel, w, h), mw = w / f.minutes.length;
		ctx.fillStyle = band; ctx.fillRect(0, 0, w, h);
		[...f.minutes].forEach((ch, m) => { if (ch === '.') return; ctx.fillStyle = ch === 'e' ? '#ffffff' : '#111111'; ctx.fillRect(m * mw, 0, mw + 0.35, h); });
	});
	reel.addEventListener('click', () => { location.href = reelLink.href; });
});
