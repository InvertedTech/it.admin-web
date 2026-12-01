// Shared (server + client) helpers for the membership dashboard: URL filter
// parsing, API query building, number/date formatting and metric definitions.
import {
	DashboardRange,
	MembershipStatus,
	SeriesGranularity,
	type MembershipMetricChanges,
	type MembershipPeriodMetrics,
} from '@inverted-tech/fragments/Dashboard';

/* ------------------------------------------------------------------ */
/* Filters                                                            */
/* ------------------------------------------------------------------ */

export type RangeKey = '30d' | '3m' | '6m' | '1y' | 'all';
export type GranularityKey = 'auto' | 'day' | 'week' | 'month';
export type StatusKey = 'all' | 'active' | 'canceling' | 'lapsed';

export const RANGE_OPTIONS: { key: RangeKey; label: string; long: string }[] = [
	{ key: '30d', label: '30 days', long: 'Last 30 days' },
	{ key: '3m', label: '3 months', long: 'Last 3 months' },
	{ key: '6m', label: '6 months', long: 'Last 6 months' },
	{ key: '1y', label: '1 year', long: 'Last year' },
	{ key: 'all', label: 'All time', long: 'All time' },
];

export const GRANULARITY_OPTIONS: { key: GranularityKey; label: string }[] = [
	{ key: 'auto', label: 'Auto' },
	{ key: 'day', label: 'Daily' },
	{ key: 'week', label: 'Weekly' },
	{ key: 'month', label: 'Monthly' },
];

export const STATUS_OPTIONS: { key: StatusKey; label: string }[] = [
	{ key: 'all', label: 'All statuses' },
	{ key: 'active', label: 'Active' },
	{ key: 'canceling', label: 'Canceling' },
	{ key: 'lapsed', label: 'Lapsed' },
];

const RANGE_PARAM: Record<RangeKey, string> = {
	'30d': 'DASHBOARD_RANGE_LAST_30_DAYS',
	'3m': 'DASHBOARD_RANGE_LAST_3_MONTHS',
	'6m': 'DASHBOARD_RANGE_LAST_6_MONTHS',
	'1y': 'DASHBOARD_RANGE_LAST_1_YEAR',
	all: 'DASHBOARD_RANGE_ALL_TIME',
};

const GRANULARITY_PARAM: Record<Exclude<GranularityKey, 'auto'>, string> = {
	day: 'SERIES_GRANULARITY_DAY',
	week: 'SERIES_GRANULARITY_WEEK',
	month: 'SERIES_GRANULARITY_MONTH',
};

const STATUS_PARAM: Record<Exclude<StatusKey, 'all'>, string> = {
	active: 'MEMBERSHIP_STATUS_ACTIVE',
	canceling: 'MEMBERSHIP_STATUS_CANCELING',
	lapsed: 'MEMBERSHIP_STATUS_LAPSED',
};

export type SearchParamsRecord = Record<string, string | string[] | undefined>;

