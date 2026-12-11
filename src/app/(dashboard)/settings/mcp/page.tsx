'use server';
import { adminListOAuthClients } from '@/app/actions/auth';
import { getAdminSettings, getOwnerSettings } from '@/app/actions/settings';
import { McpSettingsForm } from '@/components/forms/mcp-settings-form';
import { getSession } from '@/lib/cookies';
import { requireRole } from '@/lib/rbac';
import { isAdminOrHigher, isOwner } from '@/lib/roleHelpers';

export default async function McpSettingsPage() {
	await requireRole(isAdminOrHigher);
	const session = await getSession();
	const roles = session?.roles ?? [];
	const showOwner = isOwner(roles);

	const [admin, owner, clients] = await Promise.all([
		getAdminSettings(),
		showOwner ? getOwnerSettings().catch(() => undefined) : undefined,
		adminListOAuthClients(),
	]);

	return (
		<div>
			<div className='space-y-1 mb-6'>
				<h1 className='text-2xl font-semibold tracking-tight'>
					MCP Settings
				</h1>
				<p className='text-muted-foreground'>
					Control how AI apps connect to the site and what agents can do.
				</p>
			</div>
			<McpSettingsForm
				base={admin?.Private?.MCP}
				ownerBase={owner?.Owner?.MCP}
				showOwner={showOwner}
				clients={clients?.Clients ?? []}
			/>
		</div>
	);
}
