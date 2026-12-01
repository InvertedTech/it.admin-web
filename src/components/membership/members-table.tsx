'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { MembershipStatus } from '@inverted-tech/fragments/Dashboard';
import { MemberStatusBadge } from './status-badge';

/** Pre-formatted row (formatting happens on the server so bigint/Timestamp never cross to the client). */
export type MemberRow = {
	userId: string;
	userName: string;
	displayName: string;
	email: string;
	status: MembershipStatus;
	tier: string;
	currentAmount: string;
	firstSubscribed: string;
	memberSince: string;
	accessEnds: string;
	timesSubscribed: string;
	tenureDays: string;
	totalPaid: string;
	lastPayment: string;
};

const COLUMNS: { label: string; right?: boolean }[] = [
	{ label: 'User name' },
	{ label: 'Display name' },
	{ label: 'Email' },
	{ label: 'Status' },
	{ label: 'Tier' },
	{ label: 'Amount', right: true },
	{ label: 'First subscribed' },
	{ label: 'Member since' },
	{ label: 'Access ends' },
	{ label: 'Times subscribed', right: true },
	{ label: 'Tenure (days)', right: true },
	{ label: 'Total paid', right: true },
	{ label: 'Last payment' },
];

export function MembersTable({ rows }: { rows: MemberRow[] }) {
	const router = useRouter();
	return (
		<div className='overflow-x-auto rounded-lg border'>
			<Table className='text-sm'>
				<TableHeader className='bg-muted/30'>
					<TableRow>
						{COLUMNS.map((c) => (
							<TableHead key={c.label} className={c.right ? 'text-right' : undefined}>
								{c.label}
							</TableHead>
						))}
					</TableRow>
				</TableHeader>
				<TableBody>
					{rows.map((r) => {
						const href = `/membership/members/${encodeURIComponent(r.userId)}`;
						return (
							<TableRow key={r.userId} className='cursor-pointer' onClick={() => router.push(href)}>
								<TableCell className='font-medium'>
									<Link href={href} className='hover:underline' onClick={(e) => e.stopPropagation()}>
										{r.userName || r.userId}
									</Link>
								</TableCell>
								<TableCell>{r.displayName || '—'}</TableCell>
								<TableCell className='text-muted-foreground'>{r.email || '—'}</TableCell>
								<TableCell>
									<MemberStatusBadge status={r.status} />
								</TableCell>
								<TableCell>{r.tier}</TableCell>
								<TableCell className='text-right tabular-nums'>{r.currentAmount}</TableCell>
								<TableCell className='whitespace-nowrap'>{r.firstSubscribed}</TableCell>
								<TableCell className='whitespace-nowrap'>{r.memberSince}</TableCell>
								<TableCell className='whitespace-nowrap'>{r.accessEnds}</TableCell>
								<TableCell className='text-right tabular-nums'>{r.timesSubscribed}</TableCell>
								<TableCell className='text-right tabular-nums'>{r.tenureDays}</TableCell>
								<TableCell className='text-right tabular-nums'>{r.totalPaid}</TableCell>
								<TableCell className='whitespace-nowrap'>{r.lastPayment}</TableCell>
							</TableRow>
						);
					})}
				</TableBody>
			</Table>
		</div>
	);
}
