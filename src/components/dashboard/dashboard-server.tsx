'use server';

import { getKpis, getPaidSubscriptions } from '@/app/actions/dashboard';
import { ContentKpisCards } from './content-kpis';
import { SubscriptionsKpis } from './subscriptions-kpis';
import { UsersKpis } from './users-kpis';
import { PaidSubscriptionsCard } from './paid-subscriptions-card';
import { TopPlansByRevenueCard } from './top-plans-card';
import { Separator } from '../ui/separator';
import { ApiErrorState, AsOf } from '../membership/states';

const GRID =
	'grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 auto-rows-fr items-stretch *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card *:data-[slot=card]:shadow-xs';

function Missing({ what }: { what: string }) {
	return <p className='text-muted-foreground text-sm'>No {what} metrics were returned by the API.</p>;
}

export default async function DashboardServer() {
	const [{ kpis, error }, paidSubscriptions] = await Promise.all([getKpis(), getPaidSubscriptions()]);
	const { Users, Subscriptions, Content, AsOfUTC } = kpis;

	return (
		<>
			{AsOfUTC && <AsOf ts={AsOfUTC} />}

			{error && (
				<ApiErrorState
					title='Could not load dashboard metrics'
					error={{ status: /\b403\b/.test(error) ? 403 : 0, message: error }}
				/>
			)}

			<div>
				<h2>User Metrics</h2>
				<Separator className='my-3' />
				{Users ? (
					<div className={GRID}>
						<UsersKpis kpis={Users} />
					</div>
				) : (
					!error && <Missing what='user' />
				)}
			</div>

			<div>
				<h2>Subscription Metrics</h2>
				<Separator className='my-3' />
				{Subscriptions ? (
					<div className='space-y-6'>
						<SubscriptionsKpis kpis={Subscriptions} />
						<TopPlansByRevenueCard
							plans={Subscriptions.TopPlansByRevenue}
							className='w-full max-w-(--breakpoint-2xl) mx-auto bg-gradient-to-t from-primary/5 to-card dark:bg-card shadow-xs'
						/>
					</div>
				) : (
					!error && <Missing what='subscription' />
				)}
			</div>

			<div>
				<h2>Paid Subscriptions</h2>
				<Separator className='my-3' />
				{paidSubscriptions ? (
					<PaidSubscriptionsCard
						initialReport={paidSubscriptions}
						className='w-full max-w-(--breakpoint-2xl) mx-auto bg-gradient-to-t from-primary/5 to-card dark:bg-card shadow-xs'
					/>
				) : (
					<p className='text-muted-foreground text-sm'>Could not load paid subscriptions.</p>
				)}
			</div>

			<div>
				<h2>Content Metrics</h2>
				<Separator className='my-3' />
				{Content ? (
					<div className={GRID}>
						<ContentKpisCards kpis={Content} />
					</div>
				) : (
					!error && <Missing what='content' />
				)}
			</div>
		</>
	);
}
