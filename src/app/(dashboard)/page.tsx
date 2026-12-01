'use server';
import { Suspense } from 'react';
import { requireAnyRole } from '@/lib/rbac';
import { getSession } from '@/lib/cookies';
import { canViewMemberData } from '@/lib/roleHelpers';
import { parseMembershipFilters, type SearchParamsRecord } from '@/lib/membership';
import DashboardServer from '@/components/dashboard/dashboard-server';
import { RecentContentServer } from '@/components/dashboard/recent-content-server';
import { ContentWeekViewServer } from '@/components/dashboard/content-week-view-server';
import { MembershipOverview } from '@/components/membership/membership-overview';
import { MembershipSkeleton } from '@/components/membership/membership-skeleton';

export default async function Page({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
	await requireAnyRole();
	const filters = parseMembershipFilters(await searchParams);
	const session = await getSession();
	const canSeeMembers = canViewMemberData(session?.roles ?? []);

	return (
		<div>
			<div className='space-y-6'>
				<Suspense fallback={<MembershipSkeleton />}>
					<MembershipOverview filters={filters} canSeeMembers={canSeeMembers} />
				</Suspense>
				<DashboardServer />
				<ContentWeekViewServer />
				<RecentContentServer />
			</div>
		</div>
	);
}
