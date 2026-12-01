// Plausible, self-hosted as on Joe's other sites: no cookies, no personal data, bots and headless browsers skipped.
// Also reports 404s and the first script error on each page as events, so broken links and crashes show up.
import { isExtensionNoise } from '../lib/error-noise.mjs';

const isBot = navigator.webdriver || /bot|crawl|spider|scrape|headless|lighthouse/i.test(navigator.userAgent) || !navigator.languages?.length;

if (!isBot) {
	// Queue events until the script arrives
	const queue = window.plausible ?? ((...args) => (queue.q = queue.q ?? []).push(args));
	window.plausible = queue;

	const script = document.createElement('script');
	script.defer = true;
	script.dataset.domain = 'babel.joekarlsson.com';
	script.src = 'https://plausible.joekarlsson.io/js/script.tagged-events.outbound-links.js';
	document.head.appendChild(script);

	if (document.body.dataset.notFound) queue('404', { props: { path: location.pathname + location.hash } });

	// Only the first error per page: one crash can throw on every frame
	let reported = false;
	const report = (message, source, where) => {
		if (reported || isExtensionNoise(message, where, [])) return;
		reported = true;
		// window.plausible, not the queue: once the script loads it takes over window.plausible and
		// never reads the queue again, so an error after load would be lost
		window.plausible?.('JS Error', { props: { message: String(message).slice(0, 200), source, path: location.pathname } });
	};
	addEventListener('error', (e) => report(e.message, `${e.filename}:${e.lineno}`, `${e.filename} ${e.error?.stack ?? ''}`));
	addEventListener('unhandledrejection', (e) => report(e.reason instanceof Error ? e.reason.message : e.reason, 'promise', e.reason instanceof Error ? (e.reason.stack ?? '') : ''));
}
