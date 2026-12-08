// The home page: the first screen's strip diagram, the wall of 351 strips with its hover card and spotlight, and
// "Guess first". Picking a film on the wall opens its film page (DECISIONS.md, 2026-12-02).
import { setWidths } from './widths.js';
import { ERAS, eraOf, escapeHtml, filmPath, hm, pct, stillSrcset, stillUrl } from '../lib/format.mjs';
import { langName, ownName, sayLanguage } from '../lib/languages.mjs';
import { awardsHtml } from '../lib/awards.mjs';
import { loadFilmIndex } from './film-index.js';
import { css, drawStrip, edgeWhite, fit, minuteColor, nearScreen, prefersReducedMotion, spotlight, standLabels, watchSize, zoomStrip } from './strip.js';

const { films, byId, chars, codeOf, maxMinutes: MAXMIN } = await loadFilmIndex();
const say = (f, m) => sayLanguage(codeOf(f.minutes[m]));
const view = document.getElementById('view');

// ---------- the hover card: the film's still with that minute's caption burned in, its strip and its languages ----------
const card = document.querySelector('.hc');
/** A film's languages, English first, as [name, seconds, share of the dialogue] */
const breakdown = (f) => [['English', f.english], ...f.languages.map(([code, seconds]) => [langName(code), seconds])].map(([name, seconds]) => [name, seconds, f.speech ? seconds / f.speech : 0]);
// below: top edge wanted under the lifted row; above: bottom edge wanted over it (when the card doesn't fit below)
function showCard(f, m, x, below, above = below) {
	if (card.dataset.id !== f.id) buildCard(f);
	card.querySelector('.tc').textContent = `${hm(m)} of ${hm(f.minutes.length)}`;
	card.querySelector('.sub').innerHTML = say(f, m);
	card.style.display = 'block';
	const zoom = card.querySelector('canvas'), [z0, z1] = zoomStrip(zoom, f, m, zoom.clientWidth, 26);
	card.querySelector('.zoom').textContent = `Close-up, ${hm(z0)} to ${hm(z1)}. The lifted row shows the whole film.`;
	const w = card.offsetWidth, h = card.offsetHeight;
	card.style.translate = `${Math.max(8, Math.min(x - w / 2, innerWidth - w - 16))}px ${below + h + 16 <= innerHeight ? below : Math.max(8, above - h)}px`;
}
// The card's film-wide parts, built once per film; moving along the same film only changes the minute
function buildCard(f) {
	card.dataset.id = f.id;
	card.innerHTML = `<div class="shot"><img src="${stillUrl(f)}" alt=""><span class="tc"></span><div class="sub"></div></div>
		<div class="in"><h3>${escapeHtml(f.title)}</h3>${f.awards.length ? `<p class="awards">${awardsHtml(f.awards)}</p>` : ''}<p class="meta">${f.year}.${f.won ? '' : ' Nominated.'} ${escapeHtml(f.director)}. ${f.runtime} min.</p><canvas></canvas><p class="zoom"></p>
		<ul class="bars">${breakdown(f).slice(0, 4).map(([name, , share]) => `<li><b>${name}</b><span class="t"><i data-w="${Math.max(share * 100, 1)}"></i></span><span class="p">${pct(share)}</span></li>`).join('')}</ul>
		<div class="go"><span class="say-mouse">Click to open the film page</span><span class="say-touch">Tap the lifted row again to open the film page</span></div></div>`;
	setWidths(card);
}
const hideCard = () => { card.style.display = 'none'; };

const filmsWith = (ch) => films.filter((f) => f.minutes.includes(ch)).length;

