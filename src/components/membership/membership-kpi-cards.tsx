import Link from 'next/link';
import { IconArrowRight, IconTrendingDown, IconTrendingUp, IconMinus } from '@tabler/icons-react';
import type { MembershipComparison, MembershipReport } from '@inverted-tech/fragments/Dashboard';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
	MEMBERSHIP_METRICS,
	TONE_CLASS,
	changeTone,
	fmtCount,
	fmtMetricChange,
	fmtMetricValue,
	membersFiltersToSearch,
	tsToDate,
	type MembershipMetricDef,
} from '@/lib/membership';
import { cn } from '@/lib/utils';
import { HelpTip } from './help-tip';

// Short one-line card labels; the full names are used in the comparison table.
const CARDS: { key: string; label: string }[] = [
	{ key: 'active', label: 'Active members' },
	{ key: 'new', label: 'New' },
	{ key: 'returning', label: 'Returning' },
	{ key: 'cancellations', label: 'Cancellations' },
	{ key: 'expirations', label: 'Expired' },
	{ key: 'netGrowth', label: 'Net growth' },
	{ key: 'churn', label: 'Churn rate' },
	{ key: 'retention', label: 'Retention' },
	{ key: 'mrr', label: 'MRR' },
	{ key: 'revenue', label: 'Revenue' },
];

function ymd(d: Date | null): string | undefined {
	return d ? d.toISOString().slice(0, 10) : undefined;
}

function drillHref(key: string, report: MembershipReport, planId?: string): string | undefined {
	const base = { planId };
	switch (key) {
		case 'active':
			return membersFiltersToSearch({ ...base, status: 'active' });
		case 'cancellations':
			return membersFiltersToSearch({ ...base, status: 'canceling' });
		case 'expirations':
			return membersFiltersToSearch({ ...base, status: 'lapsed' });
		case 'returning':
			return membersFiltersToSearch({ ...base, returning: true });
		case 'new': {
			const period = report.Summary?.Current?.Period;
			const start = tsToDate(period?.Start);
			const endEx = tsToDate(period?.End);
			if (!start || !endEx) return undefined;
			return membersFiltersToSearch({
				...base,
				joinedAfter: ymd(start),
				joinedBefore: ymd(new Date(endEx.getTime() - 1)),
			});
		}
		default:
			return undefined;
	}
}

function CompareRow({
	label,
	def,
	comparison,
}: {
	label: string;
	def: MembershipMetricDef;
	comparison?: MembershipComparison;
}) {
	const change = def.change(comparison?.Change);
	return (
		<div className='flex items-center justify-between gap-2'>
			<span className='text-muted-foreground'>
				{label} <span className='text-foreground tabular-nums'>{fmtMetricValue(def.kind, def.value(comparison?.Current))}</span>
			</span>
			<span className={cn('tabular-nums', TONE_CLASS[changeTone(def, change)])}>
				{fmtMetricChange(def.changeKind, change)}
			</span>
		</div>
	);
}

export function MembershipKpiCards({
	report,
	planId,
	linkToMembers,
}: {
	report: MembershipReport;
	planId?: string;
	linkToMembers: boolean;
}) {
	const resubs = MEMBERSHIP_METRICS.find((m) => m.key === 'resubscriptions')!;

	return (
		<div className='grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @4xl/main:grid-cols-3 @6xl/main:grid-cols-5 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card *:data-[slot=card]:shadow-xs'>
			{CARDS.map(({ key, label }) => {
				const def = MEMBERSHIP_METRICS.find((m) => m.key === key)!;
				const summary = report.Summary;
				const change = def.change(summary?.Change);
				const tone = changeTone(def, change);
				const TrendIcon = change > 0 ? IconTrendingUp : change < 0 ? IconTrendingDown : IconMinus;
				const href = linkToMembers ? drillHref(key, report, planId) : undefined;

				return (
					<Card key={key} className='h-full gap-3 py-4'>
						<CardHeader className='gap-1 px-4'>
							<CardDescription className='flex min-w-0 items-center gap-1'>
								<span className='truncate'>{label}</span>
								<HelpTip text={def.definition} label={`About ${def.label}`} />
							</CardDescription>
							<div className='flex flex-wrap items-center justify-between gap-x-2 gap-y-1'>
								<CardTitle className='text-2xl font-semibold tabular-nums'>
									{fmtMetricValue(def.kind, def.value(summary?.Current))}
								</CardTitle>
								<Badge
									variant='outline'
									className={cn('shrink-0 whitespace-nowrap', TONE_CLASS[tone])}
									title='vs previous period'
								>
									<TrendIcon className='size-3.5' />
									{fmtMetricChange(def.changeKind, change)}
								</Badge>
							</div>
						</CardHeader>
						<CardContent className='px-4 text-xs'>
							{key === 'returning' && (
								<div className='text-muted-foreground flex justify-between'>
									<span>Resubscriptions</span>
									<span className='text-foreground tabular-nums'>
										{fmtCount(resubs.value(summary?.Current))}
									</span>
								</div>
							)}
						</CardContent>
						<CardFooter className='mt-auto flex-col items-stretch gap-1 px-4 text-xs'>
							<CompareRow label='WoW' def={def} comparison={report.WeekOverWeek} />
							<CompareRow label='MoM' def={def} comparison={report.MonthOverMonth} />
							{href !== undefined && (
								<Link
									href={`/membership/members${href ? `?${href}` : ''}`}
									className='text-primary mt-1 inline-flex items-center gap-1 hover:underline'
								>
									View members <IconArrowRight className='size-3' />
								</Link>
							)}
						</CardFooter>
					</Card>
				);
			})}
		</div>
	);
}
