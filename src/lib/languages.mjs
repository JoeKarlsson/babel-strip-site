import { escapeHtml } from './format.mjs';
// Language names for the codes in the data: ISO 639-1 codes, plus 'other:<name>' for languages without one
// and 'other:by-ear' for speech a listener heard as not English without naming it.
export const LANG = { it: ['Italian', 'italiano'], fr: ['French', 'français'], pt: ['Portuguese', 'português'], ko: ['Korean', '한국어'], de: ['German', 'Deutsch'], es: ['Spanish', 'español'], ja: ['Japanese', '日本語'], sv: ['Swedish', 'svenska'], zh: ['Mandarin', '中文'], ru: ['Russian', 'русский'], no: ['Norwegian', 'norsk'], ar: ['Arabic', 'العربية'], hi: ['Hindi', 'हिन्दी'], so: ['Somali', 'Soomaali'], hu: ['Hungarian', 'magyar'], la: ['Latin', 'Latina'], fa: ['Persian', 'فارسی'], he: ['Hebrew', 'עברית'], tr: ['Turkish', 'Türkçe'], da: ['Danish', 'dansk'], km: ['Khmer', 'ខ្មែរ'], yi: ['Yiddish', 'ייִדיש'], hy: ['Armenian', 'Հայերեն'], sw: ['Swahili', 'Kiswahili'], ta: ['Tamil', 'தமிழ்'], tl: ['Tagalog', 'Tagalog'], pl: ['Polish', 'polski'], bn: ['Bengali', 'বাংলা'], vi: ['Vietnamese', 'Tiếng Việt'], id: ['Indonesian', 'Bahasa Indonesia'], el: ['Greek', 'Ελληνικά'], nl: ['Dutch', 'Nederlands'], mi: ['Maori', 'te reo Māori'], ms: ['Malay', 'Bahasa Melayu'], co: ['Corsican', 'corsu'], sk: ['Slovak', 'slovenčina'], uk: ['Ukrainian', 'українська'], cs: ['Czech', 'čeština'], zu: ['Zulu', 'isiZulu'], xh: ['Xhosa', 'isiXhosa'], ro: ['Romanian', 'română'], ur: ['Urdu', 'اردو'], fi: ['Finnish', 'suomi'], kn: ['Kannada', 'ಕನ್ನಡ'], qu: ['Quechua', 'Runasimi'], ny: ['Chichewa', 'Chichewa'], sc: ['Sardinian', 'sardu'], ab: ['Abkhaz', 'аԥсуа'], yue: ['Cantonese', '粵語'], ne: ['Nepali', 'नेपाली'], af: ['Afrikaans', 'Afrikaans'], ps: ['Pashto', 'پښتو'], bs: ['Bosnian', 'bosanski'] };

/** 'it' -> 'Italian'; 'other:sicilian' -> 'Sicilian'; 'other:by-ear' -> 'Not English (by ear)' */
export const langName = (code) => LANG[code]?.[0] || (code === 'other:by-ear' ? 'Not English (by ear)' : code.startsWith('other:') ? code.slice(6).replace(/^./, (s) => s.toUpperCase()) : code);

/** The language's name for itself: 'it' -> 'italiano'; the English name where there is none */
export const ownName = (code) => LANG[code]?.[1] || langName(code);

/** A burned-in caption for a moment: '[in English]', '[no dialogue]', or '[speaking Italian]' with its own name under it */
export function sayLanguage(code, withOwnName = true) {
	if (code === 'en') return '[in English]';
	if (!code) return '[no dialogue]';
	// a listener heard another language without being able to name it
	if (code === 'other:by-ear') return '[speaking another language]';
	const name = langName(code), own = ownName(code);
	return `[speaking ${escapeHtml(name)}]${withOwnName && own !== name ? `<small lang="${escapeHtml(code)}">${escapeHtml(own)}</small>` : ''}`;
}

/** A burned-in caption's HTML as plain text for a screen reader: each part split by a comma, entities read as text */
export const plainCaption = (html) => html.replace(/<\/?small[^>]*>/g, ', ').replace(/<[^>]+>/g, '')
	.replace(/&(amp|lt|gt|quot|#39);/g, (_, e) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[e])
	.split(', ').map((part) => part.trim()).filter(Boolean).join(', ');

/** A line from the film's own English subtitles, with what was said in that language over it and the language under it */
export const sayLine = (code, text, original) => `${original ? `<small class="orig" lang="${escapeHtml(code)}">${escapeHtml(original)}</small>` : ''}${escapeHtml(text)}<small>in ${escapeHtml(langName(code))}</small>`;
