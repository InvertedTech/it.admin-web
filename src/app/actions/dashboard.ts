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

export async function getKpis() {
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

		return res;
	} catch (error) {
		console.error('Error Getting KPIS: ', error);
		return create(GetKpisResponseSchema);
	}
}

const PAID_SUBSCRIPTIONS_RANGE_PARAM: Record<DashboardRange, string> = {
	[DashboardRange.UNSPECIFIED]: 'DASHBOARD_RANGE_LAST_30_DAYS',
	[DashboardRange.LAST_30_DAYS]: 'DASHBOARD_RANGE_LAST_30_DAYS',
	[DashboardRange.LAST_3_MONTHS]: 'DASHBOARD_RANGE_LAST_3_MONTHS',
	[DashboardRange.LAST_6_MONTHS]: 'DASHBOARD_RANGE_LAST_6_MONTHS',
	[DashboardRange.LAST_1_YEAR]: 'DASHBOARD_RANGE_LAST_1_YEAR',
};

export async function getPaidSubscriptions(
	range: DashboardRange = DashboardRange.LAST_30_DAYS,
): Promise<PaidSubscriptionsReport | undefined> {
	try {
		const param =
			PAID_SUBSCRIPTIONS_RANGE_PARAM[range] ??
			PAID_SUBSCRIPTIONS_RANGE_PARAM[DashboardRange.LAST_30_DAYS];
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
