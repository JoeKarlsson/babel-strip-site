// schema.org JSON-LD for the pages that list films or groups; Base.astro adds the @context
import { filmPath } from './format.mjs';

export const website = (site) => ({ '@type': 'WebSite', name: 'Babel Strip', url: site.href });

/** A page listing films or groups: items are { name, path } in the page's order */
export const collectionPage = (site, path, name, description, items) => ({
	'@type': 'CollectionPage',
	name,
	description,
	url: new URL(path, site).href,
	isPartOf: website(site),
	mainEntity: {
		'@type': 'ItemList',
		numberOfItems: items.length,
		itemListElement: items.map((item, i) => ({ '@type': 'ListItem', position: i + 1, name: item.name, url: new URL(item.path, site).href })),
	},
});

/** A group page's films as collectionPage items */
export const filmItems = (films) => films.map((f) => ({ name: `${f.title} (${f.year})`, path: filmPath(f.slug) }));
