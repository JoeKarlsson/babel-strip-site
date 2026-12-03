// The [Babel Strip] wordmark: the bracketed name with Babel's own strip under it. The strip starts and ends exactly
// where the letters' ink does, brackets included (DECISIONS.md, 2026-12-02), so it's placed from the glyphs' measured
// ink box, not the text's advance width, which adds side bearings. The font's optical size changes letter widths with
// font size, so the wordmark is pinned to its display cut (.wordmark-svg in global.css), where the measurement holds.

/** Ink box of '[Babel Strip]' in Bricolage Grotesque 800, per 1000 units of font size (canvas measureText in Chromium) */
export const WORDMARK_INK = { left: 40, right: 5358, ascent: 719, descent: 148 };
export const WORDMARK_TEXT = '[Babel Strip]';

/**
 * The wordmark as an SVG string, for a page that loads Bricolage Grotesque.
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
	const outline = edge ? `<text x="${(pad - x0).toFixed(2)}" y="${(pad + ascent).toFixed(2)}" stroke="${edge}" stroke-width="${(pad * 2).toFixed(2)}" stroke-linejoin="round">${WORDMARK_TEXT}</text><rect x="${(pad / 2).toFixed(2)}" y="${(stripTop - pad / 2).toFixed(2)}" width="${(width + pad).toFixed(2)}" height="${(stripHeight + pad).toFixed(2)}" fill="none" stroke="${edge}" stroke-width="${(pad * 2).toFixed(2)}"/>` : '';
	return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}" width="${fullWidth.toFixed(1)}" height="${height.toFixed(1)}" viewBox="0 0 ${fullWidth.toFixed(2)} ${height.toFixed(2)}" font-family="Bricolage Grotesque" font-weight="800" font-size="${size}" font-size-adjust="none" class="wordmark-svg">${outline}<g fill="${color}"><text x="${(pad - x0).toFixed(2)}" y="${(pad + ascent).toFixed(2)}">${WORDMARK_TEXT}</text>${fills.join('')}</g><rect ${frame} fill="none" stroke="${color}" stroke-width="${rule.toFixed(2)}"/></svg>`;
}
