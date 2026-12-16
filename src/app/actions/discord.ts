'use server';

import { create, toJsonString } from '@bufbuild/protobuf';
import { authHeaders } from '@/lib/cookies';
import { APIErrorSchema, APIErrorReason } from '@inverted-tech/fragments';
import {
	GetOtherDiscordConnectionResponse,
	GetOtherDiscordConnectionResponseSchema,
	PushOtherTierResponse,
	PushOtherTierResponseSchema,
	UnlinkOtherResponse,
	UnlinkOtherResponseSchema,
	DiscordBulkAction,
	DiscordBulkActionStartRequestSchema,
	DiscordBulkActionStartResponse,
	DiscordBulkActionCancelRequestSchema,
	DiscordBulkActionCancelResponse,
	DiscordBulkActionStatusResponse,
} from '@inverted-tech/fragments/Authentication/Discord';

const API_BASE_URL = process.env.API_BASE_URL!;
const API_BASE = `${API_BASE_URL}`;

export async function StartDiscordBulkAction(action: DiscordBulkAction) {
	try {
		const url = `${API_BASE}/discord/admin/bulk/start`;
		const req = create(DiscordBulkActionStartRequestSchema, {
			Action: action,
		});

		const res = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(await authHeaders()),
			},
			body: toJsonString(DiscordBulkActionStartRequestSchema, req),
		});

		const body: DiscordBulkActionStartResponse = await res.json();
		return body;
	} catch (error) {
		console.error(error);
		return undefined;
	}
}

export async function CancelDiscordBulkAction(action: DiscordBulkAction) {
	try {
		const url = `${API_BASE}/discord/admin/bulk/cancel`;
		const req = create(DiscordBulkActionCancelRequestSchema, {
			Action: action,
		});

		const res = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(await authHeaders()),
			},
			body: toJsonString(DiscordBulkActionCancelRequestSchema, req),
		});

		const body: DiscordBulkActionCancelResponse = await res.json();
		return body;
	} catch (error) {
		console.error(error);
		return undefined;
	}
}

export async function GetDiscordBulkActionStatus() {
	try {
		const url = `${API_BASE}/discord/admin/bulk`;
		const res = await fetch(url, {
			method: 'GET',
			headers: {
				...(await authHeaders()),
			},
		});

		const body: DiscordBulkActionStatusResponse = await res.json();
		return body;
	} catch (error) {
		console.error(error);
		return undefined;
	}
}

const unknownError = () =>
	create(APIErrorSchema, {
		Message: 'Unknown Error',
		Reason: APIErrorReason.ERROR_REASON_UNKNOWN,
	});

export async function AdminGetDiscordConnection(userId: string) {
	try {
		const url = `${API_BASE}/discord/admin/user/${encodeURIComponent(userId)}/connection`;
		const res = await fetch(url, {
			method: 'GET',
			headers: {
				...(await authHeaders()),
			},
			cache: 'no-store',
		});

		const body: GetOtherDiscordConnectionResponse = await res.json();
		return body;
	} catch (error) {
		console.error(error);
		return create(GetOtherDiscordConnectionResponseSchema, { Error: unknownError() });
	}
}

export async function AdminPushDiscordTier(userId: string) {
	try {
		const url = `${API_BASE}/discord/admin/user/${encodeURIComponent(userId)}/tier`;
		const res = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(await authHeaders()),
			},
			body: JSON.stringify({}),
		});

		const body: PushOtherTierResponse = await res.json();
		return body;
	} catch (error) {
		console.error(error);
		return create(PushOtherTierResponseSchema, { Error: unknownError() });
	}
}

export async function AdminUnlinkDiscord(userId: string) {
	try {
		const url = `${API_BASE}/discord/admin/user/${encodeURIComponent(userId)}/unlink`;
		const res = await fetch(url, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				...(await authHeaders()),
			},
			body: JSON.stringify({}),
		});

		const body: UnlinkOtherResponse = await res.json();
		return body;
	} catch (error) {
		console.error(error);
		return create(UnlinkOtherResponseSchema, { Error: unknownError() });
	}
}
