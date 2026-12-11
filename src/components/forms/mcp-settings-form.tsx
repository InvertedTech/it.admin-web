'use client';

import * as React from 'react';
import { create } from '@bufbuild/protobuf';
import { useStore } from '@tanstack/react-form';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import type { OAuthClientRecord } from '@inverted-tech/fragments/Authentication/OAuth';
import { ModifyMCPPrivateDataRequestSchema } from '@inverted-tech/fragments/Settings';
import { McpOwnerSettingsForm } from '@/components/forms/mcp-owner-settings-form';
import { SettingsForm, SettingsSection } from '@/components/settings';
import { McpRegisteredClients } from '@/components/settings/mcp-registered-clients';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '@/components/ui/card';
import {
	Field,
	FieldDescription,
	FieldGroup,
	FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useProtoAppForm } from '@/hooks/use-proto-app-form';
import { isApiError } from '@/lib/apiError';
import { cn } from '@/lib/utils';

type Props = {
	base?: any;
	ownerBase?: any;
	showOwner?: boolean;
	clients?: OAuthClientRecord[];
};

const ORIGINS_FIELD = 'Data.AllowedOrigins';
const REDIRECT_URIS_FIELD = 'Data.RedirectUriAllowList';

function cleanList(values: unknown, normalize: (v: string) => string) {
	const out: string[] = [];
	for (const raw of Array.isArray(values) ? values : []) {
		const v = normalize(String(raw ?? '').trim());
		if (v && !out.includes(v)) out.push(v);
	}
	return out;
}

function fieldError(name: string, message: string) {
	const fields: Record<string, string> = { [name]: message };
	return { form: message, fields };
}

function isValidOrigin(entry: string) {
	try {
		const url = new URL(entry);
		return url.protocol === 'http:' || url.protocol === 'https:';
	} catch {
		return false;
	}
}

function isValidRedirectEntry(entry: string) {
	const isPrefix = entry.endsWith('*');
	const value = isPrefix ? entry.slice(0, -1) : entry;
	if (value.includes('*') || value.includes('#')) return false;
	let url: URL;
	try {
		url = new URL(value);
	} catch {
		return false;
	}
	if (url.protocol !== 'https:' || url.username || url.password) return false;
	if (!isPrefix) return true;
	return value.endsWith('/') && !value.includes('?');
}

function AbilitySwitch({
	form,
	name,
	label,
	description,
	disabled,
}: {
	form: any;
	name: string;
	label: string;
	description?: string;
	disabled?: boolean;
}) {
	return (
		<div className='space-y-1'>
			<fieldset
				disabled={disabled}
				className={cn('min-w-0', disabled && 'opacity-60')}
			>
				<form.AppField name={name as any}>
					{(f: any) => <f.SwitchField label={label} />}
				</form.AppField>
			</fieldset>
			{description ? (
				<p className='text-muted-foreground text-sm'>{description}</p>
			) : null}
		</div>
	);
}

function LimitField({
	form,
	name,
	label,
	description,
}: {
	form: any;
	name: string;
	label: string;
	description?: string;
}) {
	return (
		<form.AppField name={name as any}>
			{(f: any) => (
				<f.NumberField label={label} description={description} min={0} />
			)}
		</form.AppField>
	);
}