function single(v: string | string[] | undefined | null): string | undefined {
	const s = Array.isArray(v) ? v[0] : v;
	return s == null ? undefined : String(s).trim() || undefined;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function isoDate(v: string | undefined): string | undefined {
	if (!v || !DATE_RE.test(v)) return undefined;
	return Number.isNaN(Date.parse(`${v}T00:00:00Z`)) ? undefined : v;
}

function oneOf<T extends string>(v: string | undefined, allowed: readonly T[], fallback: T): T {
	return v && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

/** Filters for the membership overview; kept in the URL as range/start/end/granularity/planId. */
export type MembershipFilters = {
	range: RangeKey;
	/** YYYY-MM-DD, UTC, inclusive. Both set = custom range (range is ignored). */
	start?: string;
	end?: string;
	granularity: GranularityKey;
	planId?: string;
};

export function parseMembershipFilters(sp: SearchParamsRecord): MembershipFilters {
	let start = isoDate(single(sp.start));
	let end = isoDate(single(sp.end));
	if (!start || !end) {
		start = undefined;
		end = undefined;
	} else if (start > end) {
		[start, end] = [end, start];
	}
	return {
		range: oneOf(single(sp.range), RANGE_OPTIONS.map((o) => o.key), '30d'),
		start,
		end,
		granularity: oneOf(single(sp.granularity), GRANULARITY_OPTIONS.map((o) => o.key), 'auto'),
		planId: single(sp.planId),
	};
}

export function isCustomRange(f: MembershipFilters): boolean {
	return !!(f.start && f.end);
}

/** Query string for this app's own URL (shareable / bookmarkable). Defaults are omitted. */
export function membershipFiltersToSearch(f: MembershipFilters): string {
	const p = new URLSearchParams();
	if (isCustomRange(f)) {
		p.set('start', f.start!);
		p.set('end', f.end!);
	} else if (f.range !== '30d') {
		p.set('range', f.range);
	}
	if (f.granularity !== 'auto') p.set('granularity', f.granularity);
	if (f.planId) p.set('planId', f.planId);
	return p.toString();
}

/** Query string for GET /admin/dashboard/membership (proto field names, enum names). */
export function membershipFiltersToApiQuery(f: MembershipFilters): string {
	const p = new URLSearchParams();
	if (isCustomRange(f)) {
		p.set('StartUTC', `${f.start}T00:00:00Z`);
		p.set('EndUTC', `${f.end}T00:00:00Z`);
	} else {
		p.set('Range', RANGE_PARAM[f.range]);
	}
	if (f.granularity !== 'auto') p.set('Granularity', GRANULARITY_PARAM[f.granularity]);
	if (f.planId) p.set('PlanId', f.planId);
	return p.toString();
}

/** Query string for the membership .xlsx download (lower-case params per the export endpoint). */
export function membershipFiltersToExportQuery(f: MembershipFilters, excludeMembers = false): string {
	const p = new URLSearchParams();
	if (isCustomRange(f)) {
		p.set('start', f.start!);
		p.set('end', f.end!);
	} else {
		p.set('range', f.range);
	}
	if (f.granularity !== 'auto') p.set('granularity', f.granularity);
	if (f.planId) p.set('planId', f.planId);
	if (excludeMembers) p.set('excludeMembers', 'true');
	return p.toString();
}

/** Filters for the members list; kept in the URL. */
export type MembersFilters = {
	status: StatusKey;
	planId?: string;
	q?: string;
	joinedAfter?: string;
	joinedBefore?: string;
	returning: boolean;
	page: number;
	pageSize: number;
};

export const MEMBERS_PAGE_SIZES = [25, 50, 100, 250] as const;

export function parseMembersFilters(sp: SearchParamsRecord): MembersFilters {
	const page = Number.parseInt(single(sp.page) ?? '', 10);
	const pageSize = Number.parseInt(single(sp.pageSize) ?? '', 10);
	const ret = single(sp.returning);
	return {
		status: oneOf(single(sp.status), STATUS_OPTIONS.map((o) => o.key), 'all'),
		planId: single(sp.planId),
		q: single(sp.q),
		joinedAfter: isoDate(single(sp.joinedAfter)),
		joinedBefore: isoDate(single(sp.joinedBefore)),
		returning: ret === '1' || ret === 'true',
		page: Number.isFinite(page) && page > 0 ? page : 1,
		pageSize: (MEMBERS_PAGE_SIZES as readonly number[]).includes(pageSize) ? pageSize : 50,
	};
}

export function membersFiltersToSearch(f: Partial<MembersFilters>): string {
	const p = new URLSearchParams();
	if (f.status && f.status !== 'all') p.set('status', f.status);
	if (f.planId) p.set('planId', f.planId);
	if (f.q) p.set('q', f.q);
	if (f.joinedAfter) p.set('joinedAfter', f.joinedAfter);
	if (f.joinedBefore) p.set('joinedBefore', f.joinedBefore);
	if (f.returning) p.set('returning', '1');
	if (f.page && f.page > 1) p.set('page', String(f.page));
	if (f.pageSize && f.pageSize !== 50) p.set('pageSize', String(f.pageSize));
	return p.toString();
}

/** Query string for GET /admin/dashboard/members. Joined dates are whole UTC days, both inclusive. */
export function membersFiltersToApiQuery(f: MembersFilters): string {
	const p = new URLSearchParams();
	if (f.status !== 'all') p.set('Status', STATUS_PARAM[f.status]);
	if (f.planId) p.set('PlanId', f.planId);
	if (f.q) p.set('Search', f.q);
	if (f.joinedAfter) p.set('JoinedAfterUTC', `${f.joinedAfter}T00:00:00Z`);
	if (f.joinedBefore) p.set('JoinedBeforeUTC', `${addDays(f.joinedBefore, 1)}T00:00:00Z`);
	if (f.returning) p.set('ReturningOnly', 'true');
	p.set('PageSize', String(f.pageSize));
	p.set('PageOffset', String((f.page - 1) * f.pageSize));
	return p.toString();
}

function addDays(ymd: string, days: number): string {
	const d = new Date(`${ymd}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + days);
	return d.toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */
/* Number / date formatting                                           */
/* ------------------------------------------------------------------ */

export function num(v: bigint | number | string | null | undefined): number {
	if (typeof v === 'bigint') return Number(v);
	if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
	if (typeof v === 'string') {
		const n = Number(v);
		return Number.isFinite(n) ? n : 0;
	}
	return 0;
}

const countFmt = new Intl.NumberFormat('en-US');
const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usdCompact = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	notation: 'compact',
	maximumFractionDigits: 1,
});
const countCompact = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });

export const fmtCount = (v: bigint | number | string | undefined) => countFmt.format(num(v));
export const fmtCountCompact = (v: number) => countCompact.format(v);
export const fmtCents = (v: bigint | number | string | undefined) => usd.format(num(v) / 100);
export const fmtDollarsCompact = (dollars: number) => usdCompact.format(dollars);
/** 0..1 ratio → "12.3%" */
export const fmtRate = (v: number | undefined, digits = 1) => `${((v ?? 0) * 100).toFixed(digits)}%`;
/** already-a-percentage change → "+12.5%" */
export const fmtPctChange = (v: number | undefined) => {
	const n = v ?? 0;
	return `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;
};
/** ratio-unit difference → "+1.2 pts" */
export const fmtPtsChange = (v: number | undefined) => {
	const n = (v ?? 0) * 100;
	return `${n > 0 ? '+' : ''}${n.toFixed(1)} pts`;
};
/** absolute count difference → "+1,234" */
export const fmtCountChange = (v: bigint | number | undefined) => {
	const n = num(v);
	return `${n > 0 ? '+' : ''}${countFmt.format(n)}`;
};

type TimestampLike = { seconds?: bigint | number | string; nanos?: number } | string | Date | null | undefined;

export function tsToDate(ts: TimestampLike): Date | null {
	if (!ts) return null;
	if (ts instanceof Date) return ts;
	if (typeof ts === 'string') {
		const d = new Date(ts);
		return Number.isNaN(d.getTime()) ? null : d;
	}
	const secs = num(ts.seconds);
	if (!secs && !ts.nanos) return null;
	return new Date(secs * 1000 + Math.floor((ts.nanos ?? 0) / 1e6));
}

/** "Nov 3, 2026" (UTC) */
export function fmtDate(ts: TimestampLike, fallback = '—'): string {
	const d = tsToDate(ts);
	if (!d) return fallback;
	return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** "Nov 3, 2026, 14:05 UTC" */
export function fmtDateTime(ts: TimestampLike, fallback = '—'): string {
	const d = tsToDate(ts);
	if (!d) return fallback;
	return `${d.toLocaleString('en-US', {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
		timeZone: 'UTC',
	})} UTC`;
}

/** Period label for a [start, end) bucket, e.g. "Nov 3 – Nov 9, 2026". End is exclusive. */
export function fmtPeriod(start: TimestampLike, endExclusive: TimestampLike): string {
	const s = tsToDate(start);
	const e = tsToDate(endExclusive);
	if (!s || !e) return '—';
	const last = new Date(e.getTime() - 1);
	const sameYear = s.getUTCFullYear() === last.getUTCFullYear();
	const opts = { month: 'short', day: 'numeric', timeZone: 'UTC' } as const;
	const sTxt = s.toLocaleDateString('en-US', sameYear ? opts : { ...opts, year: 'numeric' });
	const eTxt = last.toLocaleDateString('en-US', { ...opts, year: 'numeric' });
	return sTxt === eTxt ? eTxt : `${sTxt} – ${eTxt}`;
}

/* ------------------------------------------------------------------ */
/* Metric definitions                                                 */
/* ------------------------------------------------------------------ */

/** Tooltip/help wording, kept consistent with the Excel export's Definitions sheet. */
export const DEFINITIONS = {
	membership:
		'Continuous access through one or more subscriptions; restarts within 1 day are the same membership.',
	activeMembers: 'Members with access at the end of the period.',
	newSubscribers: 'First-ever membership started in the period.',
	returningSubscribers:
		'Lapsed members who came back (distinct users). Resubscriptions counts restarts.',
	resubscriptions: 'Membership restarts by lapsed members (counts each restart).',
	newSubscriptions: 'All subscriptions created, including plan changes.',
	cancellations: 'Subscriptions canceled; access continues to the paid-thru date.',
	expirations:
		'Memberships whose access ended (canceled and past paid-thru, stopped, or renewals more than 7 days overdue).',
	netGrowth: 'Active at end − active at start = new + resubscriptions − expired.',
	churn: 'Share of members active at the start without access at the end.',
	retention: 'Retention = 1 − churn.',
	mrr: 'Monthly recurring revenue from active memberships at the end of the period.',
	revenue: 'Revenue from payments received in the period.',
	tier: 'Highest configured tier whose price the subscription amount meets; cheaper amounts are "Other".',
} as const;

export type MetricKind = 'count' | 'cents' | 'rate';
/** How a change is expressed: percent change, absolute count change, or percentage points. */
export type ChangeKind = 'percent' | 'count' | 'pts';

export type MembershipMetricDef = {
	key: string;
	label: string;
	kind: MetricKind;
	changeKind: ChangeKind;
	/** true when an increase is good (green), false when an increase is bad (red). */
	upIsGood: boolean;
	definition: string;
	value: (m: MembershipPeriodMetrics | undefined) => number;
	change: (c: MembershipMetricChanges | undefined) => number;
};

export const MEMBERSHIP_METRICS: MembershipMetricDef[] = [
	{
		key: 'active',
		label: 'Active members',
		kind: 'count',
		changeKind: 'percent',
		upIsGood: true,
		definition: DEFINITIONS.activeMembers,
		value: (m) => num(m?.ActiveAtEnd),
		change: (c) => c?.ActiveAtEndPercent ?? 0,
	},
	{
		key: 'new',
		label: 'New subscribers',
		kind: 'count',
		changeKind: 'percent',
		upIsGood: true,
		definition: DEFINITIONS.newSubscribers,
		value: (m) => num(m?.NewSubscribers),
		change: (c) => c?.NewSubscribersPercent ?? 0,
	},
	{
		key: 'returning',
		label: 'Returning subscribers',
		kind: 'count',
		changeKind: 'percent',
		upIsGood: true,
		definition: DEFINITIONS.returningSubscribers,
		value: (m) => num(m?.ReturningSubscribers),
		change: (c) => c?.ReturningSubscribersPercent ?? 0,
	},
	{
		key: 'resubscriptions',
		label: 'Resubscriptions',
		kind: 'count',
		changeKind: 'percent',
		upIsGood: true,
		definition: DEFINITIONS.resubscriptions,
		value: (m) => num(m?.Resubscriptions),
		change: (c) => c?.ResubscriptionsPercent ?? 0,
	},
	{
		key: 'newSubscriptions',
		label: 'New subscription records',
		kind: 'count',
		changeKind: 'percent',
		upIsGood: true,
		definition: DEFINITIONS.newSubscriptions,
		value: (m) => num(m?.NewSubscriptions),
		change: (c) => c?.NewSubscriptionsPercent ?? 0,
	},
	{
		key: 'cancellations',
		label: 'Cancellations',
		kind: 'count',
		changeKind: 'percent',
		upIsGood: false,
		definition: DEFINITIONS.cancellations,
		value: (m) => num(m?.Cancellations),
		change: (c) => c?.CancellationsPercent ?? 0,
	},
	{
		key: 'expirations',
		label: 'Expired memberships',
		kind: 'count',
		changeKind: 'percent',
		upIsGood: false,
		definition: DEFINITIONS.expirations,
		value: (m) => num(m?.Expirations),
		change: (c) => c?.ExpirationsPercent ?? 0,
	},
	{
		key: 'netGrowth',
		label: 'Net membership growth',
		kind: 'count',
		changeKind: 'count',
		upIsGood: true,
		definition: DEFINITIONS.netGrowth,
		value: (m) => num(m?.NetGrowth),
		change: (c) => num(c?.NetGrowthChange),
	},
	{
		key: 'churn',
		label: 'Churn rate',
		kind: 'rate',
		changeKind: 'pts',
		upIsGood: false,
		definition: DEFINITIONS.churn,
		value: (m) => m?.ChurnRate ?? 0,
		change: (c) => c?.ChurnRateChange ?? 0,
	},
	{
		key: 'retention',
		label: 'Retention rate',
		kind: 'rate',
		changeKind: 'pts',
		upIsGood: true,
		definition: DEFINITIONS.retention,
		value: (m) => m?.RetentionRate ?? 0,
		change: (c) => c?.RetentionRateChange ?? 0,
	},
	{
		key: 'mrr',
		label: 'MRR',
		kind: 'cents',
		changeKind: 'percent',
		upIsGood: true,
		definition: DEFINITIONS.mrr,
		value: (m) => num(m?.MrrCentsAtEnd),
		change: (c) => c?.MrrCentsAtEndPercent ?? 0,
	},
	{
		key: 'revenue',
		label: 'Revenue',
		kind: 'cents',
		changeKind: 'percent',
		upIsGood: true,
		definition: DEFINITIONS.revenue,
		value: (m) => num(m?.RevenueCents),
		change: (c) => c?.RevenueCentsPercent ?? 0,
	},
];

export function fmtMetricValue(kind: MetricKind, v: number): string {
	if (kind === 'cents') return fmtCents(v);
	if (kind === 'rate') return fmtRate(v);
	return fmtCount(v);
}

export function fmtMetricChange(kind: ChangeKind, v: number): string {
	if (kind === 'pts') return fmtPtsChange(v);
	if (kind === 'count') return fmtCountChange(v);
	return fmtPctChange(v);
}

/** 'good' | 'bad' | 'neutral' for colouring a change by meaning. */
export function changeTone(def: Pick<MembershipMetricDef, 'upIsGood'>, change: number): 'good' | 'bad' | 'neutral' {
	if (!change || Math.abs(change) < 1e-9) return 'neutral';
	return change > 0 === def.upIsGood ? 'good' : 'bad';
}

export const TONE_CLASS = {
	good: 'text-green-600 dark:text-green-500',
	bad: 'text-red-600 dark:text-red-500',
	neutral: 'text-muted-foreground',
} as const;

/* ------------------------------------------------------------------ */
/* Enums → labels                                                     */
/* ------------------------------------------------------------------ */

export function statusLabel(s: MembershipStatus | string | undefined): string {
	switch (s) {
		case MembershipStatus.ACTIVE:
		case 'MEMBERSHIP_STATUS_ACTIVE':
			return 'Active';
		case MembershipStatus.CANCELING:
		case 'MEMBERSHIP_STATUS_CANCELING':
			return 'Canceling';
		case MembershipStatus.LAPSED:
		case 'MEMBERSHIP_STATUS_LAPSED':
			return 'Lapsed';
		default:
			return 'Unknown';
	}
}

export function rangeLabel(r: DashboardRange): string {
	switch (r) {
		case DashboardRange.LAST_3_MONTHS:
			return 'Last 3 months';
		case DashboardRange.LAST_6_MONTHS:
			return 'Last 6 months';
		case DashboardRange.LAST_1_YEAR:
			return 'Last year';
		case DashboardRange.ALL_TIME:
			return 'All time';
		case DashboardRange.CUSTOM:
			return 'Custom range';
		default:
			return 'Last 30 days';
	}
}

export function granularityNoun(g: SeriesGranularity): string {
	switch (g) {
		case SeriesGranularity.DAY:
			return 'day';
		case SeriesGranularity.WEEK:
			return 'week';
		case SeriesGranularity.MONTH:
			return 'month';
		default:
			return 'bucket';
	}
}
