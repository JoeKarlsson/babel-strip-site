// The language colours stand off the era colours a film page puts them on (WCAG 1.4.11 asks 3:1 for graphics that
// carry meaning), and the CSS swatches match the strip's colours.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LANG_COLORS } from '../src/lib/film.mjs';

const css = readFileSync(new URL('../src/styles/global.css', import.meta.url), 'utf8');
const luminance = (hex) => {
	const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p); return (hi + 0.05) / (lo + 0.05); };

test('every language colour is at least 3:1 against every era colour', () => {
	const eras = ['e1', 'e2', 'e3'].map((name) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))[1]);
	const weak = LANG_COLORS.flatMap((color) => eras.filter((era) => contrast(color, era) < 3).map((era) => `${color} on ${era}: ${contrast(color, era).toFixed(2)}`));
	assert.deepEqual(weak, []);
});

test('the dark edge on English stands off white, every era colour and the grey past the end by 3:1', () => {
	const edge = css.match(/--edge: (#[0-9a-f]{6})/)[1];
	const grounds = ['#ffffff', '#d4d4d4', ...['e1', 'e2', 'e3'].map((name) => css.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))[1])];
	assert.deepEqual(grounds.filter((g) => contrast(edge, g) < 3), []);
});

test('the .c0 to .c7 swatch classes are the strip colours, in order', () => {
	assert.deepEqual(LANG_COLORS.map((_, i) => css.match(new RegExp(`\\.c${i} \\{ background: (#[0-9a-f]{6}); \\}`))?.[1]), LANG_COLORS);
});
