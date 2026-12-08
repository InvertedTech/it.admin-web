'use client';

import * as React from 'react';
import {
	ColumnDef,
	SortingState,
	VisibilityState,
	flexRender,
	getCoreRowModel,
	getSortedRowModel,
	useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, MoreHorizontal } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

/** POST to an admin content action route; throws with the backend's error message on failure. */
async function postContentAction(contentId: string, action: string) {
	const res = await fetch(`/api/admin/content/${contentId}/${action}`, {
		method: 'POST',
	});
	const body: any = await res.json().catch(() => ({}));
	const message =
		body?.Error?.Message || body?.error || (!res.ok ? `HTTP ${res.status}` : '');
	if (!res.ok || body?.Error?.Message) throw new Error(message);
	return body;
}
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { AnnounceContentForm } from '@/components/forms/announce-content-form';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuCheckboxItem,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { ContentListRecord } from '@inverted-tech/fragments/Content';
import roleHelpers from '@/lib/roleHelpers';
export const ContentTypeLabels: Record<
	ContentListRecord['ContentType'],
	string
> = {
	0: 'Article',
	1: 'Video',
	2: 'Podcast',
	3: 'Livestream',
	4: 'Gallery',
};

// Accepts ISO strings or protobuf Timestamp-like values
// and returns a localized datetime string or an em dash.
type MaybeTimestamp = unknown;

function getPublishOnUTC(r: any) {
	return (
		r?.PublishOnUTC ?? r?.PublishOnUtc ?? r?.publishOnUtc ?? r?.publishOnUTC
	);
}

function toJsDate(value: MaybeTimestamp): Date | undefined {
	if (!value) return undefined;

	// If already a Date
	if (value instanceof Date) return value;

	// If a string, try parse as ISO
	if (typeof value === 'string') {
		const d = new Date(value);
		return Number.isNaN(d.getTime()) ? undefined : d;
	}

	// If it looks like a protobuf Timestamp with toDate()
	if (
		typeof value === 'object' &&
		value !== null &&
		'toDate' in (value as any) &&
		typeof (value as any).toDate === 'function'
	) {
		try {
			const d = (value as any).toDate();
			if (d instanceof Date && !Number.isNaN(d.getTime())) return d;
		} catch {}
	}

	// If it looks like { seconds, nanos } (common TS Timestamp shape)
	if (
		typeof value === 'object' &&
		value !== null &&
		'seconds' in (value as any)
	) {
		const seconds = (value as any).seconds as unknown;
		const nanos = (value as any).nanos as unknown;

		const sNum =
			typeof seconds === 'string'
				? Number(seconds)
				: typeof seconds === 'number'
					? seconds
					: typeof seconds === 'bigint'
						? Number(seconds)
						: undefined;

		const nNum =
			typeof nanos === 'string'
				? Number(nanos)
				: typeof nanos === 'number'
					? nanos
					: typeof nanos === 'bigint'
						? Number(nanos)
						: 0;

		if (typeof sNum === 'number' && Number.isFinite(sNum)) {
			const millis = sNum * 1000 + Math.floor(nNum / 1_000_000);
			const d = new Date(millis);
			return Number.isNaN(d.getTime()) ? undefined : d;
		}
	}

	return undefined;
}

export function fmtDate(input?: MaybeTimestamp) {
	const d = input ? toJsDate(input) : undefined;
	if (!d) return '—';
	return d.toLocaleString();
}

export function levelLabel(level: number) {
	if (level <= 0) return 'Free';
	if (level === 1) return 'Subscriber';
	if (level === 2) return 'Paid';
	return `Level ${level}`;
}

