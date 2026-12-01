# Babel Strip

Which language is spoken in every Best Picture nominee since 1970, minute by minute, heard from the audio. Each film becomes a strip: one block per minute, black where someone speaks another language, white where they speak English.

The data is the public [babel-strip-data](https://github.com/JoeKarlsson/babel-strip-data) repo.

## Quick start

Needs Node 22.23 or later and npm 12.

```sh
git clone git@github.com:JoeKarlsson/babel-strip-site.git
cd babel-strip-site
npm install
npm run data       # the pinned dataset into src/data/generated/, and the film stills into public/stills/
npm run dev:url    # prints the dev server's URL, starting one if this checkout has none
```

`npm run data` clones babel-strip-data at the pinned commit into `.data/`, then copies each film's still from TMDB once (kept in `.cache/tmdb/`) and writes the sizes the site serves itself. With a checkout of babel-strip-data already at the pinned commit: `BABEL_DATA_DIR=../babel-strip-data npm run data`.

The frames (one a minute, 25 films) in `public/frames/` and the films' own English subtitles (one line a minute of what's spoken in another language, 16 films) in `src/data/captions/` come from the media kept by the measuring repo, which isn't public, so they're committed. To rebuild them after `npm run data`: `BABEL_MEDIA_DIR=../babel-strip/media/kept npm run media`. The original-language line over each subtitle comes from `originals.json` beside each film's audio, written on the GPU worker by babel-strip's `scripts/originals.py`; only lines Whisper was confident in are shown.

Astro 7 runs its dev and preview servers in the background, each on the first free port, so several projects and sessions can run at once. `npm run dev:url` finds this checkout's server, or starts one, and refuses a server on a nearby port that belongs to another checkout. Stop it with `npx astro dev stop`. For the built site: `npm run build`, then `npx astro preview` (it prints its URL; `npx astro preview stop` stops it).

## Development

```sh
npm test             # the data rules, the 404's guess, and every built page (metadata, sitemap, links, stills)
npm run build        # dist/
npm run e2e          # Playwright on the built site: desktop, Pixel, iPhone, with axe; 320 px and 2560 px
npm run lighthouse   # mobile, every category 90 or above, LCP, CLS and TBT budgets
npm run check-links  # every outside link in dist/
npm run og           # public/og.jpg, the link preview, from the built home page
npm run icons        # the PNG icons from public/favicon.svg
```

`data-source.json` pins the dataset commit. To move to a newer dataset, update the pin and run `npm run data`: it fails if any film's share differs from that commit's `analysis/shares.csv`, so the site always says what the published data says.

Every push runs the checks in `.github/workflows/site.yml`. The site will live at https://babel.joekarlsson.com and isn't deployed yet; `robots.txt` keeps crawlers out until launch.

## Credits

Stills come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

The code is [MIT](LICENSE), as is the babel-strip-data dataset.
