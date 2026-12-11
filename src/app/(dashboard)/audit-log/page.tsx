'use server';
import { searchAuditLogEntries } from '@/app/actions/auditLog';
import { AuditLogSearchView } from '@/components/admin/audit-log-search-view';
import { requireRole } from '@/lib/rbac';
import { isAdminOrHigher } from '@/lib/roleHelpers';
import { create } from '@bufbuild/protobuf';
import { timestampFromDate } from '@bufbuild/protobuf/wkt';
import { SearchEntriesRequestSchema } from '@inverted-tech/fragments/AuditLog';

type Props = {
	searchParams: Promise<{
		PageSize: string;
		PageOffset: string;
		ActionPrefix?: string;
		ActorUserID?: string;
		TargetUserID?: string;
		ResourceType?: string;
		ResourceID?: string;
		OccurredAfterUTC?: string;
		OccurredBeforeUTC?: string;
	}>;
};

function toInt(v: string | undefined, fallback: number) {
	if (!v) return fallback;
	const n = Number.parseInt(v, 10);
	return Number.isFinite(n) ? n : fallback;
}

function toTimestamp(v: string | undefined) {
	if (!v) return undefined;
	const d = new Date(v);
	return Number.isNaN(d.getTime()) ? undefined : timestampFromDate(d);
}

export default async function AuditLogPage(props: Props) {
	await requireRole(isAdminOrHigher);
	const sp = (await props.searchParams) ?? {};
	const pageSize = toInt(sp.PageSize, 25);
	const pageOffset = toInt(sp.PageOffset, 0);
	const filters = {
		ActionPrefix: sp.ActionPrefix?.trim() ?? '',
		ActorUserID: sp.ActorUserID?.trim() ?? '',
		TargetUserID: sp.TargetUserID?.trim() ?? '',
		ResourceType: sp.ResourceType?.trim() ?? '',
		ResourceID: sp.ResourceID?.trim() ?? '',
		OccurredAfterUTC: sp.OccurredAfterUTC ?? '',
		OccurredBeforeUTC: sp.OccurredBeforeUTC ?? '',
	};

	const logs = await searchAuditLogEntries(
		create(SearchEntriesRequestSchema, {
			PageSize: pageSize,
			PageOffset: pageOffset,
			ActionPrefix: filters.ActionPrefix,
			ActorUserID: filters.ActorUserID,
			TargetUserID: filters.TargetUserID,
			ResourceType: filters.ResourceType,
			ResourceID: filters.ResourceID,
			OccurredAfterUTC: toTimestamp(filters.OccurredAfterUTC),
			OccurredBeforeUTC: toTimestamp(filters.OccurredBeforeUTC),
		}),
	);
	return (
		<>
			<AuditLogSearchView
				data={logs.Entries}
				pageSize={pageSize}
				pageOffset={pageOffset}
				pageTotalItems={logs.PageTotalItems}
				filters={filters}
			/>
		</>
	);
}
