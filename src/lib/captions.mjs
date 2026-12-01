// Reading a film's own subtitle file, for scripts/build-media.mjs.

/** SRT -> [[start, end, text]] in seconds: tags and positioning codes dropped, a cue's lines joined */
export function parseSrt(text) {
	const seconds = (stamp) => { const [h, m, s] = stamp.trim().replace(',', '.').split(':'); return +h * 3600 + +m * 60 + +s; };
	return text.replace(/\r/g, '').split(/\n\n+/).flatMap((block) => {
		const lines = block.trim().split('\n'), at = lines.findIndex((l) => l.includes('-->'));
		if (at < 0) return [];
		const [a, b] = lines[at].split('-->');
		const body = lines.slice(at + 1).join(' ').replace(/<[^>]+>|\{\\[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
		return body ? [[seconds(a), seconds(b.trim().slice(0, 12)), body]] : [];
	});
}

/** A cue that only describes sound, "(SPEAKING ARABIC)" or "[announcer speaking Japanese]", isn't a translation */
export const soundOnly = (text) => /^(-?\s*[([][^)\]]*[)\]]\s*)+$/.test(text);
