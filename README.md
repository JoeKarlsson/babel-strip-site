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

The frames (one a minute, 25 films) in `public/frames/` and the films' own English subtitles (one line a minute of what's spoken in another language, 16 films) in `src/data/captions/` come from the media kept by the measuring repo, which isn't public, so they're committed. To rebuild them after `npm run data`: `BABEL_MEDIA_DIR=../babel-strip/media/kept npm run media`. The original-language line over each subtitle comes from `originals.json` beside each film's audio, written by babel-strip's `scripts/originals.py`; only lines Whisper was confident in are shown.

Astro 7 runs its dev and preview servers in the background, each on the first free port, so several projects and sessions can run at once. `npm run dev:url` finds this checkout's server, or starts one, and refuses a server on a nearby port that belongs to another checkout. Stop it with `npx astro dev stop`. For the built site: `npm run build`, then `npx astro preview` (it prints its URL; `npx astro preview stop` stops it).

## Development

```sh
npm test             # the data rules, the 404's guess, and every built page (metadata, sitemap, links, stills)
npm run build        # dist/, then every page's link-preview card in dist/share/
npm run e2e          # Playwright on the built site: desktop, Pixel, iPhone, with axe; 320 px and 2560 px
npm run lighthouse   # mobile, every category 90 or above, LCP, CLS and TBT budgets
npm run check-links  # every outside link in dist/
npm run icons        # the PNG icons from public/favicon.svg
```

`data-source.json` pins the dataset commit. To move to a newer dataset, update the pin and run `npm run data`: it fails if any film's share differs from that commit's `analysis/shares.csv`, so the site always says what the published data says.

Every push runs the checks in `.github/workflows/site.yml`, and a push to main that passes them deploys the site to GitHub Pages at https://babel.joekarlsson.com.

A layout test that something fits (one row, one line) needs about 5% spare width when it passes on a Mac: Chrome on Linux, which CI and Android phones run, draws the site's font about 5% wider. Before such a change goes to main, run the checks on its branch (`gh workflow run site.yml --ref <branch>`; only main deploys). A failed end-to-end run keeps its traces and snapshots as the `e2e-results` artifact for 7 days.

## Launch

Only on Joe's go. From the pre-launch reviews (security, agent readiness, web standards, performance), in order:

In the repo, one commit:
- [x] `public/robots.txt` becomes `User-agent: *`, `Allow: /` and the `Sitemap:` line, with both pre-launch comments gone.
- [x] `lighthouserc.json` stops skipping `is-crawlable`, and the matching comment in `.github/workflows/site.yml` goes.
- [x] `.github/workflows/site.yml` gets its GitHub Pages deploy job, and the "no deploy job" comment at its top goes.
- [x] The repo goes public. That publishes the committed frames and subtitle excerpts too, which DECISIONS.md allows.
- [x] GitHub Pages builds from Actions with the custom domain: `gh api -X POST repos/JoeKarlsson/babel-strip-site/pages -f build_type=workflow`, then `gh api -X PUT repos/JoeKarlsson/babel-strip-site/pages -f cname=babel.joekarlsson.com`, and Enforce HTTPS once the certificate is issued. Then merge the `launch` branch: its first deploy is the launch.

In Cloudflare (the joekarlsson.com zone), before DNS points at Pages:
- [x] Security > Bots: Bot Fight Mode, "Block AI bots" and AI Crawl Control don't block search or AI crawlers, and Managed robots.txt is off, so it doesn't add Disallow lines to ours.
- [x] The zone's HSTS setting sends `Strict-Transport-Security` (with `includeSubDomains`) and `X-Content-Type-Options: nosniff` on every proxied host; the Response Header Transform Rule "babel.joekarlsson.com security headers" adds `Referrer-Policy: strict-origin-when-cross-origin` and `Content-Security-Policy: frame-ancestors 'self' https://www.joekarlsson.com https://joekarlsson.com` (a meta CSP can't carry `frame-ancestors`), so only the project page at joekarlsson.com/work/babel-strip/ can embed the site (2026-12-04; it was `'none'`).
- [x] `babel.joekarlsson.com` is a proxied CNAME to Pages, with Always Use HTTPS on.
- [x] GitHub Pages sends `max-age=600` on every file and can't be configured, so two more Response Header Transform Rules set caching: "babel.joekarlsson.com security headers" also sets `Cache-Control: no-cache` (HTML and unhashed files revalidate; Cloudflare strips the HTML ETag, so they revalidate on Last-Modified), and "babel.joekarlsson.com /_astro/ immutable cache", ordered after it, sets `public, max-age=31536000, immutable` on `/_astro/`.

On the live site, after the first deploy:
- [x] `curl -sSIL https://babel.joekarlsson.com/` shows those headers, and `http://` redirects to `https://`.
- [x] `/.git/HEAD`, `/.env` and a random path like `/zz-nope/` never serve content: the random path gets the 404 page, and Cloudflare's managed rules answer the first two with a 403 before they reach Pages.
- [x] `curl -sI --compressed` on the home page, a file in `/_astro/`, a font, a still, a frame and `/data/films.json`: text is Brotli or gzip, `/_astro/` is cached as immutable for a year, HTML is `no-cache` with an ETag (never `no-store`), the unhashed files revalidate, and the protocol is HTTP/2 or newer. Note five TTFB readings (2026-12-02: 214, 176, 157, 155, 110 ms).
- [ ] Load and scroll `/genres/drama/` once on a real iPhone (322 stills; Playwright's WebKit can't show a tab's memory limit).
- [x] `/films/babel-2006` (no slash) redirects with a 301 to `/films/babel-2006/`.
- [x] Purge Cloudflare's cache for `/robots.txt`, then `curl -sI -A 'OAI-SearchBot/1.3'`, `Claude-SearchBot`, `PerplexityBot` and `ChatGPT-User` each get a 200, the same as a browser.
- [x] Search Console: the `joekarlsson.com` Domain property covers the subdomain; `https://babel.joekarlsson.com/sitemap.xml` is submitted (469 pages found). `babel.joekarlsson.com` is in Plausible and records visits.
- [x] Bing Webmaster Tools: babel.joekarlsson.com is verified by a DNS-only CNAME (`0dee57a3….babel` to verify.bing.com, keep it) and https://babel.joekarlsson.com/sitemap.xml is submitted.

## Credits

Stills come from [TMDB](https://www.themoviedb.org/). This product uses the TMDB API but is not endorsed or certified by TMDB.

## License

The code is [MIT](LICENSE), as is the babel-strip-data dataset.
