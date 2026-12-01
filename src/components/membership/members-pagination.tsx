'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MEMBERS_PAGE_SIZES, fmtCount, membersFiltersToSearch, type MembersFilters } from '@/lib/membership';

export function MembersPagination({ filters, total, shown }: { filters: MembersFilters; total: number; shown: number }) {
	const router = useRouter();
	const pathname = usePathname();
	const pages = Math.max(1, Math.ceil(total / filters.pageSize));
	const from = total === 0 ? 0 : (filters.page - 1) * filters.pageSize + 1;
	const to = (filters.page - 1) * filters.pageSize + shown;
	const href = (page: number) => {
		const qs = membersFiltersToSearch({ ...filters, page });
		return qs ? `${pathname}?${qs}` : pathname;
	};

	return (
		<div className='flex flex-wrap items-center justify-between gap-3 text-sm'>
			<span className='text-muted-foreground'>
				{total === 0 ? 'No members' : `Showing ${fmtCount(from)}–${fmtCount(to)} of ${fmtCount(total)}`}
			</span>
			<div className='flex items-center gap-2'>
				<span className='text-muted-foreground'>Rows</span>
				<Select
					value={String(filters.pageSize)}
					onValueChange={(v) => {
						const qs = membersFiltersToSearch({ ...filters, page: 1, pageSize: Number(v) });
						router.push(qs ? `${pathname}?${qs}` : pathname);
					}}
				>
					<SelectTrigger size='sm' className='w-20' aria-label='Rows per page'>
						<SelectValue />
					</SelectTrigger>
					<SelectContent>
						{MEMBERS_PAGE_SIZES.map((n) => (
							<SelectItem key={n} value={String(n)}>
								{n}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
				<span className='text-muted-foreground px-2'>
					Page {fmtCount(filters.page)} of {fmtCount(pages)}
				</span>
				<Button asChild={filters.page > 1} variant='outline' size='icon-sm' disabled={filters.page <= 1} aria-label='Previous page'>
					{filters.page > 1 ? (
						<Link href={href(filters.page - 1)}>
							<IconChevronLeft />
						</Link>
					) : (
						<IconChevronLeft />
					)}
				</Button>
				<Button asChild={filters.page < pages} variant='outline' size='icon-sm' disabled={filters.page >= pages} aria-label='Next page'>
					{filters.page < pages ? (
						<Link href={href(filters.page + 1)}>
							<IconChevronRight />
						</Link>
					) : (
						<IconChevronRight />
					)}
				</Button>
			</div>
		</div>
	);
}
