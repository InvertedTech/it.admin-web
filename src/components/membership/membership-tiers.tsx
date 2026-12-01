import Link from 'next/link';
import type { MembershipReport } from '@inverted-tech/fragments/Dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DEFINITIONS, fmtCents, fmtCount, fmtRate, membersFiltersToSearch, num } from '@/lib/membership';
import { HelpTip } from './help-tip';
import { TierShareChart, type TierShare } from './tier-share-chart';
import { tierColor } from './tier-colors';

export function MembershipTiers({ report, linkToMembers }: { report: MembershipReport; linkToMembers: boolean }) {
	const tiers = report.Tiers;
	const shares: TierShare[] = tiers.map((t, i) => ({
		key: `tier${i}`,
		name: t.PlanName || t.PlanId || 'Other',
		active: num(t.Metrics?.ActiveAtEnd),
		share: t.ShareOfActiveAtEnd ?? 0,
	}));
	const totalActive = num(report.Summary?.Current?.ActiveAtEnd) || shares.reduce((s, t) => s + t.active, 0);

	return (
		<Card>
			<CardHeader>
				<CardTitle className='flex items-center gap-1'>
					Tier breakdown <HelpTip text={DEFINITIONS.tier} />
				</CardTitle>
				<CardDescription>Per-tier metrics for the selected period and share of active members at period end.</CardDescription>
			</CardHeader>
			<CardContent>
				{tiers.length === 0 ? (
					<p className='text-muted-foreground py-6 text-center text-sm'>No tier data for this period.</p>
				) : (
					<div className='grid grid-cols-1 items-center gap-6 @5xl/main:grid-cols-[260px_1fr]'>
						<TierShareChart tiers={shares} totalActive={totalActive} />
						<div className='overflow-x-auto'>
							<Table className='text-sm'>
								<TableHeader className='bg-muted/30'>
									<TableRow>
										<TableHead>Tier</TableHead>
										<TableHead className='text-right'>Price</TableHead>
										<TableHead className='text-right'>Active</TableHead>
										<TableHead className='text-right'>Share</TableHead>
										<TableHead className='text-right'>New</TableHead>
										<TableHead className='text-right'>Resubs</TableHead>
										<TableHead className='text-right'>Cancels</TableHead>
										<TableHead className='text-right'>Expired</TableHead>
										<TableHead className='text-right'>Churn</TableHead>
										<TableHead className='text-right'>MRR</TableHead>
										<TableHead className='text-right'>Revenue</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{tiers.map((t, i) => {
										const m = t.Metrics;
										const name = shares[i].name;
										return (
											<TableRow key={t.PlanId || `other-${i}`}>
												<TableCell className='font-medium'>
													<span className='inline-flex items-center gap-2'>
														<span className='size-2.5 shrink-0 rounded-sm' style={{ background: tierColor(i) }} />
														{linkToMembers && t.PlanId ? (
															<Link
																className='hover:underline'
																href={`/membership/members?${membersFiltersToSearch({ planId: t.PlanId, status: 'active' })}`}
															>
																{name}
															</Link>
														) : (
															name
														)}
													</span>
												</TableCell>
												<TableCell className='text-muted-foreground text-right tabular-nums'>
													{num(t.TierAmountCents) ? fmtCents(t.TierAmountCents) : '—'}
												</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtCount(m?.ActiveAtEnd)}</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtRate(t.ShareOfActiveAtEnd)}</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtCount(m?.NewSubscribers)}</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtCount(m?.Resubscriptions)}</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtCount(m?.Cancellations)}</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtCount(m?.Expirations)}</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtRate(m?.ChurnRate)}</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtCents(m?.MrrCentsAtEnd)}</TableCell>
												<TableCell className='text-right tabular-nums'>{fmtCents(m?.RevenueCents)}</TableCell>
											</TableRow>
										);
									})}
								</TableBody>
							</Table>
						</div>
					</div>
				)}
			</CardContent>
		</Card>
	);
}
