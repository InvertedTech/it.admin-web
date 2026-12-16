'use server';

import { DiscordBulkActionsView } from '@/components/admin/discord-bulk-actions-view';
import {
	GetDiscordBulkActionStatus,
	StartDiscordBulkAction,
	CancelDiscordBulkAction,
} from '@/app/actions/discord';
import { requireRole } from '@/lib/rbac';
import { isAdminOrHigher } from '@/lib/roleHelpers';
import { DiscordBulkAction } from '@inverted-tech/fragments/Authentication/Discord';

export default async function DiscordBulkActionsPage() {
	await requireRole(isAdminOrHigher);

	const status = await GetDiscordBulkActionStatus();

	async function startAction(action: DiscordBulkAction) {
		'use server';
		await requireRole(isAdminOrHigher);
		const res = await StartDiscordBulkAction(action);
		return { ok: Boolean(res), actions: res?.Progress ?? [] };
	}

	async function cancelAction(action: DiscordBulkAction) {
		'use server';
		await requireRole(isAdminOrHigher);
		const res = await CancelDiscordBulkAction(action);
		return { ok: Boolean(res), actions: res?.Progress ?? [] };
	}

	async function refreshStatus() {
		'use server';
		await requireRole(isAdminOrHigher);
		const res = await GetDiscordBulkActionStatus();
		return { ok: Boolean(res), actions: res?.Progress ?? [] };
	}

	return (
		<DiscordBulkActionsView
			initialActions={status?.Progress ?? []}
			startAction={startAction}
			cancelAction={cancelAction}
			refreshStatus={refreshStatus}
		/>
	);
}
