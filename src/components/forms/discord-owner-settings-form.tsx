'use client';
import { create } from '@bufbuild/protobuf';
import { FieldGroup } from '@/components/ui/field';
import { SettingsForm, SettingsSection } from '@/components/settings';
import { useProtoAppForm } from '@/hooks/use-proto-app-form';
import { ModifyDiscordOwnerSettingsRequestSchema } from '@inverted-tech/fragments/Settings';

type Props = { base?: any };

export function DiscordOwnerSettingsForm({ base }: Props) {
	const defaults = create(ModifyDiscordOwnerSettingsRequestSchema, base ?? {});
	const form = useProtoAppForm({
		schema: ModifyDiscordOwnerSettingsRequestSchema,
		defaultValues: defaults,
		onSubmitAsync: async ({ value }) => {
			const { modifyDiscordOwnerSettings } = await import(
				'@/app/actions/settings'
			);
			await modifyDiscordOwnerSettings(value as any);
		},
	});

	return (
		<SettingsForm form={form}>
			<SettingsSection
				title='Discord Application'
				description='From the Discord developer portal: the OAuth2 page for the client ID and secret, and the Bot page for the bot token.'
			>
				<FieldGroup>
					<form.AppField name={'Data.ClientID' as any}>
						{(f: any) => <f.TextField label='Client ID' />}
					</form.AppField>
					<form.AppField name={'Data.ClientSecret' as any}>
						{(f: any) => <f.PasswordField label='Client Secret' />}
					</form.AppField>
					<form.AppField name={'Data.BotToken' as any}>
						{(f: any) => <f.PasswordField label='Bot Token' />}
					</form.AppField>
				</FieldGroup>
			</SettingsSection>
			<SettingsSection
				title='Linking'
				description='Where members are sent during linking. Redirect URI is optional: when blank it is built from the public base URL plus /api/discord/callback, and it must match a redirect listed in the Discord app.'
			>
				<FieldGroup>
					<form.AppField name={'Data.PlatformName' as any}>
						{(f: any) => <f.TextField label='Platform Name' />}
					</form.AppField>
					<form.AppField name={'Data.LoginUrl' as any}>
						{(f: any) => <f.TextField label='Login URL (may contain {returnUrl})' />}
					</form.AppField>
					<form.AppField name={'Data.DoneUrl' as any}>
						{(f: any) => <f.TextField label='Done URL' />}
					</form.AppField>
					<form.AppField name={'Data.RedirectUri' as any}>
						{(f: any) => <f.TextField label='Redirect URI (optional)' />}
					</form.AppField>
				</FieldGroup>
			</SettingsSection>
		</SettingsForm>
	);
}
