'use server';
import { getAdminSettings, getOwnerSettings } from '@/app/actions/settings';
import { DiscordPublicSettingsForm } from '@/components/forms/discord-public-settings-form';
import { DiscordOwnerSettingsForm } from '@/components/forms/discord-owner-settings-form';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { requireRole } from '@/lib/rbac';
import { isAdminOrHigher, isOwner } from '@/lib/roleHelpers';
import { getSession } from '@/lib/cookies';

export default async function DiscordSettingsPage() {
	await requireRole(isAdminOrHigher);
	const session = await getSession();
	const roles = session?.roles ?? [];
	const showOwner = isOwner(roles);

	const { Public } = await getAdminSettings();
	const owner = showOwner
		? await getOwnerSettings().catch(() => undefined)
		: undefined;

	const publicBase = { Data: Public?.Discord ?? {} };
	const ownerBase = { Data: owner?.Owner?.Discord ?? {} };

	return (
		<div>
			<div className='space-y-1 mb-6'>
				<h1 className='text-2xl font-semibold tracking-tight'>
					Discord Settings
				</h1>
				<p className='text-muted-foreground'>
					Manage Discord linked roles.
				</p>
			</div>
			<Tabs defaultValue='public'>
				<TabsList>
					<TabsTrigger value='public'>Public</TabsTrigger>
					{showOwner ? (
						<TabsTrigger value='owner'>Owner</TabsTrigger>
					) : null}
				</TabsList>
				<TabsContent value='public'>
					<DiscordPublicSettingsForm base={publicBase} />
				</TabsContent>
				{showOwner ? (
					<TabsContent value='owner'>
						<DiscordOwnerSettingsForm base={ownerBase} />
					</TabsContent>
				) : null}
			</Tabs>
		</div>
	);
}
