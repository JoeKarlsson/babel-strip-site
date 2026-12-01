import { buildFilmIndex } from '../../lib/film-index.mjs';

// Every page but the home page (which carries it inline) fetches this for search, the footer reel and the rankings
export const GET = () => new Response(JSON.stringify(buildFilmIndex()), { headers: { 'Content-Type': 'application/json' } });
