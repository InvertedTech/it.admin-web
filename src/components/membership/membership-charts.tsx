'use client';

import * as React from 'react';
import {
	Bar,
	CartesianGrid,
	Cell,
	ComposedChart,
	Line,
	LineChart,
	ReferenceLine,
	XAxis,
	YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
	ChartContainer,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
	type ChartConfig,
} from '@/components/ui/chart';
import { fmtCount, fmtCountChange, fmtCountCompact, fmtDollarsCompact, fmtRate } from '@/lib/membership';
import type { MembershipChartRow } from './chart-rows';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const PARTIAL_OPACITY = 0.4;

type Row = Record<string, number | string | boolean | null>;

/**
 * Splits a line series so the in-progress bucket is drawn as a separate dashed
 * segment: `key` holds complete buckets, `${key}Partial` joins the last complete
 * bucket to the partial one.
 */
function withPartialSegments(rows: MembershipChartRow[], keys: (keyof MembershipChartRow)[]): Row[] {
	const lastIdx = rows.length - 1;
	const hasPartial = lastIdx >= 0 && rows[lastIdx].partial;
	return rows.map((r, i) => {
		const out: Row = { ...r };
		
		for (const k of keys) {
			const v = r[k] as number;
			out[k] = hasPartial && i === lastIdx ? null : v;
			out[`${k}Partial`] = hasPartial && i >= lastIdx - 1 ? v : null;
		}
		return out;
	});
}

function ChartCard({
	title,
	description,
	children,
	hasPartial,
}: {
	title: string;
	description: string;
	children: React.ReactNode;
	hasPartial: boolean;
}) {
	return (
		<Card className='@container/card'>
			<CardHeader>
				<CardTitle>{title}</CardTitle>
				<CardDescription>
					{description}
					{hasPartial && ' Faded / dashed = current bucket to date.'}
				</CardDescription>
			</CardHeader>
			<CardContent>{children}</CardContent>
		</Card>
	);
}

function tooltipLabel(_: unknown, payload: ReadonlyArray<{ payload?: unknown }> | undefined) {
	return (payload?.[0]?.payload as MembershipChartRow | undefined)?.tooltipLabel ?? '';
}

function TooltipRow({ label, value }: { label: React.ReactNode; value: string }) {
	return (
		<div className='flex w-full items-center justify-between gap-4'>
			<span className='text-muted-foreground'>{label}</span>
			<span className='text-foreground font-mono font-medium tabular-nums'>{value}</span>
		</div>
	);
}

const xAxis = (
	<XAxis dataKey='label' tickLine={false} axisLine={false} tickMargin={10} minTickGap={24} />
);

/* ---------------- Active members ---------------- */

const activeConfig = {
	active: { label: 'Active members', color: 'var(--chart-1)' },
	activePartial: { label: 'Active members (to date)', color: 'var(--chart-1)' },
} satisfies ChartConfig;

function ActiveMembersChart({ rows, hasPartial }: { rows: MembershipChartRow[]; hasPartial: boolean }) {
	const data = React.useMemo(() => withPartialSegments(rows, ['active']), [rows]);
	return (
		<ChartCard title='Active members' description='Members with access at the end of each bucket.' hasPartial={hasPartial}>
			<ChartContainer config={activeConfig} className='h-[260px] w-full'>
				<LineChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
					<CartesianGrid vertical={false} />
					{xAxis}
					<YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(v) => fmtCountCompact(Number(v))} />
					<ChartTooltip
						content={
							<ChartTooltipContent
								labelFormatter={tooltipLabel}
								formatter={(value, name) =>
									value == null || (name === 'activePartial' && !hasPartial) ? null : (
										<TooltipRow label='Active members' value={fmtCount(Number(value))} />
									)
								}
							/>
						}
					/>
					<Line dataKey='active' type='monotone' stroke='var(--color-active)' strokeWidth={2} dot={false} connectNulls={false} />
					{hasPartial && (
						<Line
							dataKey='activePartial'
							type='monotone'
							stroke='var(--color-activePartial)'
							strokeWidth={2}
							strokeDasharray='5 4'
							dot={false}
							legendType='none'
						/>
					)}
				</LineChart>
			</ChartContainer>
		</ChartCard>
	);
}

/* ---------------- Gains vs losses ---------------- */

const flowConfig = {
	newSubscribers: { label: 'New subscribers', color: 'var(--chart-3)' },
	resubscriptions: { label: 'Resubscriptions', color: 'var(--chart-4)' },
	expirationsNeg: { label: 'Expired', color: 'var(--destructive)' },
	netGrowth: { label: 'Net growth', color: 'var(--chart-1)' },
} satisfies ChartConfig;

