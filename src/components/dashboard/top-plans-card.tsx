import type { TopPlanByRevenue } from '@inverted-tech/fragments/Dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { fmtCents, num } from '@/lib/membership';

export function TopPlansByRevenueCard({ plans, className }: { plans?: TopPlanByRevenue[]; className?: string }) {
	const list = plans ?? [];
	const total = list.reduce((s, p) => s + num(p.RevenueCents), 0);
	return (
		<Card className={className}>
			<CardHeader>
				<CardTitle>Top plans by revenue</CardTitle>
				<CardDescription>Subscription revenue by plan for the current period.</CardDescription>
			</CardHeader>
			<CardContent>
				<Table className='text-sm'>
					<TableHeader className='bg-muted/30'>
						<TableRow>
							<TableHead>Plan</TableHead>
							<TableHead className='text-right'>Revenue</TableHead>
							<TableHead className='w-[40%]'>Share</TableHead>
						</TableRow>
					</TableHeader>
					<TableBody>
						{list.length === 0 ? (
							<TableRow>
								<TableCell colSpan={3} className='text-muted-foreground text-center'>
									No plan revenue data available.
								</TableCell>
							</TableRow>
						) : (
							list.map((p) => {
								const cents = num(p.RevenueCents);
								const share = total ? cents / total : 0;
								return (
									<TableRow key={p.PlanId || p.PlanName}>
										<TableCell className='font-medium'>{p.PlanName || p.PlanId || 'Other'}</TableCell>
										<TableCell className='text-right tabular-nums'>{fmtCents(cents)}</TableCell>
										<TableCell>
											<div className='flex items-center gap-2'>
												<div className='bg-muted h-2 flex-1 overflow-hidden rounded'>
													<div className='bg-primary h-full rounded' style={{ width: `${share * 100}%` }} />
												</div>
												<span className='text-muted-foreground w-12 text-right text-xs tabular-nums'>
													{(share * 100).toFixed(1)}%
												</span>
											</div>
										</TableCell>
									</TableRow>
								);
							})
						)}
					</TableBody>
				</Table>
			</CardContent>
		</Card>
	);
}
