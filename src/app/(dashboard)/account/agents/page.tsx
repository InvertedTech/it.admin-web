'use server';
import { revalidatePath } from 'next/cache';
import {
	getOwnAgentConnections,
	revokeOwnAgentConnection,
} from '@/app/actions/auth';
import { UserAgentConnections } from '@/components/users/view-user/user-agent-connections';
import { isApiError } from '@/lib/apiError';
import { requireRole } from '@/lib/rbac';
import {
	isCommentModeratorOrHigher,
	isWriterOrHigher,
} from '@/lib/roleHelpers';

export default async function OwnAgentConnectionsPage() {
	await requireRole(
		(roles) => isWriterOrHigher(roles) || isCommentModeratorOrHigher(roles),
	);
	const connections = (await getOwnAgentConnections()).Connections ?? [];

	async function revokeAction(connectionId: string) {
		'use server';
		const res = await revokeOwnAgentConnection(connectionId);
		if (isApiError(res?.Error)) {
			return {
				ok: false,
				message: res.Error?.Message || 'Failed to revoke agent',
			};
		}
		revalidatePath('/account/agents');
		return { ok: true };
	}

	return (
		<div>
			<div className='space-y-1 mb-6'>
				<h1 className='text-2xl font-semibold tracking-tight'>
					Connected agents
				</h1>
				<p className='text-muted-foreground'>
					AI apps you have connected to this site. They act with your account.
				</p>
			</div>
			<UserAgentConnections
				connections={connections}
				revokeAction={revokeAction}
				description='AI apps connected to your account'
				emptyDescription="You haven't connected any AI apps."
			/>
		</div>
	);
}
