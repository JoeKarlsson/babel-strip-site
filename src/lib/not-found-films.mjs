// The 404's films (DECISIONS.md, 2026-12-04): in each era, the two Best Picture winners with the most talk not in
// English, oldest era first, so a lost visitor sees titles they know and all three era colours
import { ERAS } from './format.mjs';

export const notFoundFilms = (films) => ERAS.flatMap(([first, last]) => films
	.filter((f) => f.won && f.year >= first && f.year <= last)
	.sort((a, b) => b.share - a.share)
	.slice(0, 2));
