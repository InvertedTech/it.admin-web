'use client';
import { create } from '@bufbuild/protobuf';
import { FieldGroup } from '@/components/ui/field';
import { SettingsForm, SettingsSection } from '@/components/settings';
import { useProtoAppForm } from '@/hooks/use-proto-app-form';
import { ModifyDiscordPublicSettingsRequestSchema } from '@inverted-tech/fragments/Settings';

type Props = { base?: any };

export function DiscordPublicSettingsForm({ base }: Props) {
	const defaults = create(ModifyDiscordPublicSettingsRequestSchema, base ?? {});
	const form = useProtoAppForm({
		schema: ModifyDiscordPublicSettingsRequestSchema,
		defaultValues: defaults,
		onSubmitAsync: async ({ value }) => {
			const { modifyDiscordPublicSettings } = await import(
				'@/app/actions/settings'
			);
			await modifyDiscordPublicSettings(value as any);
		},
	});

	return (
		<SettingsForm form={form}>
			<SettingsSection
				title='Discord Linked Roles'
				description='Lets members link their Discord account so their subscription tier unlocks roles in your server. Owner settings must be filled in for this to work.'
			>
				<FieldGroup>
					<form.AppField name={'Data.Enabled' as any}>
						{(f: any) => <f.BooleanField label='Enabled' />}
					</form.AppField>
				</FieldGroup>
			</SettingsSection>
		</SettingsForm>
	);
}
