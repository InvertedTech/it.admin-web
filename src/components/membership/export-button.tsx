'use client';

import * as React from 'react';
import { IconFileSpreadsheet } from '@tabler/icons-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

function filenameFrom(disposition: string | null, fallback: string): string {
	if (!disposition) return fallback;
	const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(disposition);
	if (star) {
		try {
			return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ''));
		} catch {
			/* fall through */
		}
	}
	const plain = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition);
	return plain ? plain[1].trim() : fallback;
}

/** Downloads an .xlsx from one of the /api/dashboard/export/* proxy routes. */
export function ExportButton({
	href,
	fallbackName,
	label = 'Export to Excel',
	size = 'sm',
	variant = 'outline',
}: {
	href: string;
	fallbackName: string;
	label?: string;
	size?: 'sm' | 'default';
	variant?: 'outline' | 'default' | 'secondary';
}) {
	const [busy, setBusy] = React.useState(false);

	async function onClick() {
		setBusy(true);
		try {
			const res = await fetch(href, { cache: 'no-store' });
			if (!res.ok) {
				const body = (await res.json().catch(() => null)) as { message?: string } | null;
				toast.error(
					res.status === 403
						? "You don't have permission to export this data."
						: (body?.message ?? `Export failed (${res.status}).`),
				);
				return;
			}
			const blob = await res.blob();
			const url = URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = filenameFrom(res.headers.get('content-disposition'), fallbackName);
			document.body.appendChild(a);
			a.click();
			a.remove();
			setTimeout(() => URL.revokeObjectURL(url), 1000);
		} catch {
			toast.error('Export failed. Check your connection and try again.');
		} finally {
			setBusy(false);
		}
	}

	return (
		<Button type='button' size={size} variant={variant} onClick={onClick} disabled={busy}>
			{busy ? <Spinner className='size-4' /> : <IconFileSpreadsheet className='size-4' />}
			{label}
		</Button>
	);
}
