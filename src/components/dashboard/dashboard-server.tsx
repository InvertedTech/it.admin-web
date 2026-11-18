'use server';

import { getKpis, getPaidSubscriptions } from '@/app/actions/dashboard';
import { ContentKpisCards } from './content-kpis';
import { SubscriptionsKpis } from './subscriptions-kpis';
import { UsersKpis } from './users-kpis';
import { PaidSubscriptionsCard } from './paid-subscriptions-card';
import { Separator } from '../ui/separator';

export default async function DashboardServer() {
	const [{ Users, Subscriptions, Content }, paidSubscriptions] =
		await Promise.all([getKpis(), getPaidSubscriptions()]);
	// console.log(Subscriptions);
	return (
		<>
			{Users && (
				<div>
					<h2>User Metrics</h2>
					<Separator className='my-3' />

					<div className='grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 auto-rows-fr items-stretch *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card *:data-[slot=card]:shadow-xs'>
						<UsersKpis kpis={Users} />
					</div>
				</div>
			)}
			{Subscriptions && (
				<div>
					<h2>Subscription Metrics</h2>
					<Separator className='my-3' />
					<SubscriptionsKpis kpis={Subscriptions} />
				</div>
			)}
			<div>
				<h2>Paid Subscriptions</h2>
				<Separator className='my-3' />
				<PaidSubscriptionsCard
					initialReport={paidSubscriptions}
					className='w-full max-w-(--breakpoint-2xl) mx-auto bg-gradient-to-t from-primary/5 to-card dark:bg-card shadow-xs'
				/>
			</div>

			{Content && (
				<div>
					<h2>Content Metrics</h2>
					<Separator className='my-3' />

					<div className='grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-4 auto-rows-fr items-stretch *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card *:data-[slot=card]:shadow-xs'>
						<ContentKpisCards kpis={Content} />
					</div>
				</div>
			)}
		</>
	);
}
