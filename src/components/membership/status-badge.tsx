import { MembershipStatus } from '@inverted-tech/fragments/Dashboard';
import { Badge } from '@/components/ui/badge';
import { statusLabel } from '@/lib/membership';
import { cn } from '@/lib/utils';

const STATUS_CLASS: Record<string, string> = {
	Active: 'border-green-600/40 bg-green-600/10 text-green-700 dark:text-green-400',
	Canceling: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400',
	Lapsed: 'border-muted-foreground/30 bg-muted text-muted-foreground',
	Unknown: '',
};

export function MemberStatusBadge({ status, className }: { status: MembershipStatus; className?: string }) {
	const label = statusLabel(status);
	return (
		<Badge variant='outline' className={cn(STATUS_CLASS[label], className)}>
			{label}
		</Badge>
	);
}
