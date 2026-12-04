import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sayLanguage, sayLine } from '../src/lib/languages.mjs';

test('a language code from the data is escaped wherever it lands in HTML', () => {
	const code = 'other:<img src=x onerror=alert(1)>';
	assert.doesNotMatch(sayLanguage(code), /<img/);
	assert.doesNotMatch(sayLine(code, 'hi', 'salut'), /<img/);
	assert.equal(sayLine('fr', 'hi', 'salut'), '<small class="orig" lang="fr">salut</small>hi<small>in French</small>');
});
