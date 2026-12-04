import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isDialogue, parseSrt, soundOnly } from '../src/lib/captions.mjs';

test('parseSrt reads times, splits speakers and drops tags and positioning codes', () => {
	const srt = '1\r\n00:01:02,500 --> 00:01:04,000\r\n{\\an8}<i>Where is that?</i>\r\n- In Canada!\r\n\r\n2\r\n01:00:00,000 --> 01:00:01,250\r\n\r\n';
	assert.deepEqual(parseSrt(srt), [[62.5, 64, 'Where is that? / In Canada!']]);
	assert.equal(parseSrt("1\n00:00:01,000 --> 00:00:02,000\nl don't like whiskey. l'm fine, Lola.\n")[0][2], "I don't like whiskey. I'm fine, Lola.");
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

test('transcriptAgreement: a file at the right shift says what Whisper heard, one at a wrong shift does not', async () => {
	const { transcriptAgreement } = await import('../src/lib/captions.mjs');
	const heard = [[10, 13, 'Where did you put the keys?'], [20, 23, 'In the kitchen drawer, next to the knives.']];
	const right = [[10.2, 12.8, 'Where did you put the keys?'], [20.1, 22.9, 'In the kitchen drawer.']];
	const wrong = [[10.2, 12.8, 'In the kitchen drawer.'], [20.1, 22.9, 'Where did you put the keys?']];
	assert.deepEqual(transcriptAgreement(right, heard), { checked: 2, share: 1 });
	assert.deepEqual(transcriptAgreement(wrong, heard), { checked: 2, share: 0 });
});

test('soundOnly answers fast on a long run of brackets that never closes the line (CodeQL js/redos)', () => {
	const start = performance.now();
	assert.equal(soundOnly(`()${' ()'.repeat(40)} x`), false);
	assert.ok(performance.now() - start < 50, 'took too long: catastrophic backtracking');
	assert.equal(soundOnly(' - (MAN SHOUTING) [door slams] '), true);
});
