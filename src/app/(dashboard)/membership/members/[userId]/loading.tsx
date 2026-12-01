import { Skeleton } from '@/components/ui/skeleton';

export default function Loading() {
	return (
		<div className='space-y-4'>
			<Skeleton className='h-8 w-32' />
			<Skeleton className='h-40 w-full' />
			<div className='grid grid-cols-1 gap-4 @5xl/main:grid-cols-[2fr_3fr]'>
				<Skeleton className='h-96' />
				<Skeleton className='h-96' />
			</div>
			<Skeleton className='h-64 w-full' />
		</div>
	);
}
