'use client';

import * as React from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { IconSearch } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { STATUS_OPTIONS, membersFiltersToSearch, type MembersFilters, type StatusKey } from '@/lib/membership';
import { DatePicker } from './date-pickers';

const ALL = '__all__';

export function MembersFilterBar({
	filters,
	tiers,
}: {
	filters: MembersFilters;
	tiers: { PlanId: string; PlanName: string }[];
}) {
	const router = useRouter();
	const pathname = usePathname();
	const [pending, startTransition] = React.useTransition();
	const [search, setSearch] = React.useState(filters.q ?? '');

	// Keep the input in sync when the URL changes (back/forward, clear filters).
	React.useEffect(() => setSearch(filters.q ?? ''), [filters.q]);

	const push = React.useCallback(
		(patch: Partial<MembersFilters>) => {
			const qs = membersFiltersToSearch({ ...filters, ...patch, page: 1 });
			startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
		},
		[filters, pathname, router],
	);

	// Debounced search.
	React.useEffect(() => {
		const q = search.trim() || undefined;
		if (q === filters.q) return;
		const t = setTimeout(() => push({ q }), 350);
		return () => clearTimeout(t);
	}, [search, filters.q, push]);

	const tierOptions = tiers.filter((t) => t.PlanId);
	if (filters.planId && !tierOptions.some((t) => t.PlanId === filters.planId)) {
		tierOptions.push({ PlanId: filters.planId, PlanName: filters.planId });
	}

	const anyFilter =
		filters.status !== 'all' ||
		!!filters.planId ||
		!!filters.q ||
		!!filters.joinedAfter ||
		!!filters.joinedBefore ||
		filters.returning;

	return (
		<div className='flex flex-wrap items-center gap-2'>
			<div className='relative w-full max-w-xs'>
				<IconSearch className='text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2' />
				<Input
					value={search}
					onChange={(e) => setSearch(e.target.value)}
					placeholder='Name, email or user ID'
					className='h-8 pl-8'
					aria-label='Search members'
				/>
			</div>

			<Select value={filters.status} onValueChange={(v) => push({ status: v as StatusKey })}>
				<SelectTrigger size='sm' className='w-36' aria-label='Status'>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					{STATUS_OPTIONS.map((o) => (
						<SelectItem key={o.key} value={o.key}>
							{o.label}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			<Select value={filters.planId ?? ALL} onValueChange={(v) => push({ planId: v === ALL ? undefined : v })}>
				<SelectTrigger size='sm' className='w-40' aria-label='Tier'>
					<SelectValue />
				</SelectTrigger>
				<SelectContent>
					<SelectItem value={ALL}>All tiers</SelectItem>
					{tierOptions.map((t) => (
						<SelectItem key={t.PlanId} value={t.PlanId}>
							{t.PlanName || t.PlanId}
						</SelectItem>
					))}
				</SelectContent>
			</Select>

			<DatePicker value={filters.joinedAfter} onChange={(v) => push({ joinedAfter: v })} placeholder='Joined after' />
			<DatePicker value={filters.joinedBefore} onChange={(v) => push({ joinedBefore: v })} placeholder='Joined before' />

			<div className='flex items-center gap-2 px-1'>
				<Switch id='returning-only' checked={filters.returning} onCheckedChange={(v) => push({ returning: v })} />
				<Label htmlFor='returning-only' className='text-sm whitespace-nowrap'>
					Returning only
				</Label>
			</div>

			{anyFilter && (
				<Button
					variant='ghost'
					size='sm'
					onClick={() => {
						setSearch('');
						startTransition(() => router.push(pathname, { scroll: false }));
					}}
				>
					Clear filters
				</Button>
			)}
			{pending && <Spinner className='size-4' />}
		</div>
	);
}