function getColumns(
	isPublisherOrHigher: boolean,
): ColumnDef<ContentListRecord>[] {
	return [
		// Title
		{
			accessorKey: 'Title',
			header: ({ column }) => (
				<Button
					variant="ghost"
					onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
				>
					Title <ArrowUpDown className="ml-2 h-4 w-4" />
				</Button>
			),
			cell: ({ row }) => {
				const r = row.original;
				const title = r.Title;
				return (
					<div className="flex items-center gap-2">
						<span className="truncate max-w-sm">{title}</span>
					</div>
				);
			},
		},

		// Author
		{
			accessorKey: 'Author',
			header: ({ column }) => (
				<Button
					variant="ghost"
					onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
				>
					Author <ArrowUpDown className="ml-2 h-4 w-4" />
				</Button>
			),
		},

		// Type
		{
			accessorKey: 'ContentType',
			header: 'Type',
			cell: ({ row }) => {
				const t = row.original.ContentType;
				return <Badge variant="secondary">{ContentTypeLabels[t]}</Badge>;
			},
		},

		// Subscription
		{
			accessorKey: 'SubscriptionLevel',
			header: 'Access',
			cell: ({ row }) => (
				<Badge>{levelLabel(row.original.SubscriptionLevel)}</Badge>
			),
		},

		// Dates
		{
			accessorKey: 'CreatedOnUTC',
			header: ({ column }) => (
				<Button
					variant="ghost"
					onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
				>
					Created <ArrowUpDown className="ml-2 h-4 w-4" />
				</Button>
			),
			cell: ({ row }) => (
				<span className="whitespace-nowrap">
					{fmtDate(row.original.CreatedOnUTC)}
				</span>
			),
			enableHiding: true,
		},
		{
			accessorKey: 'PublishOnUTC',
			header: 'Publish',
			cell: ({ row }) => (
				<span className="whitespace-nowrap">
					{fmtDate(getPublishOnUTC(row.original))}
				</span>
			),
			enableHiding: true,
		},
		{
			accessorKey: 'AnnounceOnUTC',
			header: 'Announce',
			cell: ({ row }) => (
				<span className="whitespace-nowrap">
					{fmtDate((row.original as any)?.AnnounceOnUTC)}
				</span>
			),
			enableHiding: true,
		},
		{
			accessorKey: 'PinnedOnUTC',
			header: 'Pinned',
			cell: ({ row }) => (
				<span className="whitespace-nowrap">
					{fmtDate(row.original.PinnedOnUTC)}
				</span>
			),
			enableHiding: true,
		},

		// Actions
		{
			id: 'actions',
			cell: ({ row }) => {
				const r = row.original;
				const router = useRouter();
				const [announceOpen, setAnnounceOpen] = React.useState(false);

				async function doPublish() {
					try {
						await postContentAction(r.ContentID, 'publish');
						toast.success('Publish requested');
						router.refresh();
					} catch (e: any) {
						toast.error(`Failed to publish: ${e?.message || 'unknown error'}`);
					}
				}

				async function doUnpublish() {
					try {
						await postContentAction(r.ContentID, 'unpublish');
						toast.success('Unpublish requested');
						router.refresh();
					} catch (e: any) {
						toast.error(`Failed to unpublish: ${e?.message || 'unknown error'}`);
					}
				}

				async function doDelete() {
					try {
						if (!window.confirm('Delete this content?')) return;
						await postContentAction(r.ContentID, 'delete');
						toast.success('Delete requested');
						router.refresh();
					} catch (e: any) {
						toast.error(`Failed to delete: ${e?.message || 'unknown error'}`);
					}
				}

				return (
					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								variant="ghost"
								className="h-8 w-8 p-0"
							>
								<span className="sr-only">Open menu</span>
								<MoreHorizontal className="h-4 w-4" />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent
							align="end"
							className="w-40"
						>
							<DropdownMenuLabel>Actions</DropdownMenuLabel>
							<DropdownMenuItem
								onClick={() => navigator.clipboard.writeText(r.ContentID)}
							>
								Copy ID
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							<DropdownMenuItem asChild>
								<a href={`/content/${r.ContentID}`}>View</a>
							</DropdownMenuItem>
							<DropdownMenuItem asChild>
								<a href={`/content/${r.ContentID}/edit`}>Edit</a>
							</DropdownMenuItem>
							<DropdownMenuSeparator />
							{isPublisherOrHigher && (
								<>
									{Boolean((r as any)?.AnnounceOnUTC) ? (
										<DropdownMenuItem
											onClick={async () => {
												try {
													await postContentAction(r.ContentID, 'unannounce');
													toast.success('Unannounce requested');
													router.refresh();
												} catch (e: any) {
													toast.error(`Failed to unannounce: ${e?.message || 'unknown error'}`);
												}
											}}
										>
											Unannounce
										</DropdownMenuItem>
									) : (
										<DropdownMenuItem onClick={() => setAnnounceOpen(true)}>
											Announce…
										</DropdownMenuItem>
									)}
									<DropdownMenuSeparator />
									{getPublishOnUTC(r) ? (
										<DropdownMenuItem onClick={doUnpublish}>
											Unpublish
										</DropdownMenuItem>
									) : (
										<DropdownMenuItem onClick={doPublish}>
											Publish
										</DropdownMenuItem>
									)}
									<DropdownMenuSeparator />
									<DropdownMenuItem
										className="text-destructive"
										onClick={doDelete}
									>
										Delete
									</DropdownMenuItem>
								</>
							)}
						</DropdownMenuContent>
						<Dialog
							open={announceOpen}
							onOpenChange={setAnnounceOpen}
						>
							<DialogContent
								className="sm:max-w-xl max-h-[80vh] overflow-y-auto"
								aria-describedby="announce-desc"
							>
								<DialogTitle>Announce Content</DialogTitle>
								<p
									id="announce-desc"
									className="text-muted-foreground text-sm"
								>
									Choose a date and time to announce this content.
								</p>
								<AnnounceContentForm contentId={r.ContentID} />
							</DialogContent>
						</Dialog>
					</DropdownMenu>
				);
			},
		},
	];
}

