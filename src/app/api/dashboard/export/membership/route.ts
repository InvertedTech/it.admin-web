import type { NextRequest } from 'next/server';
import { apiClient } from '@/lib/apiBase';
import { proxyXlsx } from '@/lib/xlsxProxy';

const ALLOWED = ['range', 'start', 'end', 'granularity', 'planId', 'excludeMembers'];

/** GET /api/dashboard/export/membership?range=30d|3m|6m|1y|all&start&end&granularity&planId&excludeMembers */
export async function GET(req: NextRequest) {
	const params = new URLSearchParams();
	for (const key of ALLOWED) {
		const v = req.nextUrl.searchParams.get(key);
		if (v) params.set(key, v);
	}
	return proxyXlsx(`${apiClient.endpoints.dashboard.downloadMembershipReportXlsx}?${params}`);
}