// ---------- the first screen: how to read one strip (DECISIONS.md) ----------
{
	const hero = view.querySelector('.hero'), track = hero.querySelector('.track'), range = track.querySelector('.range'), canvas = track.querySelector('canvas'), head = track.querySelector('.ph'), labs = hero.querySelector('.labs');
	const img = hero.querySelector('.shot img'), timecode = hero.querySelector('.shot .tc'), caption = hero.querySelector('.shot .sub');
	const reel = hero.dataset.films.split(' ').map((id) => byId[id]), filmLink = hero.querySelector('.film a');
	let f = reel[0], shown = 0, m = 0, timer = 0;
	const label = (ch) => ch === 'e' ? 'English' : ch === '.' ? 'no one talking' : langName(codeOf(ch));
	// the same colours the strip uses, so each label's swatch says which blocks it means
	const swatch = (ch) => ch === 'e' ? css('--paper') : ch === '.' ? css('--' + eraOf(f.year)[2]) : css('--ink');
	// each kind of minute once, at its first appearance far enough from the last label that neighbours don't collide
	function annotate() {
		const ms = [...f.minutes], gap = Math.ceil(ms.length * (innerWidth < 760 ? 0.14 : 0.08)), kinds = [...new Set(ms)], notes = [];
		for (let next = 0; kinds.length;) {
			const i = ms.findIndex((ch, j) => j >= next && kinds.includes(ch));
			if (i < 0) break;
			notes.push([i, ms[i]]); kinds.splice(kinds.indexOf(ms[i]), 1); next = i + gap;
		}
		labs.innerHTML = notes.map(([i, ch]) => `<span data-m="${i}">${hm(i)}<small><i></i>${label(ch)}</small></span>`).join('');
		labs.querySelectorAll('i').forEach((i, k) => { i.style.background = swatch(notes[k][1]); });
		standLabels([...labs.children].map((s) => [s, (s.dataset.m / ms.length) * labs.clientWidth]), labs.clientWidth, [36, 80]);
	}
	// its own colours, not drawStrip's: a spotlit language on the wall shouldn't recolour the strip the labels describe
	function draw() {
		const w = canvas.clientWidth, h = innerWidth < 760 ? 56 : 110, ctx = fit(canvas, w, h), mw = w / f.minutes.length, band = css('--' + eraOf(f.year)[2]);
		[...f.minutes].forEach((ch, i) => { ctx.fillStyle = ch === 'e' ? css('--paper') : ch === '.' ? band : css('--ink'); ctx.fillRect(i * mw, 0, mw + 0.35, h); });
		edgeWhite(ctx, f.minutes.length, (i) => f.minutes[i] === 'e', (i) => f.minutes[i] === '.', mw, 0, h);
	}
	function at(i) {
		m = i;
		const words = sayLanguage(codeOf(f.minutes[i]), false);
		// by transform, not left: moving it fifteen times a second shouldn't re-lay out the page each time
		head.style.translate = `${canvas.clientLeft + ((i + 0.5) / f.minutes.length) * canvas.clientWidth}px 0`;
		timecode.textContent = hm(i); caption.textContent = words;
		range.value = String(i); range.setAttribute('aria-valuetext', `${hm(i)}, ${words}`);
		labs.querySelectorAll('span').forEach((s) => s.classList.toggle('off', +s.dataset.m > i));
	}
	const stop = () => clearInterval(timer);
	// the playhead runs through the film by itself until the visitor takes over; with reduced motion the whole film shows at once
	function play() { stop(); if (prefersReducedMotion()) return at(f.minutes.length - 1); timer = setInterval(() => (m < f.minutes.length - 1 ? at(m + 1) : stop()), 70); }
	function load(next) {
		f = next;
		img.srcset = stillSrcset(f); img.src = stillUrl(f); img.alt = `A still from ${f.title}`;
		// the same link element, with a new target: Astro's hover prefetch is attached to it once, at page load
		filmLink.href = filmPath(f.slug); filmLink.firstChild.textContent = `${f.title} (${f.year})`;
		filmLink.nextSibling.textContent = `: ${f.minutes.length} blocks for ${f.minutes.length} minutes, ${pct(f.share)} of the talk not in English`;
		range.setAttribute('aria-label', `Minute of ${f.title}`); range.max = String(f.minutes.length - 1);
		draw(); annotate(); at(0); play();
	}
	const fromPointer = (e) => { stop(); const r = canvas.getBoundingClientRect(); at(Math.max(0, Math.min(f.minutes.length - 1, Math.floor(((e.clientX - r.left) / r.width) * f.minutes.length)))); };
	track.addEventListener('pointermove', fromPointer);
	track.addEventListener('pointerdown', fromPointer);
	// the keyboard and screen readers move the strip through its native range input; the pointer works on the canvas
	range.addEventListener('input', () => { stop(); at(+range.value); });
	// a key that leaves the value where it is (Home at minute 0) fires no input, but it's still the visitor taking over
	range.addEventListener('keydown', stop);
	hero.querySelector('[data-next-film]').addEventListener('click', () => load(reel[++shown % reel.length]));
	watchSize(track, () => { draw(); annotate(); at(m); });
	play();
}

