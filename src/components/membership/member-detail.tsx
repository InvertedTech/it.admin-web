import {
	IconArrowBackUp,
	IconCash,
	IconCircleX,
	IconClockX,
	IconCreditCardOff,
	IconReceiptRefund,
	IconRefresh,
	IconSwitchHorizontal,
	IconUserPlus,
	IconPoint,
} from '@tabler/icons-react';
import {
	MemberEventType,
	type GetMemberHistoryResponse,
	type MemberLifecycleEvent,
	type MembershipSpell,
} from '@inverted-tech/fragments/Dashboard';
import { Badge } from '@/components/ui/badge';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DEFINITIONS, fmtCents, fmtCount, fmtDate, fmtDateTime, num, tsToDate } from '@/lib/membership';
import { cn } from '@/lib/utils';
import { ExportButton } from './export-button';
import { HelpTip } from './help-tip';
import { MemberStatusBadge } from './status-badge';

const EVENT_META: Record<MemberEventType, { label: string; icon: typeof IconPoint; className: string }> = {
	[MemberEventType.UNSPECIFIED]: { label: 'Event', icon: IconPoint, className: 'text-muted-foreground' },
	[MemberEventType.JOINED]: { label: 'Joined', icon: IconUserPlus, className: 'text-green-600 dark:text-green-500' },
	[MemberEventType.RESUBSCRIBED]: { label: 'Resubscribed', icon: IconArrowBackUp, className: 'text-green-600 dark:text-green-500' },
	[MemberEventType.PLAN_CHANGED]: { label: 'Subscription started', icon: IconSwitchHorizontal, className: 'text-primary' },
	[MemberEventType.CANCELED]: { label: 'Canceled', icon: IconCircleX, className: 'text-amber-600 dark:text-amber-500' },
	[MemberEventType.EXPIRED]: { label: 'Expired', icon: IconClockX, className: 'text-red-600 dark:text-red-500' },
	[MemberEventType.PAYMENT_SUCCEEDED]: { label: 'Payment', icon: IconCash, className: 'text-muted-foreground' },
	[MemberEventType.PAYMENT_FAILED]: { label: 'Payment failed', icon: IconCreditCardOff, className: 'text-red-600 dark:text-red-500' },
	[MemberEventType.PAYMENT_REFUNDED]: { label: 'Refund', icon: IconReceiptRefund, className: 'text-amber-600 dark:text-amber-500' },
};

function Stat({ label, value, help }: { label: string; value: string; help?: string }) {
	return (
		<div>
			<div className='text-muted-foreground flex items-center gap-1 text-xs'>
				{label}
				{help && <HelpTip text={help} />}
			</div>
			<div className='font-medium tabular-nums'>{value}</div>
		</div>
	);
}

export function MemberHeader({ history, canExport }: { history: GetMemberHistoryResponse; canExport: boolean }) {
	const m = history.Member;
	const title = m?.DisplayName || m?.UserName || m?.UserID || 'Member';
	return (
		<Card>
			<CardHeader>
				<CardTitle className='flex flex-wrap items-center gap-3 text-2xl'>
					{title}
					{m && <MemberStatusBadge status={m.Status} />}
				</CardTitle>
				<CardDescription className='space-x-2'>
					{m?.UserName && m.UserName !== title && <span>@{m.UserName}</span>}
					{m?.Email && <span>{m.Email}</span>}
					<span className='font-mono text-xs'>{m?.UserID}</span>
				</CardDescription>
				{canExport && m?.UserID && (
					<CardAction>
						<ExportButton
							href={`/api/dashboard/export/members/${encodeURIComponent(m.UserID)}`}
							fallbackName={`member-${m.UserID}.xlsx`}
						/>
					</CardAction>
				)}
			</CardHeader>
			<CardContent className='grid grid-cols-2 gap-4 @xl/main:grid-cols-4 @5xl/main:grid-cols-8'>
				<Stat label='Tier' value={m?.PlanName || m?.PlanId || 'Other'} help={DEFINITIONS.tier} />
				<Stat label='Current amount' value={num(m?.CurrentAmountCents) ? fmtCents(m?.CurrentAmountCents) : '—'} />
				<Stat label='Member since' value={fmtDate(m?.MemberSinceUTC)} help={DEFINITIONS.membership} />
				<Stat label='First subscribed' value={fmtDate(m?.FirstSubscribedOnUTC)} />
				<Stat label='Access ends' value={fmtDate(m?.AccessEndsOnUTC)} />
				<Stat label='Tenure' value={`${fmtCount(m?.TenureDays)} days`} />
				<Stat label='Total paid' value={fmtCents(m?.TotalPaidCents)} />
				<Stat label='Times subscribed' value={fmtCount(m?.TimesSubscribed)} />
			</CardContent>
		</Card>
	);
}

