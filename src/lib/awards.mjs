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
