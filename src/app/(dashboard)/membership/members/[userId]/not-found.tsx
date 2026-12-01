import Link from 'next/link';
import { IconUserQuestion } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';

export default function MemberNotFound() {
	return (
		<Empty className='border'>
			<EmptyHeader>
				<EmptyMedia variant='icon'>
					<IconUserQuestion />
				</EmptyMedia>
				<EmptyTitle>No membership history</EmptyTitle>
				<EmptyDescription>This user has no subscriptions, or the user ID is wrong.</EmptyDescription>
			</EmptyHeader>
			<EmptyContent>
				<Button asChild variant='outline' size='sm'>
					<Link href='/membership/members'>Back to member list</Link>
				</Button>
			</EmptyContent>
		</Empty>
	);
}
