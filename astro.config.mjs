// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
	site: 'https://babel.joekarlsson.com',
	trailingSlash: 'always',
	// a film page's HTML is fetched while the pointer rests on its link, so the click opens it at once
	prefetch: { defaultStrategy: 'hover', prefetchAll: true },
	build: {
		format: 'directory',
		// Every stylesheet is a hashed file, so the CSP can allow styles from 'self' without 'unsafe-inline'
		inlineStylesheets: 'never',
	},
	// Small scripts would otherwise be inlined into the page, which the CSP (script-src 'self') blocks
	vite: { build: { assetsInlineLimit: 0 } },
	// Off for the Playwright run: the toolbar adds its own headings and buttons
	devToolbar: { enabled: process.env.ASTRO_E2E !== '1' },
});
