import Link from 'next/link';
import { IconAlertTriangle, IconLock, IconUsers } from '@tabler/icons-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { fmtDateTime } from '@/lib/membership';

type Failure = { status: number; message: string };

/** Error panel for a failed dashboard API call; 403 gets a permission message instead of an error. */
export function ApiErrorState({ error, title = 'Could not load membership data' }: { error: Failure; title?: string }) {
	if (error.status === 403) {
		return (
			<Empty className='border'>
				<EmptyHeader>
					<EmptyMedia variant='icon'>
						<IconLock />
					</EmptyMedia>
					<EmptyTitle>No access</EmptyTitle>
					<EmptyDescription>
						Member-level data and exports are available to admins and owners only.
					</EmptyDescription>
				</EmptyHeader>
				<EmptyContent>
					<Button asChild variant='outline' size='sm'>
						<Link href='/'>Back to dashboard</Link>
					</Button>
				</EmptyContent>
			</Empty>
		);
	}
	return (
		<Alert variant='destructive'>
			<IconAlertTriangle />
			<AlertTitle>{title}</AlertTitle>
			<AlertDescription>{error.message}</AlertDescription>
		</Alert>
	);
}

export function NoMembersState({ filtered }: { filtered?: boolean }) {
	return (
		<Empty className='border'>
			<EmptyHeader>
				<EmptyMedia variant='icon'>
					<IconUsers />
				</EmptyMedia>
				<EmptyTitle>{filtered ? 'No members match these filters' : 'No members yet'}</EmptyTitle>
				<EmptyDescription>
					{filtered
						? 'Try widening the date range or clearing filters.'
						: 'Members will appear here once someone subscribes.'}
				</EmptyDescription>
			</EmptyHeader>
		</Empty>
	);
}

/** "Data as of …" note. Server responses are cached for up to 2 minutes. */
export function AsOf({ ts }: { ts: Parameters<typeof fmtDateTime>[0] }) {
	const txt = fmtDateTime(ts, '');
	if (!txt) return null;
	return (
		<p className='text-muted-foreground text-xs' title='Figures are cached on the server for up to 2 minutes.'>
			Data as of {txt}
		</p>
	);
}
