import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import Database from 'better-sqlite3';
import * as schema from './schema';
import { env } from '$env/dynamic/private';

type DB = BetterSQLite3Database<typeof schema>;

const DEFAULT_UTENSILS: Array<{ name: string; icon: string }> = [
	{ name: 'Air Fryer', icon: '🍟' },
	{ name: 'Thermomix TM7', icon: '🌀' },
	{ name: 'Four', icon: '♨️' },
	{ name: 'Plaque de cuisson', icon: '🍳' },
	{ name: 'Micro-ondes', icon: '📡' },
	{ name: 'Cocotte-minute', icon: '🍲' },
	{ name: 'Robot pâtissier', icon: '🥣' },
	{ name: 'Mixeur plongeant', icon: '🔪' },
	{ name: 'Blender', icon: '🧃' },
	{ name: 'Grille-pain', icon: '🍞' },
	{ name: 'Barbecue', icon: '🔥' },
	{ name: 'Wok', icon: '🥘' }
];

let _db: DB | null = null;

// Connexion paresseuse : on n'ouvre la base (et on ne lance migrations + seed)
// qu'à la première utilisation réelle, pas à l'import du module. Sinon l'étape
// d'analyse de `vite build` (qui importe les modules serveur) planterait faute
// de DATABASE_URL.
function init(): DB {
	if (!env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

	const client = new Database(env.DATABASE_URL);
	client.pragma('journal_mode = WAL');
	client.pragma('foreign_keys = ON');

	const instance = drizzle(client, { schema });
	migrate(instance, { migrationsFolder: 'drizzle' });

	const utensilCount = client.prepare('SELECT COUNT(*) as count FROM utensil').get() as {
		count: number;
	};
	if (utensilCount.count === 0) {
		const insertUtensil = client.prepare(
			'INSERT INTO utensil (id, name, icon, owned, created_at) VALUES (?, ?, ?, 1, unixepoch())'
		);
		for (const u of DEFAULT_UTENSILS) {
			insertUtensil.run(crypto.randomUUID(), u.name, u.icon);
		}
	}

	return instance;
}

export const db = new Proxy({} as DB, {
	get(_target, prop, receiver) {
		if (!_db) _db = init();
		const value = Reflect.get(_db, prop, receiver);
		return typeof value === 'function' ? value.bind(_db) : value;
	}
});
