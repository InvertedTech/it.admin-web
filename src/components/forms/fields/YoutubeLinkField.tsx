'use client';
import React from 'react';
import { useFieldContext, useFormContext } from '@/hooks/form-context';
import {
	Field as UIField,
	FieldLabel,
	FieldError,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Youtube } from 'lucide-react';
import { normalizeFieldErrors } from '@/hooks/use-proto-validation';
import { matchFieldErrors } from './utils';
import { parseYoutubeVideoId } from '@/lib/video-ids';

export function YoutubeLinkField({ label }: { label?: React.ReactNode }) {
	const field = useFieldContext<string | undefined>();
	const form = useFormContext();
	const [warning, setWarning] = React.useState<string | undefined>();
	const normalize = (raw: string) => {
		const parsed = parseYoutubeVideoId(raw);
		setWarning(parsed.warning);
		if (parsed.id !== (field.state.value ?? '')) field.handleChange(parsed.id);
	};

	return (
		<form.Subscribe
			selector={(s: any) => ({
				submit: s?.submitErrors,
				sync: s?.errors,
			})}
		>
			{(errState: any) => {
				const submitField =
					matchFieldErrors(
						errState?.submit?.fields as any,
						field.name
					) ?? [];
				const syncField =
					matchFieldErrors(
						errState?.sync?.fields as any,
						field.name
					) ?? [];
				const base = Array.isArray(field.state.meta.errors)
					? (field.state.meta.errors as any)
					: [];
				const errors =
					normalizeFieldErrors([
						...base,
						...submitField,
						...syncField,
					] as any) ?? [];
				const isInvalid = errors.length > 0;
				const currentVal = field.state.value ?? '';

				return (
					<UIField data-invalid={isInvalid}>
						<FieldLabel htmlFor={field.name}>
							{label ?? 'YouTube Video'}
						</FieldLabel>
						<div className='relative flex items-center'>
							<Youtube className='absolute left-3 h-4 w-4 text-muted-foreground' />
							<Input
								id={field.name}
								name={field.name}
								type='text'
								placeholder='https://www.youtube.com/watch?v=xxxxxxxxxxx or the video ID'
								value={currentVal}
								onChange={(e) => {
									setWarning(undefined);
									field.handleChange(e.target.value);
								}}
								onPaste={(e) => {
									const text = e.clipboardData.getData('text');
									if (!text) return;
									e.preventDefault();
									normalize(text);
								}}
								onBlur={() => {
									normalize(field.state.value ?? '');
									field.handleBlur();
								}}
								aria-invalid={isInvalid}
								className='pl-9'
							/>
						</div>
						<p className='text-xs text-muted-foreground mt-1'>
							Paste the video link or its 11-character ID.
						</p>
						{isInvalid && <FieldError errors={errors} />}
						{warning && (
							<p className='text-xs text-amber-600 dark:text-amber-400 mt-1'>
								{warning}
							</p>
						)}
						{currentVal && !warning && (
							<p className='text-xs text-muted-foreground mt-1'>
								Video ID:{' '}
								<span className='font-mono'>{currentVal}</span>
							</p>
						)}
					</UIField>
				);
			}}
		</form.Subscribe>
	);
}
