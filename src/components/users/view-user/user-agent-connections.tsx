'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Bot, Unplug } from 'lucide-react';
import type { AgentConnectionRecord } from '@inverted-tech/fragments/Authentication/OAuth';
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

const fmtDate = (value: unknown) => {
	const d = tsToDate(value);
	return d ? d.toLocaleDateString() : '-';
};

const fmtDateTime = (value: unknown) => {
	const d = tsToDate(value);
	return d ? d.toLocaleString() : 'never';
};

export function UserAgentConnections({
	connections,
	revokeAction,
	revokeAllAction,
	description = 'AI apps connected to this account',
	emptyDescription = "This user hasn't connected any AI apps.",
}: {
	connections?: AgentConnectionRecord[];
	revokeAction: (connectionId: string) => Promise<ActionResult>;
	revokeAllAction?: () => Promise<ActionResult>;
	description?: string;
	emptyDescription?: string;
}) {
	const [pending, startTransition] = useTransition();
	const items = connections ?? [];

	const run = (
		action: () => Promise<ActionResult>,
		success: string,
		failure: string,
	) => {
		startTransition(async () => {
			try {
				const res = await action();
				if (res?.ok) toast.success(success);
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
						<Bot className='size-4' />
						Connected agents
						{items.length ? (
							<Badge variant='secondary'>{items.length}</Badge>
						) : null}
					</CardTitle>
					<CardDescription>{description}</CardDescription>
				</div>
				{revokeAllAction && items.length ? (
					<AlertDialog>
						<AlertDialogTrigger asChild>
							<Button
								type='button'
								variant='destructive'
								size='sm'
								disabled={pending}
							>
								Revoke all
							</Button>
						</AlertDialogTrigger>
						<AlertDialogContent>
							<AlertDialogHeader>
								<AlertDialogTitle>Revoke all agents?</AlertDialogTitle>
								<AlertDialogDescription>
									Every connected AI app loses access within seconds: its
									current token stops working immediately and it has to
									connect again.
								</AlertDialogDescription>
							</AlertDialogHeader>
							<AlertDialogFooter>
								<AlertDialogCancel>Cancel</AlertDialogCancel>
								<AlertDialogAction
									className='bg-destructive text-white hover:bg-destructive/90'
									onClick={() =>
										run(
											revokeAllAction,
											'All agents revoked',
											'Failed to revoke agents',
										)
									}
								>
									Revoke all
								</AlertDialogAction>
							</AlertDialogFooter>
						</AlertDialogContent>
					</AlertDialog>
				) : null}
			</CardHeader>
			<CardContent>
				{items.length ? (
					<div className='space-y-2'>
						{items.map((connection) => (
							<div
								key={connection.ConnectionID}
								className='flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2'
							>
								<div className='min-w-0'>
									<div className='text-sm font-medium'>
										{connection.ClientName || connection.ClientID}
									</div>
									<div className='text-muted-foreground text-xs'>
										Connected {fmtDate(connection.ConnectedOnUTC)} · Last used{' '}
										{fmtDateTime(connection.LastUsedOnUTC)}
									</div>
								</div>
								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button
											type='button'
											variant='destructive'
											size='sm'
											disabled={pending}
										>
											<Unplug className='size-4' />
											Revoke
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent>
										<AlertDialogHeader>
											<AlertDialogTitle>Revoke this agent?</AlertDialogTitle>
											<AlertDialogDescription>
												The app loses access within seconds: its current token
												stops working immediately and it has to connect again.
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter>
											<AlertDialogCancel>Cancel</AlertDialogCancel>
											<AlertDialogAction
												className='bg-destructive text-white hover:bg-destructive/90'
												onClick={() =>
													run(
														() => revokeAction(connection.ConnectionID),
														'Agent revoked',
														'Failed to revoke agent',
													)
												}
											>
												Revoke
											</AlertDialogAction>
										</AlertDialogFooter>
									</AlertDialogContent>
								</AlertDialog>
							</div>
						))}
					</div>
				) : (
					<Empty>
						<EmptyHeader>
							<EmptyTitle>No connected agents</EmptyTitle>
							<EmptyDescription>{emptyDescription}</EmptyDescription>
						</EmptyHeader>
					</Empty>
				)}
			</CardContent>
		</Card>
	);
}