function GainsLossesChart({ rows, hasPartial }: { rows: MembershipChartRow[]; hasPartial: boolean }) {
	const data = React.useMemo(() => rows.map((r) => ({ ...r, expirationsNeg: -r.expirations })), [rows]);
	const cells = (key: string) =>
		data.map((r, i) => (
			<Cell
				key={`${key}-${i}`}
				fillOpacity={r.partial ? PARTIAL_OPACITY : 1}
				strokeDasharray={r.partial ? '3 2' : undefined}
				stroke={r.partial ? `var(--color-${key})` : undefined}
			/>
		));
	return (
		<ChartCard
			title='Gains vs losses'
			description='New + resubscriptions above zero, expirations below, with net growth.'
			hasPartial={hasPartial}
		>
			<ChartContainer config={flowConfig} className='h-[280px] w-full'>
				<ComposedChart data={data} stackOffset='sign' margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
					<CartesianGrid vertical={false} />
					{xAxis}
					<YAxis tickLine={false} axisLine={false} width={48} allowDecimals={false} tickFormatter={(v) => fmtCountCompact(Number(v))} />
					<ReferenceLine y={0} stroke='var(--border)' />
					<ChartTooltip
						content={
							<ChartTooltipContent
								labelFormatter={tooltipLabel}
								formatter={(value, name) => (
									<TooltipRow
										label={flowConfig[name as keyof typeof flowConfig]?.label ?? String(name)}
										value={name === 'netGrowth' ? fmtCountChange(Number(value)) : fmtCount(Math.abs(Number(value)))}
									/>
								)}
							/>
						}
					/>
					<Bar dataKey='newSubscribers' stackId='flow' fill='var(--color-newSubscribers)'>
						{cells('newSubscribers')}
					</Bar>
					<Bar dataKey='resubscriptions' stackId='flow' fill='var(--color-resubscriptions)'>
						{cells('resubscriptions')}
					</Bar>
					<Bar dataKey='expirationsNeg' stackId='flow' fill='var(--color-expirationsNeg)'>
						{cells('expirationsNeg')}
					</Bar>
					<Line dataKey='netGrowth' type='monotone' stroke='var(--color-netGrowth)' strokeWidth={2} dot={{ r: 2 }} />
					<ChartLegend content={<ChartLegendContent />} />
				</ComposedChart>
			</ChartContainer>
		</ChartCard>
	);
}

/* ---------------- Churn & retention ---------------- */

const rateConfig = {
	churn: { label: 'Churn rate', color: 'var(--destructive)' },
	churnPartial: { label: 'Churn rate (to date)', color: 'var(--destructive)' },
	retention: { label: 'Retention rate', color: 'var(--chart-3)' },
	retentionPartial: { label: 'Retention rate (to date)', color: 'var(--chart-3)' },
} satisfies ChartConfig;

function RatesChart({ rows, hasPartial }: { rows: MembershipChartRow[]; hasPartial: boolean }) {
	const data = React.useMemo(() => withPartialSegments(rows, ['churn', 'retention']), [rows]);
	return (
		<ChartCard
			title='Churn and retention'
			description='Churn (left axis) and retention (right axis) per bucket.'
			hasPartial={hasPartial}
		>
			<ChartContainer config={rateConfig} className='h-[260px] w-full'>
				<LineChart data={data} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
					<CartesianGrid vertical={false} />
					{xAxis}
					<YAxis yAxisId='churn' tickLine={false} axisLine={false} width={52} tickFormatter={(v) => fmtRate(Number(v), 1)} />
					<YAxis
						yAxisId='retention'
						orientation='right'
						tickLine={false}
						axisLine={false}
						width={52}
						domain={['auto', 1]}
						tickFormatter={(v) => fmtRate(Number(v), 1)}
					/>
					<ChartTooltip
						content={
							<ChartTooltipContent
								labelFormatter={tooltipLabel}
								formatter={(value, name, item) => {
									if (value == null) return null;
									const key = String(name).replace('Partial', '') as 'churn' | 'retention';
									const row = item?.payload as Row | undefined;
									// Skip the duplicate partial-segment entry on the last complete bucket.
									if (String(name).endsWith('Partial') && row && row[key] != null) return null;
									return <TooltipRow label={rateConfig[key].label} value={fmtRate(Number(value), 1)} />;
								}}
							/>
						}
					/>
					<Line yAxisId='churn' dataKey='churn' type='monotone' stroke='var(--color-churn)' strokeWidth={2} dot={false} />
					<Line yAxisId='retention' dataKey='retention' type='monotone' stroke='var(--color-retention)' strokeWidth={2} dot={false} />
					{hasPartial && (
						<>
							<Line yAxisId='churn' dataKey='churnPartial' type='monotone' stroke='var(--color-churn)' strokeWidth={2} strokeDasharray='5 4' dot={false} legendType='none' />
							<Line yAxisId='retention' dataKey='retentionPartial' type='monotone' stroke='var(--color-retention)' strokeWidth={2} strokeDasharray='5 4' dot={false} legendType='none' />
						</>
					)}
					<ChartLegend
						content={
							<ChartLegendContent
								payload={[
									{ value: 'churn', dataKey: 'churn', type: 'line', color: 'var(--color-churn)' },
									{ value: 'retention', dataKey: 'retention', type: 'line', color: 'var(--color-retention)' },
								]}
							/>
						}
					/>
				</LineChart>
			</ChartContainer>
		</ChartCard>
	);
}

