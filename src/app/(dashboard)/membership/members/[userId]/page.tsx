import Link from 'next/link';
import { notFound } from 'next/navigation';
import { IconArrowLeft } from '@tabler/icons-react';
import { getMemberHistory } from '@/app/actions/membership';
import { Button } from '@/components/ui/button';
import {
	MemberHeader,
	MemberPaymentsTable,
	MemberPeriods,
	MemberSubscriptionsTable,
	MemberTimeline,
} from '@/components/membership/member-detail';
import { ApiErrorState } from '@/components/membership/states';
import { requireRole } from '@/lib/rbac';
import { canViewMemberData } from '@/lib/roleHelpers';

export const dynamic = 'force-dynamic';

export default async function MemberDetailPage({ params }: { params: Promise<{ userId: string }> }) {
	await requireRole(canViewMemberData);
	const { userId } = await params;
	const result = await getMemberHistory(userId);

	if (!result.ok && result.status === 404) notFound();

	return (
		<div className='space-y-4'>
			<Button asChild variant='ghost' size='sm' className='-ml-2'>
				<Link href='/membership/members'>
					<IconArrowLeft className='size-4' /> Member list
				</Link>
			</Button>

			{!result.ok ? (
				<ApiErrorState error={result} title='Could not load member history' />
			) : (
				<>
					<MemberHeader history={result.data} canExport />
					<div className='grid grid-cols-1 gap-4 @5xl/main:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]'>
						<MemberTimeline events={result.data.Events} />
						<div className='space-y-4'>
							<MemberPeriods spells={result.data.Memberships} />
							<MemberPaymentsTable history={result.data} />
						</div>
					</div>
					<MemberSubscriptionsTable history={result.data} />
				</>
			)}
		</div>
	);
}
