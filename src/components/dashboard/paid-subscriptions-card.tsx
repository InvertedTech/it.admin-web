'use client';

import * as React from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts';
import {
	DashboardRange,
	type PaidSubscriptionsReport,
} from '@inverted-tech/fragments/Dashboard';
import { getPaidSubscriptions } from '@/app/actions/dashboard';
import {
	Card,
	CardAction,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import {
	ChartContainer,
	ChartLegend,
	ChartLegendContent,
	ChartTooltip,
	ChartTooltipContent,
	type ChartConfig,
} from '@/components/ui/chart';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

const RANGE_OPTIONS = [
	{ value: DashboardRange.LAST_30_DAYS, label: '30 days', long: 'Last 30 days' },
	{ value: DashboardRange.LAST_3_MONTHS, label: '3 months', long: 'Last 3 months' },
	{ value: DashboardRange.LAST_6_MONTHS, label: '6 months', long: 'Last 6 months' },
	{ value: DashboardRange.LAST_1_YEAR, label: '1 year', long: 'Last year' },
] as const;

type Granularity = 'day' | 'week' | 'month';

function granularityFor(range: DashboardRange): Granularity {
	switch (range) {
		case DashboardRange.LAST_3_MONTHS:
			return 'week';
		case DashboardRange.LAST_6_MONTHS:
		case DashboardRange.LAST_1_YEAR:
			return 'month';
		default:
			return 'day';
	}
}

// API responses arrive as proto-JSON: int64 as strings, Timestamps as ISO strings.
function asNumber(value: unknown): number {
	if (typeof value === 'bigint') return Number(value);
	if (typeof value === 'number') return value;
	if (typeof value === 'string') {
		const parsed = Number(value);
		return Number.isFinite(parsed) ? parsed : 0;
	}
	return 0;
}

function asDate(value: unknown): Date | null {
	if (!value) return null;
	if (typeof value === 'string') return new Date(value);
	if (typeof value === 'object' && value !== null && 'seconds' in value)
		return new Date(asNumber((value as { seconds: unknown }).seconds) * 1000);
	return null;
}

function bucketLabel(date: Date | null, granularity: Granularity, withYear = false): string {
	if (!date) return '';
	if (granularity === 'month') {
		const month = date.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });
		return `${month} '${String(date.getUTCFullYear()).slice(-2)}`;
	}
	return date.toLocaleString('en-US', {
		month: 'short',
		day: 'numeric',
		...(withYear ? { year: 'numeric' } : {}),
		timeZone: 'UTC',
	});
}

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const compactCurrency = new Intl.NumberFormat('en-US', {
	style: 'currency',
	currency: 'USD',
	notation: 'compact',
	maximumFractionDigits: 1,
});

function percentChange(current: number, previous: number): string | null {
	if (!previous) return null;
	const pct = ((current - previous) / previous) * 100;
	return `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`;
}

const chartConfig = {
	amount: { label: 'Current period', color: 'var(--chart-2)' },
	prevAmount: { label: 'Previous year', color: 'var(--chart-2)' },
} satisfies ChartConfig;

type ChartRow = {
	label: string;
	tooltipLabel: string;
	prevTooltipLabel: string;
	amount: number;
	prevAmount: number;
};