export function MemberTimeline({ events }: { events: MemberLifecycleEvent[] }) {
	// API returns oldest first; show newest first.
	const list = [...events].reverse();
	return (
		<Card>
			<CardHeader>
				<CardTitle>Lifecycle</CardTitle>
				<CardDescription>Newest first. Times in UTC.</CardDescription>
			</CardHeader>
			<CardContent>
				{list.length === 0 ? (
					<p className='text-muted-foreground text-sm'>No lifecycle events.</p>
				) : (
					<ol className='relative space-y-4 border-l pl-6'>
						{list.map((e, i) => {
							const meta = EVENT_META[e.Type] ?? EVENT_META[MemberEventType.UNSPECIFIED];
							const Icon = meta.icon;
							return (
								<li key={`${i}-${num(e.OnUTC?.seconds)}`} className='relative'>
									<span className='bg-background absolute top-0.5 -left-[33px] flex size-5 items-center justify-center rounded-full border'>
										<Icon className={cn('size-3.5', meta.className)} />
									</span>
									<div className='flex flex-wrap items-baseline justify-between gap-x-4'>
										<span className={cn('font-medium', meta.className)}>{meta.label}</span>
										<span className='text-muted-foreground text-xs'>{fmtDateTime(e.OnUTC)}</span>
									</div>
									{(e.Description || num(e.AmountCents) !== 0) && (
										<p className='text-muted-foreground text-sm'>
											{e.Description}
											{num(e.AmountCents) !== 0 && (
												<span className='text-foreground ml-2 tabular-nums'>{fmtCents(e.AmountCents)}</span>
											)}
										</p>
									)}
								</li>
							);
						})}
					</ol>
				)}
			</CardContent>
		</Card>
	);
}

export function MemberPeriods({ spells }: { spells: MembershipSpell[] }) {
	const now = Date.now();
	const ranges = spells.map((s) => {
		const start = tsToDate(s.StartUTC)?.getTime() ?? now;
		const end = s.Ongoing ? now : (tsToDate(s.EndUTC)?.getTime() ?? now);
		return { s, start, end: Math.max(end, start) };
	});
	const min = Math.min(...ranges.map((r) => r.start), now);
	const max = Math.max(...ranges.map((r) => r.end), min + 1);
	const span = max - min;

	return (
		<Card>
			<CardHeader>
				<CardTitle className='flex items-center gap-1'>
					Membership periods <HelpTip text={DEFINITIONS.membership} />
				</CardTitle>
				<CardDescription>
					{spells.length === 0
						? 'No membership periods.'
						: `${fmtDate(new Date(min))} – ${fmtDate(new Date(max))}`}
				</CardDescription>
			</CardHeader>
			{spells.length > 0 && (
				<CardContent className='space-y-3'>
					{ranges.map(({ s, start, end }) => {
						const left = ((start - min) / span) * 100;
						const width = Math.max(((end - start) / span) * 100, 0.75);
						const plan =
							s.StartPlanName && s.EndPlanName && s.StartPlanName !== s.EndPlanName
								? `${s.StartPlanName} → ${s.EndPlanName}`
								: s.EndPlanName || s.StartPlanName;
						return (
							<div key={s.Number} className='space-y-1'>
								<div className='flex flex-wrap items-baseline justify-between gap-x-4 text-sm'>
									<span className='font-medium'>
										#{s.Number}
										{plan && <span className='text-muted-foreground ml-2 font-normal'>{plan}</span>}
									</span>
									<span className='text-muted-foreground text-xs'>
										{fmtDate(s.StartUTC)} – {s.Ongoing ? 'ongoing' : fmtDate(s.EndUTC)} · {fmtCount(s.DurationDays)} days
									</span>
								</div>
								<div className='bg-muted relative h-3 overflow-hidden rounded'>
									<div
										className={cn(
											'absolute inset-y-0 rounded',
											s.Ongoing ? 'bg-primary' : 'bg-primary/50',
										)}
										style={{ left: `${left}%`, width: `${width}%` }}
										title={`${fmtDate(s.StartUTC)} – ${s.Ongoing ? 'ongoing' : fmtDate(s.EndUTC)}`}
									/>
								</div>
							</div>
						);
					})}
				</CardContent>
			)}
		</Card>
	);
}

