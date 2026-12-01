'use client';

import { Cell, Label, Pie, PieChart } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { fmtCount, fmtRate } from '@/lib/membership';
import { tierColor } from './tier-colors';

export type TierShare = { key: string; name: string; active: number; share: number };


export function TierShareChart({ tiers, totalActive }: { tiers: TierShare[]; totalActive: number }) {
	const config = Object.fromEntries(
		tiers.map((t, i) => [t.key, { label: t.name, color: tierColor(i) }]),
	) satisfies ChartConfig;
	const data = tiers.filter((t) => t.share > 0);

	if (data.length === 0) {
		return <p className='text-muted-foreground py-10 text-center text-sm'>No active members at period end.</p>;
	}

	return (
		<ChartContainer config={config} className='mx-auto aspect-square h-[240px]'>
			<PieChart>
				<ChartTooltip
					content={
						<ChartTooltipContent
							hideLabel
							formatter={(_, __, item) => {
								const t = item.payload as TierShare;
								return (
									<div className='flex w-full items-center justify-between gap-4'>
										<span className='text-muted-foreground'>{t.name}</span>
										<span className='font-mono tabular-nums'>
											{fmtCount(t.active)} · {fmtRate(t.share)}
										</span>
									</div>
								);
							}}
						/>
					}
				/>
				<Pie data={data} dataKey='share' nameKey='key' innerRadius={64} strokeWidth={2}>
					{data.map((t) => (
						<Cell key={t.key} fill={tierColor(tiers.indexOf(t))} />
					))}
					<Label
						content={({ viewBox }) => {
							if (!viewBox || !('cx' in viewBox)) return null;
							return (
								<text x={viewBox.cx} y={viewBox.cy} textAnchor='middle' dominantBaseline='middle'>
									<tspan x={viewBox.cx} y={viewBox.cy} className='fill-foreground text-2xl font-semibold'>
										{fmtCount(totalActive)}
									</tspan>
									<tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 22} className='fill-muted-foreground text-xs'>
										active
									</tspan>
								</text>
							);
						}}
					/>
				</Pie>
			</PieChart>
		</ChartContainer>
	);
}
