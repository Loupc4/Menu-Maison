import { sql } from 'drizzle-orm';
import { integer, sqliteTable, text, primaryKey } from 'drizzle-orm/sqlite-core';

// ---------- Auth ----------

export const user = sqliteTable('user', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	email: text('email').notNull().unique(),
	name: text('name').notNull(),
	passwordHash: text('password_hash').notNull(),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

export const session = sqliteTable('session', {
	id: text('id').primaryKey(),
	userId: text('user_id')
		.notNull()
		.references(() => user.id, { onDelete: 'cascade' }),
	expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull()
});

// ---------- Utensils (ustensiles / appareils de cuisine) ----------

export const utensil = sqliteTable('utensil', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull().unique(),
	icon: text('icon').notNull().default('🍴'),
	owned: integer('owned', { mode: 'boolean' }).notNull().default(true),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

// ---------- Tags ----------

export const tag = sqliteTable('tag', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull().unique()
});

// ---------- Recipes ----------

export const recipe = sqliteTable('recipe', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	title: text('title').notNull(),
	description: text('description'),
	instructions: text('instructions'),
	sourceUrl: text('source_url'),
	imageUrl: text('image_url'),
	prepMinutes: integer('prep_minutes'),
	cookMinutes: integer('cook_minutes'),
	servings: integer('servings'),
	calories: integer('calories'), // kcal par portion, si connu

	createdBy: text('created_by').references(() => user.id, { onDelete: 'set null' }),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`),
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

export const recipeIngredient = sqliteTable('recipe_ingredient', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	recipeId: text('recipe_id')
		.notNull()
		.references(() => recipe.id, { onDelete: 'cascade' }),
	name: text('name').notNull(),
	quantity: text('quantity'),
	unit: text('unit'),
	position: integer('position').notNull().default(0)
});

export const recipeUtensil = sqliteTable(
	'recipe_utensil',
	{
		recipeId: text('recipe_id')
			.notNull()
			.references(() => recipe.id, { onDelete: 'cascade' }),
		utensilId: text('utensil_id')
			.notNull()
			.references(() => utensil.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.recipeId, t.utensilId] })]
);

export const recipeTag = sqliteTable(
	'recipe_tag',
	{
		recipeId: text('recipe_id')
			.notNull()
			.references(() => recipe.id, { onDelete: 'cascade' }),
		tagId: text('tag_id')
			.notNull()
			.references(() => tag.id, { onDelete: 'cascade' })
	},
	(t) => [primaryKey({ columns: [t.recipeId, t.tagId] })]
);

// ---------- Meal planning (EDT) ----------

export const mealSlotEnum = ['midi', 'soir'] as const;
export type MealSlot = (typeof mealSlotEnum)[number];

export const mealPlan = sqliteTable('meal_plan', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	date: text('date').notNull(), // YYYY-MM-DD
	slot: text('slot', { enum: mealSlotEnum }).notNull(),
	recipeId: text('recipe_id').references(() => recipe.id, { onDelete: 'set null' }),
	note: text('note'),
	isExternal: integer('is_external', { mode: 'boolean' }).notNull().default(false), // repas extérieur (resto, etc.)
	cookedAt: integer('cooked_at', { mode: 'timestamp' }), // renseigné quand le repas a été cuisiné
	assignedTo: text('assigned_to').references(() => user.id, { onDelete: 'set null' }),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

// Indicateurs par jour : jour où on cuisine, jour où on fait les courses
export const dayPlan = sqliteTable('day_plan', {
	date: text('date').primaryKey(), // YYYY-MM-DD
	isCookingDay: integer('is_cooking_day', { mode: 'boolean' }).notNull().default(false),
	isShoppingDay: integer('is_shopping_day', { mode: 'boolean' }).notNull().default(false)
});

// ---------- Shopping list (courses) ----------

export const shoppingItem = sqliteTable('shopping_item', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull(),
	quantity: text('quantity'),
	unit: text('unit'),
	category: text('category'),
	checked: integer('checked', { mode: 'boolean' }).notNull().default(false),
	source: text('source', { enum: ['manual', 'auto'] })
		.notNull()
		.default('manual'),
	mealPlanId: text('meal_plan_id').references(() => mealPlan.id, { onDelete: 'set null' }),
	createdAt: integer('created_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});

// ---------- Pantry / stock (réserve) ----------

export const pantryItem = sqliteTable('pantry_item', {
	id: text('id')
		.primaryKey()
		.$defaultFn(() => crypto.randomUUID()),
	name: text('name').notNull(),
	quantity: text('quantity'),
	unit: text('unit'),
	category: text('category'),
	location: text('location'), // Frigo, Placard, Cellier, Congélateur…
	expiresAt: text('expires_at'), // YYYY-MM-DD, optional
	updatedAt: integer('updated_at', { mode: 'timestamp' })
		.notNull()
		.default(sql`(unixepoch())`)
});
