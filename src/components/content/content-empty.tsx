import {
	Empty,
	EmptyDescription,
	EmptyHeader,
	EmptyTitle,
} from '@/components/ui/empty';
import { Button } from '../ui/button';
export function ContentEmpty({ status }: { status?: number } = {}) {
	return (
		<div className="container mx-auto py-10">
			<Empty className="border">
				<EmptyHeader>
					<EmptyTitle>Content Not Found</EmptyTitle>
					<EmptyDescription>
						The requested content record could not be located.
						{status === 401 || status === 403
							? ` The server refused access (HTTP ${status}). Try signing out and back in.`
							: status && status !== 404
								? ` The server returned HTTP ${status}.`
								: ''}
					</EmptyDescription>
				</EmptyHeader>
				<div className="flex gap-2">
					<Button
						asChild
						variant="outline"
					>
						<a href="/content">Back to list</a>
					</Button>
				</div>
			</Empty>
		</div>
	);
}
