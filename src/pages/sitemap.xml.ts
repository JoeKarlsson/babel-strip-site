import type { APIRoute } from 'astro';
import { datasetDate, films } from '../lib/film-index.mjs';
import { filmPath } from '../lib/format.mjs';
import { directorPath, directors, genrePath, genres, languagePath, languages, yearPath, years } from '../lib/groups.mjs';

// Every page meant to be found: the home page, the list of films, the numbers, the method, each film, genre, director, year and language. The 404 is left out (noindex).
export const GET: APIRoute = ({ site }) => {
	const paths = ['/', '/films/', '/numbers/', '/how-it-works/', '/privacy/', '/genres/', '/directors/', '/years/', '/languages/', ...films.map((f) => filmPath(f.slug)), ...genres.map((g) => genrePath(g.slug)), ...directors.map((d) => directorPath(d.slug)), ...years.map((y) => yearPath(y.name)), ...languages.map((l) => languagePath(l.slug))];
	const urls = paths.map((path) => `  <url><loc>${new URL(path, site).href}</loc><lastmod>${datasetDate}</lastmod></url>`).join('\n');
	return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
		headers: { 'Content-Type': 'application/xml' },
	});
};
