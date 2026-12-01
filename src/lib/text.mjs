// Small text helpers shared by the data build and the pages.

/** "Freddy vs. Jason", 2003 -> "freddy-vs-jason-2003" */
export function slugify(title, year) {
	const base = String(title).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase()
		.replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
	return year ? `${base}-${year}` : base;
}

/** RFC 4180 CSV (quoted fields, doubled quotes, newlines inside quotes) -> an array of objects keyed by the header row. */
export function parseCsv(text) {
	const rows = [];
	let row = [], field = '', quoted = false;
	for (let i = 0; i < text.length; i++) {
		const ch = text[i];
		if (quoted) {
			if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
			else if (ch === '"') quoted = false;
			else field += ch;
		} else if (ch === '"') quoted = true;
		else if (ch === ',') { row.push(field); field = ''; }
		else if (ch === '\n' || ch === '\r') {
			if (ch === '\r' && text[i + 1] === '\n') i++;
			row.push(field); field = '';
			if (row.length > 1 || row[0] !== '') rows.push(row);
			row = [];
		} else field += ch;
	}
	if (field !== '' || row.length) { row.push(field); rows.push(row); }
	const [header, ...body] = rows;
	return body.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ''])));
}
