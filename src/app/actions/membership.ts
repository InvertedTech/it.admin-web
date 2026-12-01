'use server';

import { fromJson, type DescMessage, type JsonValue, type MessageShape } from '@bufbuild/protobuf';
import {
	GetMemberHistoryResponseSchema,
	GetMembershipReportResponseSchema,
	ListMembersResponseSchema,
	type GetMemberHistoryResponse,
	type GetMembershipReportResponse,
	type ListMembersResponse,
} from '@inverted-tech/fragments/Dashboard';
import { apiClient } from '@/lib/apiBase';
import { authHeaders, getSession } from '@/lib/cookies';
import { canViewMemberData } from '@/lib/roleHelpers';
import {
	membersFiltersToApiQuery,
	membershipFiltersToApiQuery,
	type MembersFilters,
	type MembershipFilters,
} from '@/lib/membership';

export type ApiResult<T> =
	| { ok: true; data: T }
	| { ok: false; status: number; message: string };

async function getDashboardJson<S extends DescMessage>(
	schema: S,
	url: string,
): Promise<ApiResult<MessageShape<S>>> {
	try {
		const res = await fetch(url, {
			method: 'GET',
			cache: 'no-store',
			headers: { Accept: 'application/json', ...(await authHeaders()) },
		});
		if (!res.ok) {
			const body = await res.text().catch(() => '');
			console.error(`Dashboard API ${res.status} for ${url}: ${body.slice(0, 500)}`);
			return { ok: false, status: res.status, message: describeStatus(res.status, res.statusText) };
		}
		const json = (await res.json()) as JsonValue;
		return { ok: true, data: fromJson(schema, json, { ignoreUnknownFields: true }) };
	} catch (error) {
		console.error(`Dashboard API request failed for ${url}:`, error);
		return {
			ok: false,
			status: 0,
			message: 'Could not reach the dashboard API. Check that the backend is running.',
		};
	}
}

function describeStatus(status: number, statusText: string): string {
	switch (status) {
		case 401:
			return 'Your session has expired. Sign in again.';
		case 403:
			return "You don't have permission to view this data.";
		case 404:
			return 'Not found.';
		default:
			return `The dashboard API returned ${status}${statusText ? ` ${statusText}` : ''}.`;
	}
}

async function memberDataAllowed(): Promise<boolean> {
	const session = await getSession();
	return canViewMemberData(session?.roles ?? []);
}

const FORBIDDEN = { ok: false as const, status: 403, message: "You don't have permission to view member data." };

export async function getMembershipReport(
	filters: MembershipFilters,
): Promise<ApiResult<GetMembershipReportResponse>> {
	const url = `${apiClient.endpoints.dashboard.getMembershipReport}?${membershipFiltersToApiQuery(filters)}`;
	return getDashboardJson(GetMembershipReportResponseSchema, url);
}

export async function listMembers(filters: MembersFilters): Promise<ApiResult<ListMembersResponse>> {
	if (!(await memberDataAllowed())) return FORBIDDEN;
	const url = `${apiClient.endpoints.dashboard.listMembers}?${membersFiltersToApiQuery(filters)}`;
	return getDashboardJson(ListMembersResponseSchema, url);
}

export async function getMemberHistory(userId: string): Promise<ApiResult<GetMemberHistoryResponse>> {
	if (!(await memberDataAllowed())) return FORBIDDEN;
	const url = apiClient.endpoints.dashboard.getMemberHistory(encodeURIComponent(userId));
	return getDashboardJson(GetMemberHistoryResponseSchema, url);
}
