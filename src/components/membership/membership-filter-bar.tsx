'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Spinner } from '@/components/ui/spinner';
import {
	GRANULARITY_OPTIONS,
	RANGE_OPTIONS,
	isCustomRange,
	membershipFiltersToExportQuery,
	membershipFiltersToSearch,
	type GranularityKey,
	type MembershipFilters,
	type RangeKey,
} from '@/lib/membership';
import { DateRangePicker } from './date-pickers';
import { ExportButton } from './export-button';

const ALL_TIERS = '__all__';

export function MembershipFilterBar({
	filters,
	tiers,
	canExport,
}: {
	filters: MembershipFilters;
	tiers: { PlanId: string; PlanName: string }[];
	canExport: boolean;
}) {
	const router = useRouter();
	const pathname = usePathname();
	const [pending, startTransition] = React.useTransition();

	const push = (next: MembershipFilters) => {
		const qs = membershipFiltersToSearch(next);
		startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
	};

	const custom = isCustomRange(filters);
	const tierOptions = React.useMemo(() => {
		const list = tiers.filter((t) => t.PlanId);
		if (filters.planId && !list.some((t) => t.PlanId === filters.planId)) {
			list.push({ PlanId: filters.planId, PlanName: filters.planId });
		}
		return list;
	}, [tiers, filters.planId]);

	return (
		<div className='flex flex-wrap items-center gap-2'>
			<ToggleGroup
				type='single'
				variant='outline'
				size='sm'
				value={custom ? '' : filters.range}
				onValueChange={(v) => {
					if (!v) return;
					push({ ...filters, range: v as RangeKey, start: undefined, end: undefined });
				}}
				aria-label='Date range'
			>
				{RANGE_OPTIONS.map((o) => (
					<ToggleGroupItem key={o.key} value={o.key} className='!px-3'>
						{o.label}
					</ToggleGroupItem>
				))}
			</ToggleGroup>

			<DateRangePicker
				start={filters.start}
				end={filters.end}
				active={custom}
				onApply={(start, end) => push({ ...filters, start, end })}
			/>

			<Select
				value={filters.granularity}
				onValueChange={(v) => push({ ...filters, granularity: v as GranularityKey })}
			>
				<SelectTrigger size='sm' className='w-32' aria-label='Granularity'>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{GRANULARITY_OPTIONS.map((o) => (
						<SelectItem key={o.key} value={o.key}>
							{o.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			<Select
				value={filters.planId ?? ALL_TIERS}
				onValueChange={(v) => push({ ...filters, planId: v === ALL_TIERS ? undefined : v })}
			>
				<SelectTrigger size='sm' className='w-44' aria-label='Tier'>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value={ALL_TIERS}>All tiers</SelectItem>
					{tierOptions.map((t) => (
						<SelectItem key={t.PlanId} value={t.PlanId}>
							{t.PlanName || t.PlanId}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			{pending && <Spinner className='size-4' />}

			{canExport && (
				<div className='ml-auto'>
					<ExportButton
						href={`/api/dashboard/export/membership?${membershipFiltersToExportQuery(filters)}`}
						fallbackName='membership-report.xlsx'
					/>
				</div>
			)}
		</div>
	);
}
