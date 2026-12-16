'use client';

import { useTransition, type ReactNode } from 'react';
import { toast } from 'sonner';
import { Link2, RefreshCw, Unplug } from 'lucide-react';
import {
	DiscordConnectionStatus,
	type DiscordLinkRecord,
} from '@inverted-tech/fragments/Authentication/Discord';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from '@/components/ui/empty';
import { tsToDate } from '@/lib/utils';

type ActionResult = { ok: boolean; message?: string };

// The API returns enum values as names ("Linked"); typed code uses numbers.
function normalizeStatus(status: unknown): DiscordConnectionStatus {
	if (typeof status === 'number') return status;
	if (typeof status === 'string' && status in DiscordConnectionStatus)
		return DiscordConnectionStatus[status as keyof typeof DiscordConnectionStatus] as DiscordConnectionStatus;
	return DiscordConnectionStatus.NotConfigured;
}

const fmtDateTime = (value: unknown) => {
	const d = tsToDate(value);
	return d ? d.toLocaleString() : '-';
};

function Detail({ label, children }: { label: string; children: ReactNode }) {
	return (
		<div className='space-y-0.5'>
			<div className='text-muted-foreground text-xs'>{label}</div>
			<div className='text-sm break-all'>{children}</div>
		</div>
	);
}

export function UserDiscordConnection({
	status,
	record,
	errorMessage,
	pushTierAction,
	unlinkAction,
}: {
	status?: unknown;
	record?: DiscordLinkRecord;
	errorMessage?: string;
	pushTierAction: () => Promise<ActionResult>;
	unlinkAction: () => Promise<ActionResult>;
}) {
	const [pending, startTransition] = useTransition();
	const state = normalizeStatus(status);
	const linked = state === DiscordConnectionStatus.Linked && record;
	const tokenExpired = linked && (tsToDate(record.TokenExpiresOnUTC)?.getTime() ?? 0) < Date.now();

	const run = (action: () => Promise<ActionResult>, success: string, failure: string) => {
		startTransition(async () => {
			try {
				const res = await action();
				if (res?.ok) toast.success(res.message || success);
				else toast.error(res?.message || failure);
			} catch {
				toast.error(failure);
			}
		});
	};

	return (
		<Card>
			<CardHeader className='flex flex-row items-start justify-between gap-3'>
				<div className='space-y-1'>
					<CardTitle className='flex items-center gap-2'>
						<Link2 className='size-4' />
						Discord
						{linked ? (
							record.LastError ? (
								<Badge variant='destructive'>Sync pending</Badge>
							) : (
								<Badge variant='secondary'>Linked</Badge>
							)
						) : null}
					</CardTitle>
					<CardDescription>Linked roles connection for this account</CardDescription>
				</div>
				{linked ? (
					<div className='flex shrink-0 items-center gap-2'>
						<Button
							type='button'
							variant='outline'
							size='sm'
							disabled={pending}
							onClick={() => run(pushTierAction, 'Tier pushed', 'Failed to push tier')}
						>
							<RefreshCw className='size-4' />
							Re-push tier
						</Button>
						<AlertDialog>
							<AlertDialogTrigger asChild>
								<Button type='button' variant='destructive' size='sm' disabled={pending}>
									<Unplug className='size-4' />
									Unlink
								</Button>
							</AlertDialogTrigger>
							<AlertDialogContent>
								<AlertDialogHeader>
									<AlertDialogTitle>Unlink this Discord account?</AlertDialogTitle>
									<AlertDialogDescription>
										Their linked roles are removed in Discord and the link is deleted. They can link
										again from their account.
									</AlertDialogDescription>
								</AlertDialogHeader>
								<AlertDialogFooter>
									<AlertDialogCancel>Cancel</AlertDialogCancel>
									<AlertDialogAction
										className='bg-destructive text-white hover:bg-destructive/90'
										onClick={() => run(unlinkAction, 'Discord unlinked', 'Failed to unlink Discord')}
									>
										Unlink
									</AlertDialogAction>
								</AlertDialogFooter>
							</AlertDialogContent>
						</AlertDialog>
					</div>
				) : null}
			</CardHeader>
			<CardContent>
				{errorMessage ? (
					<div className='text-destructive text-sm'>{errorMessage}</div>
				) : linked ? (
					<div className='space-y-4'>
						<div className='grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3'>
							<Detail label='Discord account'>
								{record.DiscordUserName ? `@${record.DiscordUserName}` : record.DiscordUserID}
							</Detail>
							<Detail label='Discord user ID'>{record.DiscordUserID}</Detail>
							<Detail label='Linked'>{fmtDateTime(record.LinkedOnUTC)}</Detail>
							<Detail label='Tier pushed'>
								{record.PushedOnUTC ? `$${record.PushedTier}/month` : 'Not pushed yet'}
							</Detail>
							<Detail label='Last pushed'>{fmtDateTime(record.PushedOnUTC)}</Detail>
							<Detail label='Member since (pushed)'>
								{record.PushedMemberSinceUTC
									? fmtDateTime(record.PushedMemberSinceUTC)
									: 'No ongoing membership'}
							</Detail>
							<Detail label='Token expires'>
								{fmtDateTime(record.TokenExpiresOnUTC)}
								{tokenExpired ? ' (refreshes on next push)' : ''}
							</Detail>
						</div>
						{record.LastError ? (
							<div className='rounded-md border border-destructive/40 p-3'>
								<div className='text-destructive text-xs font-medium'>Last error</div>
								<div className='text-sm break-all'>{record.LastError}</div>
							</div>
						) : null}
					</div>
				) : (
					<Empty>
						<EmptyHeader>
							<EmptyTitle>
								{state === DiscordConnectionStatus.NotLinked ? 'Not linked' : 'Discord is not configured'}
							</EmptyTitle>
							<EmptyDescription>
								{state === DiscordConnectionStatus.NotLinked
									? "This user hasn't linked a Discord account."
									: 'Discord linked roles is turned off or missing settings on this server.'}
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				)}
			</CardContent>
		</Card>
	);
}
