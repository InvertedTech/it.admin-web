import type { NextRequest } from 'next/server';
import { apiClient } from '@/lib/apiBase';
import { proxyXlsx } from '@/lib/xlsxProxy';

/** GET /api/dashboard/export/members/{userId} */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ userId: string }> }) {
	const { userId } = await ctx.params;
	return proxyXlsx(apiClient.endpoints.dashboard.downloadMemberHistoryXlsx(encodeURIComponent(userId)));
}
