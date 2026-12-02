// The two top prizes a film here can carry: Best Picture (the dataset's `won`) and Cannes's top prize. The Cannes list
// is by hand, from Wikipedia's list of Palme d'Or winners (checked 2026-12-01): every winner 1970-2025 that was also a
// Best Picture nominee, by festival year. Before 1975 the top prize was the Grand Prix.
const CANNES = { tt0066026: 1970, tt0071360: 1974, tt0075314: 1976, tt0078788: 1979, tt0078754: 1980, tt0084335: 1982, tt0091530: 1986, tt0107822: 1993, tt0110912: 1994, tt0117589: 1996, tt0253474: 2002, tt0478304: 2011, tt1602620: 2012, tt6751668: 2019, tt7322224: 2022, tt17009710: 2023, tt28607951: 2024 };

/** A film's prizes as [kind, label]: 'bp' for Best Picture, 'palme' for Cannes */
export function awardsOf(film) {
	const cannes = CANNES[film.id];
	return [
		...(film.won ? [['bp', 'Won Best Picture']] : []),
		...(cannes ? [['palme', cannes < 1975 ? `Cannes Grand Prix, ${cannes}` : `Palme d’Or, ${cannes}`]] : []),
	];
}

const ICONS = {
	bp: '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="#111"/><path d="M10 3.6l1.9 4 4.3.5-3.2 3 .9 4.3L10 13.2l-3.9 2.2.9-4.3-3.2-3 4.3-.5z" fill="#ffd23f"/></svg>',
	// one gold palm frond, the shape of the Palme d'Or trophy
	palme: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 11.3Q10 9.6 12.9 10.4Q8.9 12.1 6 11.3zM6 11.3Q4.5 7.2 2 5.7Q3.4 9.8 6 11.3zM7.3 8.9Q11 7.8 13.3 9.1Q9.5 10.2 7.3 8.9zM7.3 8.9Q6.6 5 4.5 3.5Q5.1 7.4 7.3 8.9zM8.8 6.9Q12.2 6.4 13.8 8Q10.3 8.5 8.8 6.9zM8.8 6.9Q9 3.4 7.3 2Q7.1 5.5 8.8 6.9zM10.6 5.3Q13.6 5.3 14.4 7Q11.4 7 10.6 5.3zM10.6 5.3Q11.5 2.4 10.2 1.1Q9.2 4 10.6 5.3zM12.6 4.1Q15.2 4.5 15.3 6.1Q12.7 5.7 12.6 4.1zM12.6 4.1Q14.1 1.9 13 0.8Q11.5 3 12.6 4.1zM14.9 3.3Q17.1 3.9 16.6 5.1Q14.4 4.6 14.9 3.3zM14.9 3.3Q16.6 1.8 15.6 1Q13.9 2.5 14.9 3.3z" fill="#d9a400" stroke="#111" stroke-width="0.5" stroke-linejoin="round"/><path d="M4 19Q6 4 17 3" fill="none" stroke="#111" stroke-width="1.8" stroke-linecap="round"/><path d="M4 19Q6 4 17 3" fill="none" stroke="#d9a400" stroke-width="0.8" stroke-linecap="round"/></svg>',
};

// the names short enough to sit beside a title in a list or on a card's still; the full label stays in the tooltip
const SHORT = { bp: 'Best Picture', palme: 'Cannes' };

/** A film's prize marks as HTML, for pages and scripts alike: chips with their full labels, or `short` ones */
export const awardsHtml = (awards, short = false) => awards.map(([kind, label]) => short
	? `<span class="award short" title="${label}">${ICONS[kind]}${SHORT[kind]}</span>`
	: `<span class="award">${ICONS[kind]}${label}</span>`).join('');
