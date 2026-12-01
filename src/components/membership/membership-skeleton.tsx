import { Skeleton } from '@/components/ui/skeleton';

/** Placeholder while the membership section of the dashboard loads. */
export function MembershipSkeleton() {
	return (
		<div className='space-y-6'>
			<div className='space-y-2'>
				<Skeleton className='h-6 w-40' />
				<Skeleton className='h-4 w-80' />
			</div>
			<Skeleton className='h-8 w-full max-w-3xl' />
			<div className='grid grid-cols-1 gap-4 @xl/main:grid-cols-2 @5xl/main:grid-cols-5'>
				{Array.from({ length: 10 }).map((_, i) => (
					<Skeleton key={i} className='h-40' />
				))}
			</div>
			<div className='grid grid-cols-1 gap-4 @5xl/main:grid-cols-2'>
				{Array.from({ length: 4 }).map((_, i) => (
					<Skeleton key={i} className='h-80' />
				))}
			</div>
		</div>
	);
}
