import Link from 'next/link';
import { IconUsers } from '@tabler/icons-react';
import type { MembershipReport } from '@inverted-tech/fragments/Dashboard';
import { getMembershipReport } from '@/app/actions/membership';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { fmtPeriod, granularityNoun, num, rangeLabel, type MembershipFilters } from '@/lib/membership';
import { toChartRows } from './chart-rows';
import { MembershipCharts } from './membership-charts';
import { MembershipComparisonTable } from './membership-comparison-table';
import { MembershipFilterBar } from './membership-filter-bar';
import { MembershipKpiCards } from './membership-kpi-cards';
import { MembershipTiers } from './membership-tiers';
import { ApiErrorState, AsOf, NoMembersState } from './states';

function hasNoMembers(r: MembershipReport): boolean {
	const s = r.Summary;
	const counts = [s?.Current, s?.Previous].flatMap((m) => [
		m?.ActiveAtStart,
		m?.ActiveAtEnd,
		m?.NewSubscribers,
		m?.Expirations,
	]);
	return r.Tiers.length === 0 && counts.every((v) => num(v) === 0);
}

/** Membership section of the main dashboard: filters, KPIs, charts, comparison and tiers. */
export async function MembershipOverview({
	filters,
	canSeeMembers,
}: {
	filters: MembershipFilters;
	canSeeMembers: boolean;
}) {
	const result = await getMembershipReport(filters);
	const report = result.ok ? result.data.Report : undefined;
	const period = report?.Summary?.Current?.Period;

	return (
		<section className='space-y-4'>
			<div>
				<div className='flex flex-wrap items-end justify-between gap-2'>
					<div>
						<h2>Membership</h2>
						<p className='text-muted-foreground text-sm'>
							{report
								? `${rangeLabel(report.Range)} · ${fmtPeriod(period?.Start, period?.End)} (UTC) · by ${granularityNoun(report.Granularity)}`
								: 'Membership growth, retention and subscriber activity.'}
						</p>
						{result.ok && <AsOf ts={result.data.AsOfUTC} />}
					</div>
					{canSeeMembers && (
						<Button asChild variant='outline' size='sm'>
							<Link href='/membership/members'>
								<IconUsers className='size-4' /> Member list
							</Link>
						</Button>
					)}
				</div>
				<Separator className='my-3' />
			</div>

			<MembershipFilterBar filters={filters} tiers={report?.Tiers ?? []} canExport={canSeeMembers} />

			{!result.ok ? (
				<ApiErrorState error={result} />
			) : !report ? (
				<ApiErrorState error={{ status: 0, message: 'The API returned no report.' }} />
			) : hasNoMembers(report) ? (
				<NoMembersState filtered={!!filters.planId} />
			) : (
				<>
					<MembershipKpiCards report={report} planId={filters.planId} linkToMembers={canSeeMembers} />
					<MembershipCharts rows={toChartRows(report)} />
					<MembershipComparisonTable report={report} />
					<MembershipTiers report={report} linkToMembers={canSeeMembers} />
				</>
			)}
		</section>
	);
}
