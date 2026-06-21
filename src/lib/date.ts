const DAY_MS = 24 * 60 * 60 * 1000;

export function toISODate(d: Date): string {
	return d.toISOString().slice(0, 10);
}

export function parseISODate(s: string): Date {
	const [y, m, d] = s.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d));
}

export function addDays(s: string, n: number): string {
	return toISODate(new Date(parseISODate(s).getTime() + n * DAY_MS));
}

/** Lundi de la semaine contenant la date donnée. */
export function startOfWeekMonday(s: string): string {
	const d = parseISODate(s);
	const dayOfWeek = d.getUTCDay(); // 0 = dimanche
	const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
	return addDays(s, diffToMonday);
}

export function todayISO(): string {
	return toISODate(new Date());
}

const WEEKDAYS_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MONTHS_FR = [
	'janvier',
	'février',
	'mars',
	'avril',
	'mai',
	'juin',
	'juillet',
	'août',
	'septembre',
	'octobre',
	'novembre',
	'décembre'
];

export function formatDateFr(s: string, opts: { withWeekday?: boolean } = {}): string {
	const d = parseISODate(s);
	const day = d.getUTCDate();
	const month = MONTHS_FR[d.getUTCMonth()];
	if (opts.withWeekday === false) return `${day} ${month}`;
	const weekday = WEEKDAYS_FR[(d.getUTCDay() + 6) % 7];
	return `${weekday} ${day} ${month}`;
}

export function weekDates(weekStart: string): string[] {
	return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
}