export function PaidSubscriptionsCard({
	initialReport,
	className,
}: {
	initialReport?: PaidSubscriptionsReport;
	className?: string;
}) {
	const [range, setRange] = React.useState<DashboardRange>(DashboardRange.LAST_30_DAYS);
	const [report, setReport] = React.useState<PaidSubscriptionsReport | undefined>(initialReport);
	const [compare, setCompare] = React.useState(false);
	const [isPending, startTransition] = React.useTransition();

	const onRangeChange = (value: string) => {
		if (!value) return; // ToggleGroup emits '' when the active item is clicked again
		const next = Number(value) as DashboardRange;
		setRange(next);
		startTransition(async () => {
			setReport(await getPaidSubscriptions(next));
		});
	};

	const granularity = granularityFor(range);
	const rangeLabel = RANGE_OPTIONS.find((o) => o.value === range)?.long ?? '';
	const bucketNoun = granularity === 'week' ? 'Week of ' : '';

	const prevPoints = report?.PreviousYearPoints ?? [];
	const chartData: ChartRow[] = (report?.Points ?? []).map((point, i) => {
		const start = asDate(point.BucketStart);
		const prev = prevPoints[i];
		return {
			label: bucketLabel(start, granularity),
			tooltipLabel: `${bucketNoun}${bucketLabel(start, granularity, true)}`,
			prevTooltipLabel: `${bucketNoun}${bucketLabel(asDate(prev?.BucketStart), granularity, true)}`,
			amount: asNumber(point.AmountCents) / 100,
			prevAmount: asNumber(prev?.AmountCents) / 100,
		};
	});

	const totalAmount = asNumber(report?.TotalAmountCents) / 100;
	const prevTotalAmount = asNumber(report?.PreviousYearTotalAmountCents) / 100;
	const amountChange = percentChange(totalAmount, prevTotalAmount);

	return (
		<Card className={`@container/card ${className ?? ''}`}>
			<CardHeader>
				<CardTitle className='flex items-center gap-2'>
					Paid Subscriptions
					{isPending && <Spinner className='size-4' />}
				</CardTitle>
				<CardDescription className='space-y-1'>
					<div>
						{rangeLabel}: {currency.format(totalAmount)}
					</div>
					{compare && (
						<div>
							Previous year: {currency.format(prevTotalAmount)}
							{amountChange && ` (${amountChange})`}
						</div>
					)}
				</CardDescription>
				<CardAction className='flex flex-wrap items-center justify-end gap-3'>
					<div className='flex items-center gap-2'>
						<Switch
							id='paid-subs-compare'
							checked={compare}
							onCheckedChange={setCompare}
						/>
						<Label htmlFor='paid-subs-compare' className='text-sm whitespace-nowrap'>
							Compare to previous year
						</Label>
					</div>
					<ToggleGroup
						type='single'
						value={String(range)}
						onValueChange={onRangeChange}
						variant='outline'
						className='hidden *:data-[slot=toggle-group-item]:!px-4 @[760px]/card:flex'
					>
						{RANGE_OPTIONS.map((o) => (
							<ToggleGroupItem key={o.value} value={String(o.value)}>
								{o.label}
							</ToggleGroupItem>
						))}
					</ToggleGroup>
					<Select value={String(range)} onValueChange={onRangeChange}>
						<SelectTrigger
							className='flex w-36 @[760px]/card:hidden'
							size='sm'
							aria-label='Select a time range'
						>
							<SelectValue />
						</SelectTrigger>
						<SelectContent className='rounded-xl'>
							{RANGE_OPTIONS.map((o) => (
								<SelectItem key={o.value} value={String(o.value)} className='rounded-lg'>
									{o.long}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</CardAction>
			</CardHeader>
			<CardContent
				className={`transition-opacity ${isPending ? 'opacity-60' : ''}`}
			>
				<PaidSubscriptionsBarChart
					dataKey='amount'
					prevKey='prevAmount'
					compare={compare}
					data={chartData}
					format={(v) => currency.format(v)}
					compact={(v) => compactCurrency.format(v)}
				/>
			</CardContent>
		</Card>
	);
}

type BarLabelProps = {
	x?: number | string;
	y?: number | string;
	width?: number | string;
	value?: number | string;
};

// Value label above a bar; rotated vertically when bars are too narrow for horizontal text.
function BarValueLabel({
	x,
	y,
	width,
	value,
	rotate,
	compact,
}: BarLabelProps & { rotate: boolean; compact: (v: number) => string }) {
	const v = Number(value);
	if (!Number.isFinite(v) || v === 0) return null;
	const cx = Number(x) + Number(width) / 2;
	const cy = Number(y) - 4;
	return (
		<text
			x={cx}
			y={cy}
			fontSize={10}
			className='fill-foreground'
			textAnchor={rotate ? 'start' : 'middle'}
			dominantBaseline={rotate ? 'central' : 'auto'}
			transform={rotate ? `rotate(-90 ${cx} ${cy})` : undefined}
		>
			{compact(v)}
		</text>
	);
}

function PaidSubscriptionsBarChart({
	dataKey,
	prevKey,
	compare,
	data,
	format,
	compact,
}: {
	dataKey: 'amount';
	prevKey: 'prevAmount';
	compare: boolean;
	data: ChartRow[];
	format: (value: number) => string;
	compact: (value: number) => string;
}) {
	const barCount = data.length * (compare ? 2 : 1);
	const rotate = barCount > 14;

	const renderLabel = (props: BarLabelProps) => (
		<BarValueLabel {...props} rotate={rotate} compact={compact} />
	);

	return (
		<div>
			<ChartContainer config={chartConfig} className='h-[300px] w-full'>
				<BarChart
					accessibilityLayer
					data={data}
					barGap={2}
					margin={{ top: rotate ? 44 : 20, right: 12, left: 0, bottom: 10 }}
				>
					<CartesianGrid vertical={false} />
					<YAxis
						tickLine={false}
						axisLine={false}
						tickMargin={8}
						tickFormatter={(v) => compact(Number(v))}
					/>
					<XAxis
						dataKey='label'
						tickLine={false}
						axisLine={false}
						tickMargin={10}
						minTickGap={16}
					/>
					<ChartTooltip
						cursor={false}
						content={
							<ChartTooltipContent
								labelFormatter={(_, payload) =>
									(payload?.[0]?.payload as ChartRow | undefined)?.tooltipLabel ?? ''
								}
								formatter={(value, name, item) => {
									const row = item?.payload as ChartRow | undefined;
									const isPrev = name === prevKey;
									return (
										<div className='flex w-full items-center justify-between gap-4'>
											<span className='text-muted-foreground'>
												{isPrev
													? `Previous year (${row?.prevTooltipLabel ?? ''})`
													: chartConfig[dataKey].label}
											</span>
											<span className='font-mono font-medium tabular-nums text-foreground'>
												{format(Number(value))}
											</span>
										</div>
									);
								}}
							/>
						}
					/>
					{compare && (
						<Bar
							dataKey={prevKey}
							fill={`var(--color-${prevKey})`}
							fillOpacity={0.4}
							radius={4}
						>
							<LabelList dataKey={prevKey} content={renderLabel} />
						</Bar>
					)}
					<Bar dataKey={dataKey} fill={`var(--color-${dataKey})`} radius={4}>
						<LabelList dataKey={dataKey} content={renderLabel} />
					</Bar>
					{compare && <ChartLegend content={<ChartLegendContent />} />}
				</BarChart>
			</ChartContainer>
		</div>
	);
}
