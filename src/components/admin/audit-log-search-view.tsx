'use client';
import { Suspense, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bot } from 'lucide-react';
import { Button } from '../ui/button';
import { AuditLogEntry } from '@inverted-tech/fragments/AuditLog';
import { AuditLogTable } from '../tables/audit-log-table';
import { Skeleton } from '../ui/skeleton';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '../ui/select';

export type AuditLogFilters = {
	ActionPrefix: string;
	ActorUserID: string;
	TargetUserID: string;
	ResourceType: string;
	ResourceID: string;
	OccurredAfterUTC: string;
	OccurredBeforeUTC: string;
};

type Props = {
	pageSize?: number;
	pageOffset?: number;
	pageTotalItems?: number;
	data?: AuditLogEntry[];
	filters?: AuditLogFilters;
};

const AGENT_ACTION_PREFIX = 'ActionAgent';

const EMPTY_FILTERS: AuditLogFilters = {
	ActionPrefix: '',
	ActorUserID: '',
	TargetUserID: '',
	ResourceType: '',
	ResourceID: '',
	OccurredAfterUTC: '',
	OccurredBeforeUTC: '',
};

function toLocalInput(iso: string) {
	if (!iso) return '';
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return '';
	const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
	return local.toISOString().slice(0, 16);
}

function fromLocalInput(value: string) {
	if (!value) return '';
	const d = new Date(value);
	return Number.isNaN(d.getTime()) ? '' : d.toISOString();
}

function AuditLogTableSkeleton() {
	return (
		<div className='space-y-2'>
			<Skeleton className='h-10 w-full' />
			<Skeleton className='h-12 w-full' />
			<Skeleton className='h-12 w-full' />
			<Skeleton className='h-12 w-full' />
			<Skeleton className='h-12 w-full' />
			<Skeleton className='h-12 w-full' />
		</div>
	);
}

export function AuditLogSearchView({
	pageSize = 25,
	pageOffset = 0,
	pageTotalItems = 0,
	data = [],
	filters = EMPTY_FILTERS,
}: Props) {
	const router = useRouter();
	const [draft, setDraft] = useState<AuditLogFilters>(filters);

	const canPrev = pageOffset > 0;
	const canNext = pageOffset + data.length < pageTotalItems;
	const agentsOnly = filters.ActionPrefix === AGENT_ACTION_PREFIX;
	const hasFilters = Object.values(filters).some((v) => !!v);

	const go = (size: number, offset: number, next: AuditLogFilters) => {
		const params = new URLSearchParams({
			PageSize: String(size),
			PageOffset: String(offset),
		});
		for (const [key, value] of Object.entries(next)) {
			if (value) params.set(key, value);
		}
		router.push(`/audit-log?${params.toString()}`);
	};

	const nextPage = () => {
		go(pageSize, pageOffset + pageSize, filters);
	};

	const prevPage = () => {
		go(pageSize, Math.max(0, pageOffset - pageSize), filters);
	};

	const setPageSize = (value: string) => {
		go(Number(value), 0, filters);
	};

	const applyFilters = (next: AuditLogFilters) => {
		const trimmed: AuditLogFilters = {
			...next,
			ActorUserID: next.ActorUserID.trim(),
			TargetUserID: next.TargetUserID.trim(),
			ResourceType: next.ResourceType.trim(),
			ResourceID: next.ResourceID.trim(),
		};
		setDraft(trimmed);
		go(pageSize, 0, trimmed);
	};

	const toggleAgents = () => {
		applyFilters({
			...draft,
			ActionPrefix: agentsOnly ? '' : AGENT_ACTION_PREFIX,
		});
	};

	const textFilter = (
		key: 'ActorUserID' | 'TargetUserID' | 'ResourceType' | 'ResourceID',
		label: string,
	) => (
		<div className='grid gap-1'>
			<Label htmlFor={`audit-log-${key}`} className='text-xs'>
				{label}
			</Label>
			<Input
				id={`audit-log-${key}`}
				className='h-9 w-44'
				value={draft[key]}
				onChange={(e) => setDraft({ ...draft, [key]: e.target.value })}
			/>
		</div>
	);

	const dateFilter = (
		key: 'OccurredAfterUTC' | 'OccurredBeforeUTC',
		label: string,
	) => (
		<div className='grid gap-1'>
			<Label htmlFor={`audit-log-${key}`} className='text-xs'>
				{label}
			</Label>
			<Input
				id={`audit-log-${key}`}
				type='datetime-local'
				className='h-9 w-52'
				value={toLocalInput(draft[key])}
				onChange={(e) =>
					setDraft({ ...draft, [key]: fromLocalInput(e.target.value) })
				}
			/>
		</div>
	);

	return (
		<>
			<form
				className='mb-4 flex flex-wrap items-end gap-3'
				onSubmit={(e) => {
					e.preventDefault();
					applyFilters(draft);
				}}
			>
				<Button
					type='button'
					variant={agentsOnly ? 'default' : 'outline'}
					size='sm'
					className='h-9'
					aria-pressed={agentsOnly}
					onClick={toggleAgents}
				>
					<Bot className='size-4' />
					AI agents
				</Button>
				{textFilter('ActorUserID', 'Actor user ID')}
				{textFilter('TargetUserID', 'Target user ID')}
				{textFilter('ResourceType', 'Resource type')}
				{textFilter('ResourceID', 'Resource ID')}
				{dateFilter('OccurredAfterUTC', 'After')}
				{dateFilter('OccurredBeforeUTC', 'Before')}
				<Button type='submit' size='sm' className='h-9'>
					Apply
				</Button>
				{hasFilters ? (
					<Button
						type='button'
						variant='ghost'
						size='sm'
						className='h-9'
						onClick={() => applyFilters(EMPTY_FILTERS)}
					>
						Clear
					</Button>
				) : null}
				<div className='ml-auto'>
					<Select value={`${pageSize}`} onValueChange={setPageSize}>
						<SelectTrigger className='w-36' id='audit-log-page-size'>
							<SelectValue placeholder='Page size' />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value='10'>10</SelectItem>
							<SelectItem value='25'>25</SelectItem>
							<SelectItem value='50'>50</SelectItem>
							<SelectItem value='100'>100</SelectItem>
						</SelectContent>
					</Select>
				</div>
			</form>
			<Suspense fallback={<AuditLogTableSkeleton />}>
				<AuditLogTable data={data} />
			</Suspense>
			<div className='flex items-center justify-end gap-2 py-4'>
				<Button
					variant='outline'
					size='sm'
					onClick={prevPage}
					disabled={!canPrev}
				>
					Previous
				</Button>
				<Button
					variant='outline'
					size='sm'
					onClick={nextPage}
					disabled={!canNext}
				>
					Next
				</Button>
			</div>
		</>
	);
}
