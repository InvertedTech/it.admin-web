import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
	return (
		<div className='space-y-4'>
			<div className='space-y-2'>
				<Skeleton className='h-9 w-48' />
				<Skeleton className='h-4 w-72' />
			</div>
			<Skeleton className='h-8 w-full max-w-4xl' />
			<div className='space-y-2'>
				{Array.from({ length: 12 }).map((_, i) => (
					<Skeleton key={i} className='h-10 w-full' />
				))}
			</div>
		</div>
	);
}