/* ---------------- MRR & revenue ---------------- */

const moneyConfig = {
	revenue: { label: 'Revenue', color: 'var(--chart-2)' },
	mrr: { label: 'MRR at end', color: 'var(--chart-5)' },
	mrrPartial: { label: 'MRR (to date)', color: 'var(--chart-5)' },
} satisfies ChartConfig;

function MoneyChart({ rows, hasPartial }: { rows: MembershipChartRow[]; hasPartial: boolean }) {
	const data = React.useMemo(() => withPartialSegments(rows, ['mrr']), [rows]);
	return (
		<ChartCard title='MRR and revenue' description='Revenue received per bucket (bars) and MRR at bucket end (line).' hasPartial={hasPartial}>
			<ChartContainer config={moneyConfig} className='h-[260px] w-full'>
				<ComposedChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
					<CartesianGrid vertical={false} />
					{xAxis}
					<YAxis tickLine={false} axisLine={false} width={56} tickFormatter={(v) => fmtDollarsCompact(Number(v))} />
					<ChartTooltip
						content={
							<ChartTooltipContent
								labelFormatter={tooltipLabel}
								formatter={(value, name, item) => {
									if (value == null) return null;
									const row = item?.payload as Row | undefined;
									if (name === 'mrrPartial' && row?.mrr != null) return null;
									const key = name === 'mrrPartial' ? 'mrr' : (name as 'mrr' | 'revenue');
									return <TooltipRow label={moneyConfig[key].label} value={usd.format(Number(value))} />;
								}}
							/>
						}
					/>
					<Bar dataKey='revenue' fill='var(--color-revenue)' radius={4}>
						{data.map((r, i) => (
							<Cell
								key={i}
								fillOpacity={r.partial ? PARTIAL_OPACITY : 1}
								strokeDasharray={r.partial ? '3 2' : undefined}
								stroke={r.partial ? 'var(--color-revenue)' : undefined}
							/>
						))}
					</Bar>
					<Line dataKey='mrr' type='monotone' stroke='var(--color-mrr)' strokeWidth={2} dot={false} />
					{hasPartial && (
						<Line dataKey='mrrPartial' type='monotone' stroke='var(--color-mrr)' strokeWidth={2} strokeDasharray='5 4' dot={false} legendType='none' />
					)}
					<ChartLegend
						content={
							<ChartLegendContent
								payload={[
									{ value: 'revenue', dataKey: 'revenue', type: 'rect', color: 'var(--color-revenue)' },
									{ value: 'mrr', dataKey: 'mrr', type: 'line', color: 'var(--color-mrr)' },
								]}
							/>
						}
					/>
				</ComposedChart>
			</ChartContainer>
		</ChartCard>
	);
}

export function MembershipCharts({ rows }: { rows: MembershipChartRow[] }) {
	const hasPartial = rows.some((r) => r.partial);
	if (rows.length === 0) {
		return (
			<Card>
				<CardContent className='text-muted-foreground py-10 text-center text-sm'>
					No data points for this range.
				</CardContent>
			</Card>
		);
	}
	return (
		<div className='grid grid-cols-1 gap-4 @5xl/main:grid-cols-2'>
			<ActiveMembersChart rows={rows} hasPartial={hasPartial} />
			<GainsLossesChart rows={rows} hasPartial={hasPartial} />
			<RatesChart rows={rows} hasPartial={hasPartial} />
			<MoneyChart rows={rows} hasPartial={hasPartial} />
		</div>
	);
}
