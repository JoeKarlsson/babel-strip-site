import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDialogue, parseSrt, soundOnly } from '../src/lib/captions.mjs';

test('parseSrt reads times, splits speakers and drops tags and positioning codes', () => {
	const srt = '1\r\n00:01:02,500 --> 00:01:04,000\r\n{\\an8}<i>Where is that?</i>\r\n- In Canada!\r\n\r\n2\r\n01:00:00,000 --> 01:00:01,250\r\n\r\n';
	assert.deepEqual(parseSrt(srt), [[62.5, 64, 'Where is that? / In Canada!']]);
});

test('soundOnly: a description of speech is not a translation', () => {
	assert.equal(soundOnly('(SPEAKING ARABIC)'), true);
	assert.equal(soundOnly('- [announcer speaking Japanese] - [crowd cheers]'), true);
	assert.equal(soundOnly('(in Spanish) Where is that?'), false);
});

test('sayLine escapes both lines and puts the original over the English', async () => {
	const { sayLine } = await import('../src/lib/languages.mjs');
	assert.equal(sayLine('es', 'Where <is> that?', '¿Dónde es eso?'), '<small class="orig" lang="es">¿Dónde es eso?</small>Where &lt;is&gt; that?<small>in Spanish</small>');
	assert.equal(sayLine('es', 'Yes.'), 'Yes.<small>in Spanish</small>');
});

test('isDialogue keeps lines in any script and drops Whisper filler', () => {
	for (const line of ['¿Dónde es eso?', '어디 가?', 'どこへ行くの？', 'तुम कहाँ हो?']) assert.equal(isDialogue(line), true, line);
	for (const line of ['', '...', 'Sottotitoli a cura di QTSS', 'Thanks for watching!', 'da filha, '.repeat(40)]) assert.equal(isDialogue(line), false, line);
});

test('plainCaption reads every part of a caption, split by commas', async () => {
	const { plainCaption, sayLine, sayLanguage } = await import('../src/lib/languages.mjs');
	assert.equal(plainCaption(sayLine('es', "It's late.", '¿Dónde es eso?')), "¿Dónde es eso?, It's late., in Spanish");
	assert.equal(plainCaption(sayLanguage('it')), '[speaking Italian], italiano');
});
