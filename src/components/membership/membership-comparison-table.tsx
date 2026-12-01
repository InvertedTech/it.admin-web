import type { MembershipReport } from '@inverted-tech/fragments/Dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
	MEMBERSHIP_METRICS,
	TONE_CLASS,
	changeTone,
	fmtMetricChange,
	fmtMetricValue,
	fmtPeriod,
	type MembershipMetricDef,
} from '@/lib/membership';
import type { MembershipComparison } from '@inverted-tech/fragments/Dashboard';
import { cn } from '@/lib/utils';
import { HelpTip } from './help-tip';

function Change({ def, cmp }: { def: MembershipMetricDef; cmp?: MembershipComparison }) {
	const v = def.change(cmp?.Change);
	return <span className={cn('tabular-nums', TONE_CLASS[changeTone(def, v)])}>{fmtMetricChange(def.changeKind, v)}</span>;
}

function periodOf(cmp?: MembershipComparison, which: 'Current' | 'Previous' = 'Current') {
	const p = cmp?.[which]?.Period;
	return fmtPeriod(p?.Start, p?.End);
}

/** Metric rows × (selected, previous, change, WoW, MoM) — matches the Summary sheet of the export. */
export function MembershipComparisonTable({ report }: { report: MembershipReport }) {
	const { Summary, WeekOverWeek, MonthOverMonth } = report;
	return (
		<Card>
			<CardHeader>
				<CardTitle>Period comparison</CardTitle>
				<CardDescription>
					Selected period {periodOf(Summary)} vs {periodOf(Summary, 'Previous')}. Week to date{' '}
					{periodOf(WeekOverWeek)}; month to date {periodOf(MonthOverMonth)}. All dates UTC.
				</CardDescription>
			</CardHeader>
			<CardContent>
				<Table className='text-sm'>
					<TableHeader className='bg-muted/30'>
						<TableRow>
							<TableHead>Metric</TableHead>
							<TableHead className='text-right'>Selected period</TableHead>
							<TableHead className='text-right'>Previous period</TableHead>
							<TableHead className='text-right'>Change</TableHead>
							<TableHead className='text-right'>This week</TableHead>
							<TableHead className='text-right'>WoW</TableHead>
							<TableHead className='text-right'>This month</TableHead>
							<TableHead className='text-right'>MoM</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{MEMBERSHIP_METRICS.map((def) => (
							<TableRow key={def.key}>
								<TableCell className='font-medium'>
									<span className='inline-flex items-center gap-1'>
										{def.label}
										<HelpTip text={def.definition} />
									</span>
								</TableCell>
								<TableCell className='text-right tabular-nums'>
									{fmtMetricValue(def.kind, def.value(Summary?.Current))}
								</TableCell>
								<TableCell className='text-muted-foreground text-right tabular-nums'>
									{fmtMetricValue(def.kind, def.value(Summary?.Previous))}
								</TableCell>
								<TableCell className='text-right'>
									<Change def={def} cmp={Summary} />
								</TableCell>
								<TableCell className='text-right tabular-nums'>
									{fmtMetricValue(def.kind, def.value(WeekOverWeek?.Current))}
								</TableCell>
								<TableCell className='text-right'>
									<Change def={def} cmp={WeekOverWeek} />
								</TableCell>
								<TableCell className='text-right tabular-nums'>
									{fmtMetricValue(def.kind, def.value(MonthOverMonth?.Current))}
								</TableCell>
								<TableCell className='text-right'>
									<Change def={def} cmp={MonthOverMonth} />
								</TableCell>
							</TableRow>
						))}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}
