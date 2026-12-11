'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Trash2 } from 'lucide-react';
import type { OAuthClientRecord } from '@inverted-tech/fragments/Authentication/OAuth';
import { adminDeleteOAuthClient } from '@/app/actions/auth';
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
import { isApiError } from '@/lib/apiError';
import { tsToDate } from '@/lib/utils';

const fmtDate = (value: unknown, fallback: string) => {
	const d = tsToDate(value);
	return d ? d.toLocaleString() : fallback;
};

const truncateId = (id: string) =>
	id.length > 16 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;

export function McpRegisteredClients({
	clients,
}: {
	clients: OAuthClientRecord[];
}) {
	const router = useRouter();
	const [pending, startTransition] = useTransition();
	const [deletingId, setDeletingId] = useState<string | null>(null);

	const deleteClient = (client: OAuthClientRecord) => {
		setDeletingId(client.ClientID);
		startTransition(async () => {
			try {
				const res = await adminDeleteOAuthClient(client.ClientID);
				if (isApiError(res?.Error)) {
					toast.error(res?.Error?.Message || 'Failed to delete client');
					return;
				}
				toast.success('Client deleted');
				router.refresh();
			} catch {
				toast.error('Failed to delete client');
			} finally {
				setDeletingId(null);
			}
		});
	};

	return (
		<Card>
			<CardHeader>
				<CardTitle>Registered clients</CardTitle>
				<CardDescription>
					AI apps that have registered to sign people in. Deleting one
					disconnects everyone who connected through it.
				</CardDescription>
			</CardHeader>
			<CardContent>
				{clients.length ? (
					<div className='space-y-2'>
						{clients.map((client) => (
							<div
								key={client.ClientID}
								className='flex flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2'
							>
								<div className='min-w-0'>
									<div className='text-sm font-medium'>
										{client.ClientName || 'Unnamed client'}
									</div>
									<div
										className='text-muted-foreground font-mono text-xs'
										title={client.ClientID}
									>
										{truncateId(client.ClientID)}
									</div>
									<div className='text-muted-foreground text-xs'>
										Created {fmtDate(client.CreatedOnUTC, '-')} · Last used{' '}
										{fmtDate(client.LastUsedOnUTC, 'never')}
									</div>
								</div>
								<AlertDialog>
									<AlertDialogTrigger asChild>
										<Button
											type='button'
											variant='destructive'
											size='sm'
											disabled={pending && deletingId === client.ClientID}
										>
											<Trash2 className='size-4' />
											Delete
										</Button>
									</AlertDialogTrigger>
									<AlertDialogContent>
										<AlertDialogHeader>
											<AlertDialogTitle>Delete this client?</AlertDialogTitle>
											<AlertDialogDescription>
												Everyone who connected through it is disconnected and
												has to connect again.
											</AlertDialogDescription>
										</AlertDialogHeader>
										<AlertDialogFooter>
											<AlertDialogCancel>Cancel</AlertDialogCancel>
											<AlertDialogAction
												className='bg-destructive text-white hover:bg-destructive/90'
												onClick={() => deleteClient(client)}
											>
												Delete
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
							<EmptyTitle>No clients</EmptyTitle>
							<EmptyDescription>
								Clients appear here the first time someone connects an AI app.
							</EmptyDescription>
						</EmptyHeader>
					</Empty>
				)}
			</CardContent>
		</Card>
	);
}
