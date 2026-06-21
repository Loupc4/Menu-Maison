// Import d'une recette depuis l'URL d'une page web.
// On s'appuie sur les données structurées schema.org/Recipe (JSON-LD), présentes
// sur la grande majorité des sites de cuisine (Marmiton, 750g, Cuisine AZ, etc.).

export type ImportedRecipe = {
	title: string;
	description: string | null;
	instructions: string | null;
	sourceUrl: string;
	imageUrl: string | null;
	prepMinutes: number | null;
	cookMinutes: number | null;
	servings: number | null;
	calories: number | null;
	ingredients: { name: string; quantity: string; unit: string }[];
	// Renseignés par l'utilisateur ensuite, pas déduits de la page :
	utensils: { id: string }[];
	tags: { name: string }[];
};

export async function importRecipeFromUrl(rawUrl: string): Promise<ImportedRecipe> {
	const url = normaliseUrl(rawUrl);

	let html: string;
	try {
		const res = await fetch(url, {
			headers: {
				// Un User-Agent réaliste évite que certains sites bloquent la requête.
				'User-Agent':
					'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
				Accept: 'text/html,application/xhtml+xml'
			},
			redirect: 'follow',
			signal: AbortSignal.timeout(15000)
		});
		if (!res.ok) {
			throw new Error(`Le site a répondu une erreur (${res.status}). Réessaie ou saisis à la main.`);
		}
		html = await res.text();
	} catch (e) {
		if (e instanceof Error && e.name === 'TimeoutError') {
			throw new Error('Le site met trop de temps à répondre. Réessaie ou saisis à la main.');
		}
		if (e instanceof Error && e.message.startsWith('Le site')) throw e;
		throw new Error("Impossible d'accéder à ce lien. Vérifie l'adresse ou saisis à la main.");
	}

	const recipeNode = extractRecipeJsonLd(html) ?? extractRecipeByScan(html);
	if (!recipeNode) {
		throw new Error(
			"Aucune recette détectée automatiquement sur cette page. Tu peux la saisir à la main."
		);
	}

	const imported = mapRecipe(recipeNode, url);
	if (!imported.title) {
		throw new Error('Recette détectée mais sans titre exploitable. Saisis-la à la main.');
	}
	return imported;
}

function normaliseUrl(raw: string): string {
	const trimmed = raw.trim();
	const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
	let parsed: URL;
	try {
		parsed = new URL(withProtocol);
	} catch {
		throw new Error("Ce n'est pas un lien valide.");
	}
	if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
		throw new Error('Seuls les liens http(s) sont acceptés.');
	}
	return parsed.toString();
}

// ---------- Extraction du JSON-LD ----------

function extractRecipeJsonLd(html: string): Record<string, unknown> | null {
	const blocks = html.matchAll(
		/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
	);
	for (const block of blocks) {
		let data: unknown;
		try {
			data = JSON.parse(block[1].trim());
		} catch {
			continue; // JSON-LD malformé : on ignore et on tente le suivant
		}
		const found = findRecipe(data);
		if (found) return found;
	}
	return null;
}

// Fallback : certains sites (ex. Marmiton) embarquent l'objet schema.org/Recipe
// en JSON brut, hors d'une balise <script type="application/ld+json">. On cherche
// alors `"@type":"Recipe"` dans le HTML et on extrait l'objet JSON englobant en
// équilibrant les accolades.
function extractRecipeByScan(html: string): Record<string, unknown> | null {
	const re = /"@type"\s*:\s*"Recipe"/g;
	let match: RegExpExecArray | null;
	while ((match = re.exec(html))) {
		let brace = html.lastIndexOf('{', match.index);
		let attempts = 0;
		while (brace >= 0 && attempts < 8) {
			const objStr = readBalancedObject(html, brace);
			if (objStr && brace + objStr.length > match.index) {
				try {
					const found = findRecipe(JSON.parse(objStr));
					if (found) return found;
				} catch {
					// accolade de départ incorrecte : on essaie la précédente
				}
			}
			brace = html.lastIndexOf('{', brace - 1);
			attempts++;
		}
	}
	return null;
}

// Lit l'objet JSON `{...}` à partir de la position d'une accolade ouvrante,
// en tenant compte des chaînes et des échappements.
function readBalancedObject(s: string, start: number): string | null {
	let depth = 0;
	let inString = false;
	let escaped = false;
	for (let i = start; i < s.length; i++) {
		const c = s[i];
		if (inString) {
			if (escaped) escaped = false;
			else if (c === '\\') escaped = true;
			else if (c === '"') inString = false;
		} else if (c === '"') {
			inString = true;
		} else if (c === '{') {
			depth++;
		} else if (c === '}') {
			depth--;
			if (depth === 0) return s.slice(start, i + 1);
		}
	}
	return null;
}