export function ContentTable({
	data,
	roles,
	pageSize = 25,
	onPrevPage,
	onNextPage,
	hasPrev,
	hasNext,
	loading = false,
	skeletonRows = 8,
	totalItems,
	offsetStart,
	filterButton,
}: {
	data: ContentListRecord[];
	roles: string[];
	pageSize?: number;
	onPrevPage?: () => void;
	onNextPage?: () => void;
	hasPrev?: boolean;
	hasNext?: boolean;
	loading?: boolean;
	skeletonRows?: number;
	totalItems?: number;
	offsetStart?: number;
	filterButton?: React.ReactNode;
}) {
	const [sorting, setSorting] = React.useState<SortingState>([]);
	const [columnVisibility, setColumnVisibility] =
		React.useState<VisibilityState>({});
	const router = useRouter();
	const isPublisherOrHigher = roleHelpers.isPublisherOrHigher(roles);
	const columns = React.useMemo(
		() => getColumns(isPublisherOrHigher),
		[isPublisherOrHigher],
	);
	const table = useReactTable({
		data,
		columns,
		getRowId: (row) => row.ContentID,
		state: { sorting, columnVisibility },
		initialState: { pagination: { pageSize } },
		onSortingChange: setSorting,
		onColumnVisibilityChange: setColumnVisibility,
		getCoreRowModel: getCoreRowModel(),
		getSortedRowModel: getSortedRowModel(),
	});
	React.useEffect(() => {
		if (pageSize && table.getState().pagination.pageSize !== pageSize) {
			table.setPageSize(pageSize);
		}
	}, [pageSize, table]);

	return (
		<div>
			{/* Filters and Column toggle (matches members table) */}
			<div className="flex justify-end gap-2 py-2">
				{filterButton}
				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button
							type="button"
							variant="outline"
						>
							Columns
						</Button>
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						{table
							.getAllColumns()
							.filter((c) => c.getCanHide())
							.map((c) => (
								<DropdownMenuCheckboxItem
									key={c.id}
									checked={c.getIsVisible()}
									onCheckedChange={(v) => c.toggleVisibility(!!v)}
									className="capitalize"
								>
									{c.id}
								</DropdownMenuCheckboxItem>
							))}
					</DropdownMenuContent>
				</DropdownMenu>
			</div>

			{/* Table */}
			<div className="overflow-hidden rounded-md border">
				<Table>
					<TableHeader>
						{table.getHeaderGroups().map((hg) => (
							<TableRow key={hg.id}>
								{hg.headers.map((header) => (
									<TableHead key={header.id}>
										{header.isPlaceholder
											? null
											: flexRender(
													header.column.columnDef.header,
													header.getContext(),
												)}
									</TableHead>
								))}
							</TableRow>
						))}
					</TableHeader>
					<TableBody>
						{loading ? (
							Array.from({ length: skeletonRows }).map((_, rowIdx) => (
								<TableRow key={`skeleton-${rowIdx}`}>
									{table.getVisibleLeafColumns().map((col, colIdx) => (
										<TableCell key={`${col.id}-${colIdx}`}>
											{colIdx === 0 ? (
												<div className="flex min-w-0 flex-col gap-1">
													<Skeleton className="h-4 w-40" />
													<Skeleton className="h-3 w-16" />
												</div>
											) : colIdx <= 3 ? (
												<Skeleton className="h-5 w-20 rounded-full" />
											) : (
												<Skeleton className="h-4 w-28" />
											)}
										</TableCell>
									))}
								</TableRow>
							))
						) : table.getRowModel().rows.length ? (
							table.getRowModel().rows.map((row) => {
								const contentId = row.original.ContentID || '';
								return (
									<TableRow
										key={row.id}
										onClick={() => router.push(`/content/${contentId}`)}
										className="cursor-pointer hover:bg-muted/50"
									>
										{row.getVisibleCells().map((cell) => (
											<TableCell key={cell.id}>
												{flexRender(
													cell.column.columnDef.cell,
													cell.getContext(),
												)}
											</TableCell>
										))}
									</TableRow>
								);
							})
						) : (
							<TableRow>
								<TableCell
									colSpan={columns.length}
									className="h-24 text-center"
								>
									No results.
								</TableCell>
							</TableRow>
						)}
					</TableBody>
				</Table>
			</div>

			{/* Footer */}
			<div className="mt-2 flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
				<div className="text-muted-foreground text-sm">
					{loading
						? 'Loading...'
						: typeof totalItems === 'number'
							? totalItems === 0
								? '0 of 0'
								: `${(offsetStart ?? 0) + 1}-${(offsetStart ?? 0) + data.length} of ${totalItems}`
							: `${table.getRowModel().rows.length} shown.`}
				</div>
				<div className="flex gap-2">
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={onPrevPage}
						disabled={loading || !hasPrev}
					>
						Previous
					</Button>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onClick={onNextPage}
						disabled={loading || !hasNext}
					>
						Next
					</Button>
				</div>
			</div>
		</div>
	);
}
