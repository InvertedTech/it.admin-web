import { redirect } from 'next/navigation';
import type { SearchParamsRecord } from '@/lib/membership';

/** The membership overview lives on the main dashboard; keep old links working. */
export default async function MembershipRedirect({ searchParams }: { searchParams: Promise<SearchParamsRecord> }) {
	const sp = await searchParams;
	const qs = new URLSearchParams();
	for (const [k, v] of Object.entries(sp)) {
		for (const one of Array.isArray(v) ? v : v ? [v] : []) qs.append(k, one);
	}
	const query = qs.toString();
	redirect(query ? `/?${query}` : '/');
}
