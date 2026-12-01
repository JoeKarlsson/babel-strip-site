// On every page: search in the header, and the footer's closing reel.
import { findClosestFilm } from '../lib/closest-film.mjs';
import { escapeHtml, filmPath, pct, stillUrl } from '../lib/format.mjs';
import { searchFilms } from '../lib/search.mjs';
import { loadFilmIndex } from './film-index.js';
import { drawStrip, fit, watchSize } from './strip.js';

// ---------- search: title or year, up to eight results, arrow keys and Enter ----------
const box = document.querySelector('.search'), input = box.querySelector('input'), list = box.querySelector('.results'), status = box.querySelector('[role=status]');
let hits = [], selected = -1, announce = 0;

async function showResults() {
	const index = await loadFilmIndex(), query = input.value.trim();
	hits = searchFilms(query, index.films).slice(0, 8);
	// nothing matches: a typo or a missing word may still be close to one film's title
	const guess = query && !hits.length ? findClosestFilm(query, index.films) : null;
	selected = hits.length ? 0 : -1;
	list.innerHTML = hits.map((f, i) => `<a href="${filmPath(f.slug)}" role="option" id="result-${i}" tabindex="-1" aria-selected="${i === selected}"><img src="${stillUrl(f, 400)}" alt=""><span><b>${escapeHtml(f.title)}</b> <span class="y">${f.year}, ${pct(f.share)} not in English</span></span><canvas></canvas></a>`).join('')
		|| (guess ? `<div class="none">No nominee by that name. Did you mean <a href="${filmPath(guess.slug)}">${escapeHtml(guess.title)} (${guess.year})</a>?</div>` : query ? '<div class="none">No nominee by that name. Try part of the title or a year.</div>' : '');
	open(!!query);
	// said once typing pauses, not on every key
	clearTimeout(announce);
	announce = setTimeout(() => { status.textContent = !query ? '' : hits.length ? `${hits.length} film${hits.length === 1 ? '' : 's'}` : guess ? `No nominee by that name. Did you mean ${guess.title}?` : 'No nominee by that name'; }, 500);
	if (selected >= 0) input.setAttribute('aria-activedescendant', 'result-' + selected); else input.removeAttribute('aria-activedescendant');
	list.querySelectorAll('canvas').forEach((c, i) => drawStrip(c, hits[i], c.clientWidth, 10, index.maxMinutes));
}
const open = (shown) => { list.classList.toggle('open', shown); input.setAttribute('aria-expanded', String(shown)); };
// the list closes once focus leaves the search, and opens again on coming back to a query
box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget)) open(false); });
input.addEventListener('focus', () => { if (input.value.trim()) open(true); });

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
	// Enter that confirms an input method's composition (Japanese, Chinese, Korean) isn't a search
	if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && hits[selected]) location.href = filmPath(hits[selected].slug);
	if (e.key === 'Escape') { input.value = ''; showResults(); }
});

// ---------- footer: a random nominee's strip as the closing reel ----------
// drawn once the footer comes near the screen, so the list of films doesn't load with every page's first screen
const reel = document.querySelector('[data-reel]'), reelLink = document.querySelector('[data-reel-link]');
const nearFooter = new Promise((resolve) => {
	const observer = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { observer.disconnect(); resolve(); } }, { rootMargin: '300px' });
	observer.observe(reel);
});
nearFooter.then(loadFilmIndex).then(({ films }) => {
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
