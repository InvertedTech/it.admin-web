'use server';
import { authHeaders } from '@/lib/cookies';
import { create } from '@bufbuild/protobuf';
import {
	DashboardRange,
	GetKpisResponse,
	GetKpisResponseSchema,
	GetPaidSubscriptionsResponse,
	PaidSubscriptionsReport,
} from '@inverted-tech/fragments/Dashboard';
import { apiClient } from '@/lib/apiBase';

export type KpisResult = { kpis: GetKpisResponse; error?: string };

export async function getKpis(): Promise<KpisResult> {
	try {
		const res = await apiClient.call<GetKpisResponse>(
			apiClient.endpoints.dashboard.getDashboard,
			{
				method: 'GET',
				headers: {
					...(await authHeaders()),
				},
			},
		);

		return { kpis: res };
	} catch (error) {
		console.error('Error Getting KPIS: ', error);
		return {
			kpis: create(GetKpisResponseSchema),
			error: error instanceof Error ? error.message : 'Unknown error',
		};
	}
}

const PAID_SUBSCRIPTIONS_RANGE_PARAM: Partial<Record<DashboardRange, string>> = {
	[DashboardRange.UNSPECIFIED]: 'DASHBOARD_RANGE_LAST_30_DAYS',
	[DashboardRange.LAST_30_DAYS]: 'DASHBOARD_RANGE_LAST_30_DAYS',
	[DashboardRange.LAST_3_MONTHS]: 'DASHBOARD_RANGE_LAST_3_MONTHS',
	[DashboardRange.LAST_6_MONTHS]: 'DASHBOARD_RANGE_LAST_6_MONTHS',
	[DashboardRange.LAST_1_YEAR]: 'DASHBOARD_RANGE_LAST_1_YEAR',
	[DashboardRange.ALL_TIME]: 'DASHBOARD_RANGE_ALL_TIME',
};

export async function getPaidSubscriptions(
	range: DashboardRange = DashboardRange.LAST_30_DAYS,
): Promise<PaidSubscriptionsReport | undefined> {
	try {
		const param =
			PAID_SUBSCRIPTIONS_RANGE_PARAM[range] ?? 'DASHBOARD_RANGE_LAST_30_DAYS';
		const res = await apiClient.call<GetPaidSubscriptionsResponse>(
			`${apiClient.endpoints.dashboard.getDashboard}/paid-subscriptions?Range=${param}`,
			{
				method: 'GET',
				headers: {
					...(await authHeaders()),
				},
			},
		);

		return res?.Report;
	} catch (error) {
		console.error('Error Getting Paid Subscriptions: ', error);
		return undefined;
	}
}
