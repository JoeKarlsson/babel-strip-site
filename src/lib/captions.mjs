// Reading a film's own subtitle file, for scripts/build-media.mjs.
import { deflateSync } from 'node:zlib';

/** SRT -> [[start, end, text]] in seconds: tags and positioning codes dropped, a cue's lines joined, speakers split by ' / ' */
export function parseSrt(text) {
	const seconds = (stamp) => { const [h, m, s] = stamp.trim().replace(',', '.').split(':'); return +h * 3600 + +m * 60 + +s; };
	return text.replace(/\r/g, '').split(/\n\n+/).flatMap((block) => {
		const lines = block.trim().split('\n'), at = lines.findIndex((l) => l.includes('-->'));
		if (at < 0) return [];
		const [a, b] = lines[at].split('-->');
		const text = lines.slice(at + 1).map((l) => l.replace(/<[^>]+>|\{\\[^}]*\}/g, '').trim()).filter(Boolean);
		// two speakers in one cue are marked with leading dashes: shown as "Mom. / Yeah?", not "- Mom. - Yeah?"
		const body = (text.some((l) => /^-\s*/.test(l)) ? text.map((l) => l.replace(/^-\s*/, '')).join(' / ') : text.join(' ')).replace(/\s+/g, ' ').trim()
			// subtitles read off a disc's images by OCR write a capital I as a lowercase l: "l don't", "l'm"
			.replace(/\bl(?= |'(m|ll|d|ve)\b)/g, 'I');
		return body ? [[seconds(a), seconds(b.trim().slice(0, 12)), body]] : [];
	});
}

/** A cue that only describes sound, "(SPEAKING ARABIC)" or "[announcer speaking Japanese]", isn't a translation */
// one \s* between bracket groups (not one on each side) keeps the match linear: no catastrophic backtracking
export const soundOnly = (text) => /^(?:\s*(?:-\s*)?[([][^)\]]*[)\]])+\s*$/.test(text);

// phrases Whisper writes into quiet or unclear clips, learned from subtitled video: credits and sign-offs, not dialogue
const WHISPER_FILLER = /subt[ií]tul|sottotitol|untertitel|amara\.org|subscri|abonn|thank(s| you) for watching|grazie per la visione|gracias por ver|merci d'avoir regard|ご視聴|字幕/i;
// Whisper's own test for a decoding loop ("da filha, da filha, ..."): text that zlib shrinks more than 2.4 times
const looped = (text) => { const bytes = Buffer.from(text); return bytes.length / deflateSync(bytes).length > 2.4; };
/** A transcript line worth showing: it has letters, isn't Whisper's filler and isn't one phrase on repeat. \p{L} with the u flag: \W would count Korean, Japanese, Chinese and Hindi letters as no letters at all */
export const isDialogue = (text) => Boolean(text) && /\p{L}/u.test(text) && !WHISPER_FILLER.test(text) && !looped(text);

const wordsOf = (text) => new Set(text.toLowerCase().match(/\p{L}{3,}/gu) ?? []);
/** How well a downloaded English subtitle file says what Whisper heard in the film's English windows ([start, end,
 * transcript]), once lined up: of its cues that sit on one and have two words or more, the share sharing half their
 * words with it. A file lined up at the wrong shift still lands on speech, but not on the same words */
export function transcriptAgreement(cues, englishWindows) {
	let checked = 0, agreeing = 0;
	for (const [a, b, text] of cues) {
		const window = englishWindows.find(([c, d]) => Math.min(b, d) - Math.max(a, c) >= (b - a) / 2), said = wordsOf(text);
		if (!window || said.size < 2) continue;
		checked++;
		const heard = wordsOf(window[2]);
		if ([...said].filter((w) => heard.has(w)).length >= said.size / 2) agreeing++;
	}
	return { checked, share: checked ? agreeing / checked : 0 };
}
