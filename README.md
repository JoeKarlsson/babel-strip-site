# Babel Strip

Which language is spoken in every Best Picture nominee since 1970, minute by minute, heard from the audio. Each film becomes a strip: one block per minute, black where someone speaks another language, white where they speak English.

The data is the public [babel-strip-data](https://github.com/JoeKarlsson/babel-strip-data) repo.

## Quick start

Needs Node 22.23 or later and npm 12.

```sh
git clone git@github.com:JoeKarlsson/babel-strip-site.git
cd babel-strip-site
npm install
npm run data     # clones babel-strip-data at the pinned commit into .data/ and builds src/data/generated/
npm run dev      # http://localhost:4321
```

With a checkout of babel-strip-data already at the pinned commit: `BABEL_DATA_DIR=../babel-strip-data npm run data`.

## Development

```sh
npm test         # the data rules (folding, minute strips, CSV) and the built pages
npm run build    # dist/
npm run e2e      # Playwright on the built site: desktop, Pixel, iPhone, with axe
npm run lighthouse
```

`data-source.json` pins the dataset commit. To move to a newer dataset, update the pin and run `npm run data`: it fails if any film's share differs from that commit's `analysis/shares.csv`, so the site always says what the published data says.

Every push runs the checks in `.github/workflows/site.yml`. The site isn't deployed yet.

## Credits

Stills come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

The code is [MIT](LICENSE), as is the babel-strip-data dataset.
