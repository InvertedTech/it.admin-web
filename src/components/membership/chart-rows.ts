import { SeriesGranularity, type MembershipReport } from '@inverted-tech/fragments/Dashboard';
import { fmtPeriod, num, tsToDate } from '@/lib/membership';

/** Plain, serialisable row per bucket for the client-side charts (money in dollars, rates 0..1). */
export type MembershipChartRow = {
	label: string;
	tooltipLabel: string;
	partial: boolean;
	active: number;
	newSubscribers: number;
	resubscriptions: number;
	expirations: number;
	netGrowth: number;
	churn: number;
	retention: number;
	mrr: number;
	revenue: number;
};

function bucketLabel(d: Date | null, g: SeriesGranularity): string {
	if (!d) return '';
	if (g === SeriesGranularity.MONTH) {
		const m = d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
		return `${m} '${String(d.getUTCFullYear()).slice(-2)}`;
	}
	return d.toLocaleString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export function toChartRows(report: MembershipReport): MembershipChartRow[] {
	return report.Points.map((p) => {
		const m = p.Metrics;
		const start = tsToDate(m?.Period?.Start);
		const partial = !!m?.IsPartial;
		const label = bucketLabel(start, report.Granularity);
		const period = fmtPeriod(m?.Period?.Start, m?.Period?.End);
		return {
			label: partial ? `${label} (to date)` : label,
			tooltipLabel: partial ? `${period} (to date)` : period,
			partial,
			active: num(m?.ActiveAtEnd),
			newSubscribers: num(m?.NewSubscribers),
			resubscriptions: num(m?.Resubscriptions),
			expirations: num(m?.Expirations),
			netGrowth: num(m?.NetGrowth),
			churn: m?.ChurnRate ?? 0,
			retention: m?.RetentionRate ?? 0,
			mrr: num(m?.MrrCentsAtEnd) / 100,
			revenue: num(m?.RevenueCents) / 100,
		};
	});
}