export function MemberSubscriptionsTable({ history }: { history: GetMemberHistoryResponse }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Subscriptions</CardTitle>
				<CardDescription>Greyed rows don&apos;t count toward membership.</CardDescription>
			</CardHeader>
			<CardContent className='overflow-x-auto'>
				{history.Subscriptions.length === 0 ? (
					<p className='text-muted-foreground text-sm'>No subscriptions.</p>
				) : (
					<Table className='text-sm'>
						<TableHeader className='bg-muted/30'>
							<TableRow>
								<TableHead>Processor</TableHead>
								<TableHead>Status</TableHead>
								<TableHead className='text-right'>Amount</TableHead>
								<TableHead>Tier</TableHead>
								<TableHead>Created</TableHead>
								<TableHead>Canceled</TableHead>
								<TableHead>Paid thru</TableHead>
								<TableHead>Access ends</TableHead>
								<TableHead className='text-right'>Total paid</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{history.Subscriptions.map((s) => (
								<TableRow
									key={s.SubscriptionID}
									className={cn(!s.CountsAsMembership && 'text-muted-foreground opacity-60')}
									title={s.CountsAsMembership ? undefined : 'Does not count as membership'}
								>
									<TableCell>
										<div className='capitalize'>{s.Processor || '—'}</div>
										{s.ProcessorSubscriptionID && (
											<div className='text-muted-foreground font-mono text-xs'>{s.ProcessorSubscriptionID}</div>
										)}
									</TableCell>
									<TableCell>
										<Badge variant='outline'>{s.Status || '—'}</Badge>
									</TableCell>
									<TableCell className='text-right tabular-nums'>{fmtCents(s.AmountCents)}</TableCell>
									<TableCell>{s.PlanName || s.PlanId || 'Other'}</TableCell>
									<TableCell className='whitespace-nowrap'>{fmtDate(s.CreatedOnUTC)}</TableCell>
									<TableCell className='whitespace-nowrap'>{fmtDate(s.CanceledOnUTC)}</TableCell>
									<TableCell className='whitespace-nowrap'>{fmtDate(s.PaidThruUTC)}</TableCell>
									<TableCell className='whitespace-nowrap'>{fmtDate(s.AccessEndsOnUTC)}</TableCell>
									<TableCell className='text-right tabular-nums'>{fmtCents(s.TotalPaidCents)}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</CardContent>
		</Card>
	);
}

export function MemberPaymentsTable({ history }: { history: GetMemberHistoryResponse }) {
	return (
		<Card>
			<CardHeader>
				<CardTitle>Payments</CardTitle>
			</CardHeader>
			<CardContent className='overflow-x-auto'>
				{history.Payments.length === 0 ? (
					<p className='text-muted-foreground text-sm'>No payments.</p>
				) : (
					<Table className='text-sm'>
						<TableHeader className='bg-muted/30'>
							<TableRow>
								<TableHead>Status</TableHead>
								<TableHead className='text-right'>Amount</TableHead>
								<TableHead className='text-right'>Tax</TableHead>
								<TableHead className='text-right'>Total</TableHead>
								<TableHead>Paid on</TableHead>
								<TableHead>Paid thru</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{history.Payments.map((p) => (
								<TableRow key={p.PaymentID}>
									<TableCell>
										<Badge variant='outline'>{p.Status || '—'}</Badge>
									</TableCell>
									<TableCell className='text-right tabular-nums'>{fmtCents(p.AmountCents)}</TableCell>
									<TableCell className='text-right tabular-nums'>{fmtCents(p.TaxCents)}</TableCell>
									<TableCell className='text-right font-medium tabular-nums'>{fmtCents(p.TotalCents)}</TableCell>
									<TableCell className='whitespace-nowrap'>{fmtDate(p.PaidOnUTC ?? p.CreatedOnUTC)}</TableCell>
									<TableCell className='whitespace-nowrap'>{fmtDate(p.PaidThruUTC)}</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				)}
			</CardContent>
		</Card>
	);
}
