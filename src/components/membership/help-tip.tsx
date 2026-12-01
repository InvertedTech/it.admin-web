'use client';

import { IconInfoCircle } from '@tabler/icons-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export function HelpTip({ text, label = 'Definition' }: { text: string; label?: string }) {
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<button
					type='button'
					aria-label={label}
					className='text-muted-foreground hover:text-foreground inline-flex align-middle'
				>
					<IconInfoCircle className='size-3.5' />
				</button>
			</TooltipTrigger>
			<TooltipContent className='max-w-64'>{text}</TooltipContent>
		</Tooltip>
	);
}
