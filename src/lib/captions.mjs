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
		const body = (text.some((l) => /^-\s*/.test(l)) ? text.map((l) => l.replace(/^-\s*/, '')).join(' / ') : text.join(' ')).replace(/\s+/g, ' ').trim();
		return body ? [[seconds(a), seconds(b.trim().slice(0, 12)), body]] : [];
	});
}

/** A cue that only describes sound, "(SPEAKING ARABIC)" or "[announcer speaking Japanese]", isn't a translation */
export const soundOnly = (text) => /^(-?\s*[([][^)\]]*[)\]]\s*)+$/.test(text);

// phrases Whisper writes into quiet or unclear clips, learned from subtitled video: credits and sign-offs, not dialogue
const WHISPER_FILLER = /subt[ií]tul|sottotitol|untertitel|amara\.org|subscri|abonn|thank(s| you) for watching|grazie per la visione|gracias por ver|merci d'avoir regard|ご視聴|字幕/i;
// Whisper's own test for a decoding loop ("da filha, da filha, ..."): text that zlib shrinks more than 2.4 times
const looped = (text) => { const bytes = Buffer.from(text); return bytes.length / deflateSync(bytes).length > 2.4; };
/** A transcript line worth showing: it has letters, isn't Whisper's filler and isn't one phrase on repeat. \p{L} with the u flag: \W would count Korean, Japanese, Chinese and Hindi letters as no letters at all */
export const isDialogue = (text) => Boolean(text) && /\p{L}/u.test(text) && !WHISPER_FILLER.test(text) && !looped(text);
