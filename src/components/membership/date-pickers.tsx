'use client';

import * as React from 'react';
import type { DateRange } from 'react-day-picker';
import { IconCalendar, IconX } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

// Dates are whole UTC days carried as "YYYY-MM-DD". The calendar works in local
// dates, so convert by calendar components only (never via toISOString on a local date).
function fromYmd(ymd?: string): Date | undefined {
	if (!ymd) return undefined;
	const [y, m, d] = ymd.split('-').map(Number);
	return new Date(y, m - 1, d);
}

function toYmd(d?: Date): string | undefined {
	if (!d) return undefined;
	const mm = String(d.getMonth() + 1).padStart(2, '0');
	const dd = String(d.getDate()).padStart(2, '0');
	return `${d.getFullYear()}-${mm}-${dd}`;
}

function label(ymd?: string): string {
	const d = fromYmd(ymd);
	return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
}

const today = () => new Date();

export function DateRangePicker({
	start,
	end,
	onApply,
	active,
	placeholder = 'Custom range',
}: {
	start?: string;
	end?: string;
	onApply: (start: string, end: string) => void;
	active?: boolean;
	placeholder?: string;
}) {
	const [open, setOpen] = React.useState(false);
	const [draft, setDraft] = React.useState<DateRange | undefined>(
		start && end ? { from: fromYmd(start), to: fromYmd(end) } : undefined,
	);

	React.useEffect(() => {
		if (open) setDraft(start && end ? { from: fromYmd(start), to: fromYmd(end) } : undefined);
	}, [open, start, end]);

	const text = start && end ? `${label(start)} – ${label(end)}` : placeholder;
	const canApply = !!draft?.from;

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger asChild>
				<Button
					variant={active ? 'secondary' : 'outline'}
					size='sm'
					className={cn('justify-start font-normal', !start && 'text-muted-foreground')}
				>
					<IconCalendar className='size-4' />
					{text}
				</Button>
			</PopoverTrigger>
			<PopoverContent className='w-auto p-0' align='start'>
				<Calendar
					mode='range'
					numberOfMonths={2}
					selected={draft}
					onSelect={setDraft}
					defaultMonth={draft?.from ?? new Date(today().getFullYear(), today().getMonth() - 1, 1)}
					disabled={{ after: today() }}
				/>
				<div className='flex items-center justify-between gap-2 border-t p-3'>
					<span className='text-muted-foreground text-xs'>UTC days, end date included</span>
					<div className='flex gap-2'>
						<Button size='sm' variant='ghost' onClick={() => setOpen(false)}>
							Cancel
						</Button>
						<Button
							size='sm'
							disabled={!canApply}
							onClick={() => {
								const s = toYmd(draft?.from)!;
								const e = toYmd(draft?.to ?? draft?.from)!;
								onApply(s, e);
								setOpen(false);
							}}
						>
							Apply
						</Button>
					</div>
				</div>
			</PopoverContent>
		</Popover>
	);
}

export function DatePicker({
	value,
	onChange,
	placeholder,
}: {
	value?: string;
	onChange: (v: string | undefined) => void;
	placeholder: string;
}) {
	const [open, setOpen] = React.useState(false);
	return (
		<div className='flex items-center'>
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<Button
						variant='outline'
						size='sm'
						className={cn('justify-start font-normal', !value && 'text-muted-foreground', value && 'rounded-r-none')}
					>
						<IconCalendar className='size-4' />
						{value ? label(value) : placeholder}
					</Button>
				</PopoverTrigger>
				<PopoverContent className='w-auto p-0' align='start'>
					<Calendar
						mode='single'
						selected={fromYmd(value)}
						defaultMonth={fromYmd(value)}
						onSelect={(d) => {
							onChange(toYmd(d));
							setOpen(false);
						}}
						disabled={{ after: today() }}
						captionLayout='dropdown'
					/>
				</PopoverContent>
			</Popover>
			{value && (
				<Button
					variant='outline'
					size='icon-sm'
					className='rounded-l-none border-l-0'
					aria-label={`Clear ${placeholder.toLowerCase()}`}
					onClick={() => onChange(undefined)}
				>
					<IconX className='size-3.5' />
				</Button>
			)}
		</div>
	);
}