// ---------- Guess first, then see the strip ----------
{
	const GUESSABLE = films.filter((f) => f.share > 0.03 && f.share < 0.97);
	const gbar = view.querySelector('.gbar'), grange = gbar.querySelector('.range'), reveal = view.querySelector('.reveal');
	let guessFilm = byId.tt0071562, guess = 50;
	const setGuess = (value) => {
		guess = Math.max(0, Math.min(100, Math.round(value)));
		gbar.querySelector('i').style.scale = `${guess / 100} 1`;
		gbar.querySelector('span').textContent = `Your guess: ${guess}%`;
		grange.value = String(guess);
		grange.setAttribute('aria-valuetext', `${guess}%`);
	};
	const newGuess = (f) => { guessFilm = f; view.querySelector('[data-gt]').textContent = `${f.title} (${f.year})`; reveal.hidden = true; setGuess(50); };
	const fromPointer = (e) => { const r = gbar.getBoundingClientRect(); setGuess(((e.clientX - r.left) / r.width) * 100); };
	gbar.addEventListener('pointerdown', (e) => { gbar.setPointerCapture(e.pointerId); fromPointer(e); });
	gbar.addEventListener('pointermove', (e) => { if (e.buttons) fromPointer(e); });
	grange.addEventListener('input', () => setGuess(+grange.value));
	view.querySelector('[data-check]').addEventListener('click', () => {
		const real = guessFilm.share * 100, off = Math.round(guess - real);
		reveal.hidden = false;
		reveal.querySelector('i').style.scale = `${real / 100} 1`;
		reveal.querySelector('span').textContent = `Actually: ${pct(guessFilm.share)}`;
		const c = reveal.querySelector('canvas'); drawStrip(c, guessFilm, c.clientWidth, 40);
		reveal.querySelector('.verdict').textContent = Math.abs(off) <= 5 ? 'Within 5 points. Nice ear.' : `${Math.abs(off)} points ${off > 0 ? 'too high' : 'too low'}. The strip below is every minute of it.`;
	});
	view.querySelector('[data-another]').addEventListener('click', () => { let f; do f = GUESSABLE[Math.floor(Math.random() * GUESSABLE.length)]; while (f === guessFilm); newGuess(f); });
	setGuess(50);
}

