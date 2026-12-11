'use client';

import { create } from '@bufbuild/protobuf';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { SettingsSection } from '@/components/settings';
import { Button } from '@/components/ui/button';
import { FormSubmitErrors } from '@/components/ui/form-submit-errors';
import { Spinner } from '@/components/ui/spinner';
import { useProtoAppForm } from '@/hooks/use-proto-app-form';
import { isApiError } from '@/lib/apiError';
import { ModifyMCPOwnerDataRequestSchema } from '@inverted-tech/fragments/Settings';

export function McpOwnerSettingsForm({ base }: { base?: any }) {
	const router = useRouter();
	const form = useProtoAppForm({
		schema: ModifyMCPOwnerDataRequestSchema,
		defaultValues: create(ModifyMCPOwnerDataRequestSchema, {
			Data: base ?? {},
		}),
		onSubmitAsync: async ({ value }) => {
			const { modifyMcpOwnerSettings } = await import(
				'@/app/actions/settings'
			);
			const res = await modifyMcpOwnerSettings(value as any);
			if (isApiError(res?.Error)) {
				const message =
					res?.Error?.Message || 'Failed to save owner approval settings';
				toast.error(message);
				return { form: message };
			}
		},
		onValidSubmit: async ({ formApi }) => {
			toast.success('Owner approval settings saved');
			formApi.reset(formApi.state.values);
			router.refresh();
		},
	});

	return (
		<form.AppForm>
			<SettingsSection
				title='Owner approval'
				description='Only the owner can change these. They decide whether agents can ever change the live site.'
			>
				<form.Subscribe selector={(s: any) => s?.submitErrors ?? s?.errors}>
					{(errs: any) => <FormSubmitErrors errors={errs} />}
				</form.Subscribe>
				<div className='space-y-1'>
					<form.AppField name='Data.AllowAgentPublish'>
						{(f: any) => <f.SwitchField label='Allow agents to publish' />}
					</form.AppField>
					<p className='text-muted-foreground text-sm'>
						Publishing only takes effect where the section's own publish
						switch is also on.
					</p>
				</div>
				<div className='space-y-1'>
					<form.AppField name='Data.AllowAgentDelete'>
						{(f: any) => <f.SwitchField label='Allow agents to delete' />}
					</form.AppField>
					<p className='text-muted-foreground text-sm'>
						Deleting only takes effect where the section's own delete switch
						is also on.
					</p>
				</div>
				<form.Subscribe selector={(s: any) => !!s?.isSubmitting}>
					{(isSubmitting: boolean) => (
						<div>
							<Button
								type='button'
								disabled={isSubmitting}
								onClick={() => form.handleSubmit()}
							>
								{isSubmitting ? (
									<>
										<Spinner className='mr-2' /> Saving...
									</>
								) : (
									'Save owner settings'
								)}
							</Button>
						</div>
					)}
				</form.Subscribe>
			</SettingsSection>
		</form.AppForm>
	);
}
