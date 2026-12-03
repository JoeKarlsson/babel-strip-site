// The [Babel Strip] wordmark: the bracketed name with Babel's own strip under it. The strip starts and ends exactly
// where the letters' ink does, brackets included (DECISIONS.md, 2026-12-02). The letters are shapes traced from the
// font (scripts/trace-wordmark.py), not live text, so every browser draws them at the width the strip was cut to.
import { WORDMARK_INK, WORDMARK_PATH } from './wordmark-glyphs.mjs';

/**
 * The wordmark as an SVG string.
 * minutes: Babel's minutes ('en', a language code, or null for no one talking).
 * color: one colour for letters and strip; the strip fills only Babel's minutes in another language.
 * edge: an outline round letters and strip, so a one-colour mark reads on a photo.
 */
export function wordmarkSvg({ minutes, size, color = '#111111', edge = null, label = 'Babel Strip' }) {
	const k = 1 / 1000 * size, pad = edge ? Math.max(2, size * 0.04) : 0;
	const x0 = WORDMARK_INK.left * k, width = (WORDMARK_INK.right - WORDMARK_INK.left) * k;
	const ascent = WORDMARK_INK.ascent * k, descent = WORDMARK_INK.descent * k;
	const gap = size * 0.14, stripHeight = size * 0.26, rule = Math.max(2, size * 0.05);
	const stripTop = pad + ascent + descent + gap;
	const height = stripTop + stripHeight + pad, fullWidth = width + 2 * pad;
	const unit = (width - 2 * rule) / minutes.length;
	const fills = [];
	for (let i = 0; i < minutes.length;) {
		let j = i;
		while (j < minutes.length && minutes[j] === minutes[i]) j++;
		if (minutes[i] && minutes[i] !== 'en') fills.push(`<rect x="${(pad + rule + i * unit).toFixed(2)}" y="${(stripTop + rule).toFixed(2)}" width="${((j - i) * unit).toFixed(2)}" height="${(stripHeight - 2 * rule).toFixed(2)}"/>`);
		i = j;
	}
	const frame = `x="${(pad + rule / 2).toFixed(2)}" y="${(stripTop + rule / 2).toFixed(2)}" width="${(width - rule).toFixed(2)}" height="${(stripHeight - rule).toFixed(2)}"`;
	const letters = (attrs) => `<path transform="translate(${(pad - x0).toFixed(2)} ${(pad + ascent).toFixed(2)}) scale(${k.toFixed(5)})" d="${WORDMARK_PATH}"${attrs}/>`;
	const outline = edge ? `${letters(` stroke="${edge}" stroke-width="${(pad * 2 / k).toFixed(1)}" stroke-linejoin="round"`)}<rect x="${(pad / 2).toFixed(2)}" y="${(stripTop - pad / 2).toFixed(2)}" width="${(width + pad).toFixed(2)}" height="${(stripHeight + pad).toFixed(2)}" fill="none" stroke="${edge}" stroke-width="${(pad * 2).toFixed(2)}"/>` : '';
	return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}" width="${fullWidth.toFixed(1)}" height="${height.toFixed(1)}" viewBox="0 0 ${fullWidth.toFixed(2)} ${height.toFixed(2)}" class="wordmark-svg">${outline}<g fill="${color}">${letters('')}${fills.join('')}</g><rect ${frame} fill="none" stroke="${color}" stroke-width="${rule.toFixed(2)}"/></svg>`;
}
