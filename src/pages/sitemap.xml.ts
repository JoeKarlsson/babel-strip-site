import type { APIRoute } from 'astro';
import { datasetDate, films } from '../lib/film-index.mjs';
import { filmPath } from '../lib/format.mjs';

// Every page meant to be found: the home page, the list of films, the method and each film. The 404 is left out (noindex).
export const GET: APIRoute = ({ site }) => {
	const paths = ['/', '/films/', '/how-it-works/', '/privacy/', ...films.map((f) => filmPath(f.slug))];
	const urls = paths.map((path) => `  <url><loc>${new URL(path, site).href}</loc><lastmod>${datasetDate}</lastmod></url>`).join('\n');
	return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`, {
		headers: { 'Content-Type': 'application/xml' },
	});
};
