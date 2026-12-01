// Reading a film's own subtitle file, for scripts/build-media.mjs.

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