export function McpSettingsForm({
	base,
	ownerBase,
	showOwner = false,
	clients = [],
}: Props) {
	const router = useRouter();
	const defaults = React.useMemo(
		() =>
			create(ModifyMCPPrivateDataRequestSchema, {
				Data: {
					...(base ?? {}),
					Limits: base?.Limits ?? {},
					Pages: base?.Pages ?? {},
					Cms: base?.Cms ?? {},
					Comments: base?.Comments ?? {},
				},
			}),
		[base],
	);

	const form = useProtoAppForm({
		schema: ModifyMCPPrivateDataRequestSchema,
		defaultValues: defaults,
		onSubmitAsync: async ({ value, formApi }) => {
			const data = (value as any)?.Data ?? {};
			const origins = cleanList(data.AllowedOrigins, (v) =>
				v.replace(/\/+$/, ''),
			);
			const redirectUris = cleanList(data.RedirectUriAllowList, (v) => v);

			const invalidOrigin = origins.find((o) => !isValidOrigin(o));
			if (invalidOrigin) {
				const message = `"${invalidOrigin}" is not a valid origin. Use a full address such as https://app.example.com.`;
				toast.error(message);
				return fieldError(ORIGINS_FIELD, message);
			}

			const invalidRedirect = redirectUris.find(
				(u) => !isValidRedirectEntry(u),
			);
			if (invalidRedirect) {
				const message = `"${invalidRedirect}" is not a valid redirect URI. Use a full https address such as https://claude.ai/api/mcp/auth_callback, or a prefix ending in /* such as https://chatgpt.com/connector/oauth/*.`;
				toast.error(message);
				return fieldError(REDIRECT_URIS_FIELD, message);
			}

			const { modifyMcpPrivateSettings } = await import(
				'@/app/actions/settings'
			);
			const res = await modifyMcpPrivateSettings({
				...(value as any),
				Data: {
					...data,
					AllowedOrigins: origins,
					RedirectUriAllowList: redirectUris,
				},
			});
			if (isApiError(res?.Error)) {
				const message = res?.Error?.Message || 'Failed to save MCP settings';
				toast.error(message);
				return { form: message };
			}

			formApi.setFieldValue(ORIGINS_FIELD, origins);
			formApi.setFieldValue(REDIRECT_URIS_FIELD, redirectUris);
		},
		onValidSubmit: async ({ formApi }) => {
			toast.success('MCP settings saved');
			formApi.reset(formApi.state.values);
			router.refresh();
		},
	});

	const data = useStore(form.store as any, (s: any) => s?.values?.Data ?? {});
	const enabled = !!data.Enabled;
	const cmsOff = !data.CmsEnabled;
	const commentsOff = !data.CommentsEnabled;

	return (
		<SettingsForm form={form}>
			<Card>
				<CardHeader className='flex flex-row items-start justify-between'>
					<div className='space-y-1.5'>
						<CardTitle>Server</CardTitle>
						<CardDescription>
							Lets AI agents use the site through the MCP endpoint. Everything
							is off until you turn it on.
						</CardDescription>
					</div>
					{!enabled ? (
						<Badge variant='secondary'>Off</Badge>
					) : data.ReadOnly ? (
						<Badge variant='outline'>On, read-only</Badge>
					) : (
						<Badge className='bg-emerald-600 text-white hover:bg-emerald-600'>
							On
						</Badge>
					)}
				</CardHeader>
				<CardContent>
					<FieldGroup>
						<AbilitySwitch
							form={form}
							name='Data.Enabled'
							label='MCP enabled'
							description='The master switch. When off, the MCP endpoint and agent sign-in are off.'
						/>
						<AbilitySwitch
							form={form}
							name='Data.ReadOnly'
							label='Read-only mode'
							description='Agents can read but not change anything. Write abilities keep their own settings.'
							disabled={!enabled}
						/>
					</FieldGroup>
				</CardContent>
			</Card>

			{!enabled ? (
				<Alert>
					<AlertTitle>MCP is off</AlertTitle>
					<AlertDescription>
						Section and ability settings below are saved but have no effect
						until MCP is enabled.
					</AlertDescription>
				</Alert>
			) : null}

			<Tabs defaultValue='cms' className='w-full'>
				<TabsList className='flex w-full justify-start overflow-x-auto'>
					<TabsTrigger value='cms'>CMS</TabsTrigger>
					<TabsTrigger value='comments'>Comments</TabsTrigger>
					<TabsTrigger value='pages'>Pages</TabsTrigger>
					<TabsTrigger value='limits'>Limits</TabsTrigger>
					<TabsTrigger value='clients'>Clients</TabsTrigger>
					{showOwner ? <TabsTrigger value='owner'>Owner</TabsTrigger> : null}
				</TabsList>

				<TabsContent value='cms' className='mt-4 space-y-6'>
					<SettingsSection
						title='CMS'
						description='Articles and other content. Publishing and deleting also need owner approval.'
					>
						<AbilitySwitch
							form={form}
							name='Data.CmsEnabled'
							label='Enable CMS tools'
							description='Turns the whole CMS section on or off.'
						/>
						<AbilitySwitch
							form={form}
							name='Data.Cms.Read'
							label='Read content'
							description='List, search and read content.'
							disabled={cmsOff}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Cms.EditDrafts'
							label='Create and edit drafts'
							description='Written content is always allowed once this is on. Content is never published by an agent unless publishing is also allowed.'
							disabled={cmsOff}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Cms.AllowAudio'
							label='Audio content'
							disabled={cmsOff || !data.Cms?.EditDrafts}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Cms.AllowPicture'
							label='Picture content'
							disabled={cmsOff || !data.Cms?.EditDrafts}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Cms.AllowVideo'
							label='Video content'
							disabled={cmsOff || !data.Cms?.EditDrafts}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Cms.Publish'
							label='Publish, announce and unpublish'
							description='Needs the owner to allow agent publishing as well.'
							disabled={cmsOff}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Cms.Delete'
							label='Delete and undelete'
							description='Needs the owner to allow agent deleting as well.'
							disabled={cmsOff}
						/>
					</SettingsSection>

					<SettingsSection title='Agent-written content'>
						<div className='space-y-1'>
							<form.AppField name='Data.Cms.DefaultByline'>
								{(f: any) => <f.TextField label='Default byline' />}
							</form.AppField>
							<p className='text-muted-foreground text-sm'>
								Shown as the author of content an agent creates.
							</p>
						</div>
					</SettingsSection>
				</TabsContent>

				<TabsContent value='comments' className='mt-4 space-y-6'>
					<SettingsSection
						title='Comments'
						description='Reading and moderating comments.'
					>
						<AbilitySwitch
							form={form}
							name='Data.CommentsEnabled'
							label='Enable comment tools'
							description='Turns the whole comments section on or off.'
						/>
						<AbilitySwitch
							form={form}
							name='Data.Comments.Read'
							label='Read comments'
							description='Read comments and replies on content.'
							disabled={commentsOff}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Comments.ShowUserNames'
							label='Show user names'
							description='Include account user names, not just display names.'
							disabled={commentsOff}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Comments.Moderate'
							label='Moderate'
							description='Pin, delete and undelete comments.'
							disabled={commentsOff}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Comments.AutonomousModeration'
							label='Autonomous moderation'
							description='Off: moderation is proposed and a person approves it. On: the agent acts directly.'
							disabled={commentsOff || !data.Comments?.Moderate}
						/>
						<AbilitySwitch
							form={form}
							name='Data.Comments.PostAsAgent'
							label='Post comments as an agent'
							disabled={commentsOff}
						/>
					</SettingsSection>
				</TabsContent>

				<TabsContent value='pages' className='mt-4 space-y-6'>
					<Alert>
						<AlertTitle>Page tools aren't available yet</AlertTitle>
						<AlertDescription>
							Agents have no page tools yet, so these settings can't be
							changed for now.
						</AlertDescription>
					</Alert>

					<fieldset disabled className='min-w-0 space-y-6 opacity-60'>
						<SettingsSection
							title='Pages'
							description='Building and editing site pages.'
						>
							<AbilitySwitch
								form={form}
								name='Data.PagesEnabled'
								label='Enable page tools'
							/>
							<AbilitySwitch
								form={form}
								name='Data.Pages.Read'
								label='Read pages, blocks and templates'
							/>
							<AbilitySwitch
								form={form}
								name='Data.Pages.EditDrafts'
								label='Create and edit unpublished drafts'
							/>
							<AbilitySwitch
								form={form}
								name='Data.Pages.Preview'
								label='Render previews'
							/>
							<AbilitySwitch
								form={form}
								name='Data.Pages.Templates'
								label='Use templates'
							/>
							<AbilitySwitch
								form={form}
								name='Data.Pages.EditSystemPages'
								label='Edit system pages'
							/>
							<AbilitySwitch
								form={form}
								name='Data.Pages.Publish'
								label='Publish and unpublish'
							/>
							<AbilitySwitch
								form={form}
								name='Data.Pages.Delete'
								label='Delete and undelete'
							/>
						</SettingsSection>

						<SettingsSection title='Document size'>
							<div className='grid gap-4 md:grid-cols-2'>
								<LimitField
									form={form}
									name='Data.Pages.MaxNodes'
									label='Maximum nodes per page'
								/>
								<LimitField
									form={form}
									name='Data.Pages.MaxDepth'
									label='Maximum nesting depth'
								/>
							</div>
						</SettingsSection>
					</fieldset>
				</TabsContent>

				<TabsContent value='limits' className='mt-4 space-y-6'>
					<SettingsSection
						title='Limits'
						description='Rate limits apply to the whole site, shared by all agents, not per user. 0 means no limit.'
					>
						<div className='grid gap-4 md:grid-cols-2'>
							<LimitField
								form={form}
								name='Data.Limits.ReadRequestsPerMinute'
								label='Read requests per minute'
								description='Tool calls that only read. 0 means no limit.'
							/>
							<LimitField
								form={form}
								name='Data.Limits.WriteRequestsPerMinute'
								label='Write requests per minute'
								description='Tool calls that change something. 0 means no limit.'
							/>
							<LimitField
								form={form}
								name='Data.Limits.WriteRequestsPerDay'
								label='Write requests per day'
								description='Counted over the last 24 hours. 0 means no limit.'
							/>
							<form.AppField name='Data.Limits.MaxBodyBytes'>
								{(f: any) => (
									<Field>
										<FieldLabel htmlFor={f.name}>
											Maximum image upload (KB)
										</FieldLabel>
										<Input
											id={f.name}
											name={f.name}
											type='number'
											inputMode='numeric'
											min={0}
											step={1}
											autoComplete='off'
											value={Math.round(Number(f.state.value ?? 0) / 1024)}
											onBlur={f.handleBlur}
											onChange={(e) => {
												const kb = Number(e.target.value);
												f.handleChange(
													Number.isFinite(kb) && kb > 0
														? Math.round(kb) * 1024
														: 0,
												);
											}}
										/>
										<FieldDescription>
											Largest image an agent can upload. 0 uses the default of
											5120 KB.
										</FieldDescription>
									</Field>
								)}
							</form.AppField>
						</div>
					</SettingsSection>
				</TabsContent>

				<TabsContent value='clients' className='mt-4 space-y-6'>
					<SettingsSection
						title='Allowed origins'
						description='Only browser-based MCP clients need an entry. Desktop clients do not.'
					>
						<form.AppField name={ORIGINS_FIELD}>
							{(f: any) => <f.TextListField />}
						</form.AppField>
					</SettingsSection>

					<SettingsSection
						title='Redirect URIs'
						description='Where AI apps may send people back after they sign in.'
					>
						<form.AppField name={REDIRECT_URIS_FIELD}>
							{(f: any) => <f.TextListField />}
						</form.AppField>
						<ul className='text-muted-foreground list-disc space-y-1 pl-5 text-sm'>
							<li>
								Entries must be full https addresses, such as
								https://claude.ai/api/mcp/auth_callback.
							</li>
							<li>
								End an entry with /* to allow every address under it, such as
								https://chatgpt.com/connector/oauth/*. A prefix can't contain a
								query string.
							</li>
							<li>
								Callbacks on localhost and 127.0.0.1 are always allowed and
								need no entry.
							</li>
						</ul>
					</SettingsSection>

					<McpRegisteredClients clients={clients} />
				</TabsContent>

				{showOwner ? (
					<TabsContent value='owner' className='mt-4 space-y-6'>
						<McpOwnerSettingsForm base={ownerBase} />
					</TabsContent>
				) : null}
			</Tabs>
		</SettingsForm>
	);
}
