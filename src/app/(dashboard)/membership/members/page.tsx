import Link from 'next/link';
import { IconArrowLeft } from '@tabler/icons-react';
import type { MemberSummary } from '@inverted-tech/fragments/Dashboard';
import { getMembershipReport, listMembers } from '@/app/actions/membership';
import { Button } from '@/components/ui/button';
import { MembersFilterBar } from '@/components/membership/members-filter-bar';
import { MembersPagination } from '@/components/membership/members-pagination';
import { MembersTable, type MemberRow } from '@/components/membership/members-table';
import { ApiErrorState, NoMembersState } from '@/components/membership/states';
import {
	fmtCents,
	fmtCount,
	fmtDate,
	num,
	parseMembersFilters,
	parseMembershipFilters,
	type SearchParamsRecord,
} from '@/lib/membership';
import { requireRole } from '@/lib/rbac';
import { canViewMemberData } from '@/lib/roleHelpers';

export const dynamic = 'force-dynamic';

function toRow(m: MemberSummary): MemberRow {
	return {
		userId: m.UserID,
		userName: m.UserName,
		displayName: m.DisplayName,
		email: m.Email,
		status: m.Status,
		tier: m.PlanName || m.PlanId || 'Other',
		currentAmount: num(m.CurrentAmountCents) ? fmtCents(m.CurrentAmountCents) : '—',
		firstSubscribed: fmtDate(m.FirstSubscribedOnUTC),
		memberSince: fmtDate(m.MemberSinceUTC),
		accessEnds: fmtDate(m.AccessEndsOnUTC),
		timesSubscribed: fmtCount(m.TimesSubscribed),
		tenureDays: fmtCount(m.TenureDays),
		totalPaid: fmtCents(m.TotalPaidCents),
		lastPayment: fmtDate(m.LastPaymentOnUTC),
	};
}

export default async function MembersPage({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
	await requireRole(canViewMemberData);
	const filters = parseMembersFilters(await searchParams);

	// The report supplies the tier list for the filter; a failure there just leaves the tier select empty.
	const [result, tierSource] = await Promise.all([
		listMembers(filters),
		getMembershipReport(parseMembershipFilters({})),
	]);
	const tiers = tierSource.ok ? (tierSource.data.Report?.Tiers ?? []) : [];

	const filtered =
		filters.status !== 'all' ||
		!!filters.planId ||
		!!filters.q ||
		!!filters.joinedAfter ||
		!!filters.joinedBefore ||
		filters.returning;

	return (
		<div className='space-y-4'>
			<div className='flex flex-wrap items-start justify-between gap-4'>
				<div>
					<h1 className='text-3xl font-bold tracking-tight'>Member list</h1>
					<p className='text-muted-foreground mt-1'>
						Subscribers by most recent membership start. Dates are UTC.
					</p>
				</div>
				<Button asChild variant='outline' size='sm'>
					<Link href='/'>
						<IconArrowLeft className='size-4' /> Dashboard
					</Link>
				</Button>
			</div>

			<MembersFilterBar filters={filters} tiers={tiers} />

			{!result.ok ? (
				<ApiErrorState error={result} title='Could not load members' />
			) : result.data.Members.length === 0 ? (
				<>
					<NoMembersState filtered={filtered || filters.page > 1} />
					{filters.page > 1 && (
						<MembersPagination filters={filters} total={num(result.data.TotalCount)} shown={0} />
					)}
				</>
			) : (
				<>
					<MembersTable rows={result.data.Members.map(toRow)} />
					<MembersPagination
						filters={filters}
						total={num(result.data.TotalCount)}
						shown={result.data.Members.length}
					/>
				</>
			)}
		</div>
	);
}