// ---------- the wall of 351 strips, and the spotlight on one language ----------
const stage = view.querySelector('.stage');
// the wall's resize observers, disconnected when the spotlight redraws it: an old wall's drawing code must not run on the new one
let stageObservers = [];
const watchStage = (el, draw) => { stageObservers.push(watchSize(el, draw)); };
view.querySelector('.spots').addEventListener('click', (e) => {
	const b = e.target.closest('[data-spot]');
	if (!b) return;
	spotlight.char = b.dataset.spot || null;
	view.querySelectorAll('[data-spot]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
	const code = spotlight.char && chars[spotlight.char];
	view.querySelector('.spotnote').textContent = code ? `${ownName(code)} (${langName(code)}) is the main language of at least one minute in ${filmsWith(spotlight.char)} of the 351 films. Everything else spoken drops to white.` : '';
	render();
});

function render() {
	stageObservers.forEach((o) => o.disconnect()); stageObservers = [];
	stage.innerHTML = ''; hideCard();
	renderWall();
}

/** Hour marks under a strip: '0 min', '1 h', ... placed by `x(minute)` */
function hourMarks(container, x, length) {
	container.replaceChildren(...[0, 60, 120, 180].filter((m) => m < length).map((m) => {
		const span = document.createElement('span');
		span.textContent = m ? m / 60 + ' h' : '0 min';
		span.style.left = x(m);
		return span;
	}));
}

function renderWall() {
	const eras = ERAS.toReversed(); // newest era on top
	stage.innerHTML = `<div class="wall"><div class="axis"><div>Era</div><div class="ticks"></div></div>
		${eras.map(([first, last, band], i) => `<div class="era"><div class="lab">${first}–${String(last).slice(2)}<span>${films.filter((f) => f.year >= first && f.year <= last).length} films</span><i class="bg-${band}"></i></div><div class="cell"><canvas data-era="${i}" aria-hidden="true"></canvas><div class="pop"><span class="pt"></span><canvas></canvas></div></div></div>`).join('')}</div>
		`;
	hourMarks(stage.querySelector('.ticks'), (m) => (m / MAXMIN) * 100 + '%', MAXMIN);
	const ROW = 5, POP = 40;
	const groups = eras.map(([first, last]) => films.filter((f) => f.year >= first && f.year <= last));
	const canvases = [...stage.querySelectorAll('canvas[data-era]')];
	const draw = () => canvases.forEach((c, i) => {
		const w = c.clientWidth, group = groups[i], mw = w / MAXMIN, ctx = fit(c, w, group.length * ROW);
		ctx.fillStyle = css('--' + eras[i][2]); ctx.fillRect(0, 0, w, group.length * ROW);
		group.forEach((f, r) => {
			const ms = f.minutes;
			[...ms].forEach((ch, m) => { if (ch === '.') return; ctx.fillStyle = minuteColor(ch); ctx.fillRect(m * mw, r * ROW, mw + 0.35, ROW - 1); });
			// past a film's end the row stays the era colour, so that's bare ground too
			edgeWhite(ctx, ms.length, (i) => i < ms.length && ms[i] !== '.' && minuteColor(ms[i]) === css('--paper'), (i) => i >= ms.length || ms[i] === '.', mw, r * ROW, ROW - 1);
		});
	});
	// the wall's 351 strips are the page's heaviest drawing: done once it nears the screen, not during load
	const wall = stage.querySelector('.wall');
	canvases.forEach((c, i) => { c.style.height = groups[i].length * ROW + 'px'; }); // final height before the late draw, so nothing jumps
	nearScreen(wall).then(() => { if (wall.isConnected) watchStage(wall, draw); });
	const minuteOf = (c, e, f) => Math.max(0, Math.min(f.minutes.length - 0.01, (e.clientX - c.getBoundingClientRect().left) / (c.clientWidth / MAXMIN)));
	const at = (c, e) => {
		const r = c.getBoundingClientRect(), row = Math.floor((e.clientY - r.top) / ROW), f = groups[+c.dataset.era][row];
		return f ? { f, row, m: Math.floor(minuteOf(c, e, f)) } : null;
	};
	canvases.forEach((c) => {
		// the hovered film pops out of the wall: its row drawn tall, in place and at the same minute scale
		const pop = c.nextElementSibling, popCanvas = pop.querySelector('canvas');
		let lifted = null; // the film lifted out, and the band of the wall its tall strip covers
		// Inside the lifted strip's band the same film stays lifted and only the minute follows the pointer.
		// Leaving the band steps one row that way, so the band follows the pointer a row at a time and every film can
		// be lifted; jumping to the row under the pointer would skip the rows the band covered.
		const group = groups[+c.dataset.era];
		const resolve = (e) => {
			const y = e.clientY - c.getBoundingClientRect().top;
			if (lifted && y >= lifted.top && y <= lifted.top + POP) {
				const mx = minuteOf(c, e, lifted.f);
				return { ...lifted, m: Math.floor(mx), mx };
			}
			let hit = at(c, e);
			if (!hit) return null;
			const near = lifted && Math.abs(hit.row - lifted.row) <= POP / ROW;
			if (near && e.pointerType === 'mouse') {
				const row = lifted.row + Math.sign(hit.row - lifted.row);
				hit = { f: group[row], row };
			}
			const mx = minuteOf(c, e, hit.f);
			return { ...hit, m: Math.floor(mx), mx, top: hit.row * ROW + ROW / 2 - POP / 2 };
		};
		const drop = () => { lifted = null; pop.style.display = 'none'; hideCard(); };
		const lift = (hit, x) => {
			lifted = { f: hit.f, row: hit.row, top: hit.top };
			const mw = c.clientWidth / MAXMIN, length = hit.f.minutes.length;
			pop.style.display = 'block'; pop.style.top = hit.top + 'px';
			pop.querySelector('.pt').textContent = `${hit.f.title} (${hit.f.year})`;
			drawStrip(popCanvas, hit.f, length * mw, POP, length, hit.mx); popCanvas.style.width = length * mw + 'px';
			const r = popCanvas.getBoundingClientRect();
			showCard(hit.f, hit.m, x, r.bottom + 14, r.top - 14);
		};
		// Mouse: hovering lifts, a click opens the film page. Touch and pen, which have no hover: the first tap lifts
		// a row and shows its card, a second tap on the lifted row opens the film page.
		let lastPointer = 'mouse';
		c.addEventListener('pointerdown', (e) => { lastPointer = e.pointerType; });
		c.addEventListener('pointermove', (e) => {
			if (e.pointerType !== 'mouse') return;
			const hit = resolve(e);
			if (hit) lift(hit, e.clientX); else drop();
		});
		c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') drop(); });
		c.addEventListener('click', (e) => {
			const before = lifted, hit = resolve(e);
			if (!hit) return;
			if (lastPointer !== 'mouse' && before?.f !== hit.f) return lift(hit, e.clientX);
			location.assign(filmPath(hit.f.slug));
		});
		// a tap anywhere off the wall puts a lifted row back
		const putBack = (e) => { if (!c.isConnected) return document.removeEventListener('pointerdown', putBack); if (e.pointerType !== 'mouse' && lifted && e.target !== c) drop(); };
		document.addEventListener('pointerdown', putBack);
	});
}

render();