function findRecipe(node: unknown): Record<string, unknown> | null {
	if (!node || typeof node !== 'object') return null;

	if (Array.isArray(node)) {
		for (const item of node) {
			const found = findRecipe(item);
			if (found) return found;
		}
		return null;
	}

	const obj = node as Record<string, unknown>;

	if (obj['@graph']) {
		const found = findRecipe(obj['@graph']);
		if (found) return found;
	}

	const type = obj['@type'];
	const isRecipe =
		type === 'Recipe' || (Array.isArray(type) && type.map(String).includes('Recipe'));
	if (isRecipe) return obj;

	return null;
}

// ---------- Mapping vers notre format ----------

function mapRecipe(r: Record<string, unknown>, sourceUrl: string): ImportedRecipe {
	return {
		title: textOf(r.name),
		description: textOf(r.description) || null,
		instructions: parseInstructions(r.recipeInstructions),
		sourceUrl,
		imageUrl: parseImage(r.image),
		prepMinutes: parseDuration(r.prepTime),
		cookMinutes: parseDuration(r.cookTime),
		servings: parseYield(r.recipeYield),
		calories: parseCalories(r.nutrition),
		ingredients: parseIngredients(r.recipeIngredient),
		utensils: [],
		tags: []
	};
}

function textOf(v: unknown): string {
	if (v == null) return '';
	if (typeof v === 'string') return stripHtml(v);
	if (Array.isArray(v)) return textOf(v[0]);
	if (typeof v === 'object') {
		const val = (v as Record<string, unknown>)['@value'];
		if (typeof val === 'string') return stripHtml(val);
	}
	return '';
}

function parseImage(img: unknown): string | null {
	if (!img) return null;
	if (typeof img === 'string') return img;
	if (Array.isArray(img)) return parseImage(img[0]);
	if (typeof img === 'object') {
		const o = img as Record<string, unknown>;
		const u = o.url ?? o.contentUrl;
		return typeof u === 'string' ? u : null;
	}
	return null;
}

function parseDuration(d: unknown): number | null {
	if (typeof d !== 'string') return null;
	const m = d.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:\d+S)?)?$/);
	if (!m) return null;
	const total = Number(m[1] || 0) * 1440 + Number(m[2] || 0) * 60 + Number(m[3] || 0);
	return total > 0 ? total : null;
}

function parseCalories(nutrition: unknown): number | null {
	if (!nutrition || typeof nutrition !== 'object') return null;
	const cal = (nutrition as Record<string, unknown>).calories;
	if (cal == null) return null;
	const m = String(cal).match(/\d+/);
	return m ? Number(m[0]) : null;
}

function parseYield(y: unknown): number | null {
	let value = y;
	if (Array.isArray(value)) value = value[0];
	if (typeof value === 'number') return value > 0 ? Math.round(value) : null;
	if (typeof value === 'string') {
		const m = value.match(/\d+/);
		if (m) return Number(m[0]);
	}
	return null;
}

function parseIngredients(ing: unknown): { name: string; quantity: string; unit: string }[] {
	let list: unknown[] = [];
	if (Array.isArray(ing)) list = ing;
	else if (typeof ing === 'string') list = [ing];

	return list
		.map((x) => (typeof x === 'string' ? x : ((x as Record<string, unknown>)?.name ?? '')))
		.map((s) => stripHtml(String(s)))
		.filter(Boolean)
		.map((name) => ({ name, quantity: '', unit: '' }));
}

function parseInstructions(instr: unknown): string | null {
	if (!instr) return null;
	if (typeof instr === 'string') return stripHtml(instr) || null;

	if (Array.isArray(instr)) {
		const steps: string[] = [];
		for (const item of instr) {
			if (typeof item === 'string') {
				steps.push(stripHtml(item));
			} else if (item && typeof item === 'object') {
				const o = item as Record<string, unknown>;
				if (o['@type'] === 'HowToSection' && Array.isArray(o.itemListElement)) {
					for (const sub of o.itemListElement) {
						const t = typeof sub === 'string' ? sub : (sub as Record<string, unknown>)?.text;
						if (t) steps.push(stripHtml(String(t)));
					}
				} else if (o.text) {
					steps.push(stripHtml(String(o.text)));
				}
			}
		}
		const cleaned = steps.filter(Boolean);
		return cleaned.length ? cleaned.join('\n') : null;
	}

	return null;
}

function stripHtml(s: string): string {
	return decodeEntities(s.replace(/<[^>]+>/g, ' '))
		.replace(/\s+/g, ' ')
		.trim();
}

function decodeEntities(s: string): string {
	return s
		.replace(/&#x([0-9a-fA-F]+);/g, (_, h) => fromCodePoint(parseInt(h, 16)))
		.replace(/&#(\d+);/g, (_, d) => fromCodePoint(parseInt(d, 10)))
		.replace(/&nbsp;/gi, ' ')
		.replace(/&quot;/gi, '"')
		.replace(/&apos;/gi, "'")
		.replace(/&lt;/gi, '<')
		.replace(/&gt;/gi, '>')
		.replace(/&amp;/gi, '&');
}

function fromCodePoint(cp: number): string {
	try {
		return Number.isFinite(cp) ? String.fromCodePoint(cp) : '';
	} catch {
		return '';
	}
}
