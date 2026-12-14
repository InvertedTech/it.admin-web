// The .NET backend always serializes an `Error` object, even on success, with
// Reason set to the string "ERROR_REASON_NO_ERROR". Treat that as no error.
export function isApiError(err: unknown): boolean {
	if (!err) return false;
	if (typeof err === 'string') return true;
	const e = err as any;
	const reason = e.Reason ?? e.reason;
	if (reason && reason !== 'ERROR_REASON_NO_ERROR' && reason !== 0) return true;
	const validation = e.Validation ?? e.validation;
	return Array.isArray(validation) && validation.length > 0;
}

export type SubmitErrors = {
	form: string | string[];
	fields: Record<string, string>;
};

const pathSegments = (path: string): string[] =>
	path
		.split(/[.\/[\]]+/)
		.map((seg) => seg.replace(/[_\s-]/g, '').toLowerCase())
		.filter(Boolean);

// Find the form field a backend validation path refers to. The backend names
// fields by their proto path (e.g. "Public.Video.HtmlBody"), which is not
// always the form's field name ("Public.ContentDataOneof.value.HtmlBody"), so
// fall back to the last path segment when it identifies exactly one field.
function resolveFieldName(
	path: string,
	fieldNames: string[],
): string | undefined {
	const want = pathSegments(path);
	if (!want.length) return undefined;
	const candidates = fieldNames.map((name) => ({
		name,
		segs: pathSegments(name),
	}));
	const exact = candidates.find((c) => c.segs.join('.') === want.join('.'));
	if (exact) return exact.name;
	const last = want[want.length - 1];
	const byLast = candidates.filter(
		(c) => c.segs[c.segs.length - 1] === last,
	);
	return byLast.length === 1 ? byLast[0].name : undefined;
}

// Names of the fields currently rendered by a TanStack form.
export function mountedFieldNames(formApi: any): string[] {
	return Object.entries(formApi?.fieldInfo ?? {})
		.filter(([, info]) => Boolean((info as any)?.instance))
		.map(([name]) => name);
}

// Turn an APIError into the { form, fields } shape TanStack Form's
// setErrorMap expects. Validation issues that match a rendered field are
// attached to that field; anything else is listed in the form-level message
// so no server message is dropped.
export function apiErrorToSubmitErrors(
	err: unknown,
	fieldNames: string[],
	fallback: string,
): SubmitErrors {
	const e = (err ?? {}) as any;
	const raw = String(
		typeof err === 'string' ? err : (e.Message ?? e.message ?? ''),
	).trim();
	const isGeneric = !raw || /^unknown error\.?$/i.test(raw);
	const issues = e.Validation ?? e.validation;

	const fields: Record<string, string> = {};
	const unmatched: string[] = [];
	if (Array.isArray(issues)) {
		for (const issue of issues) {
			const path = String(issue?.field ?? issue?.Field ?? '');
			const msg = String(
				issue?.message ?? issue?.Message ?? 'Invalid value',
			);
			const name = resolveFieldName(path, fieldNames);
			if (name) fields[name] = fields[name] ? `${fields[name]} ${msg}` : msg;
			else unmatched.push(path ? `${path}: ${msg}` : msg);
		}
	}

	const hasFieldErrors = Object.keys(fields).length > 0;
	const lines: string[] = [];
	if (!isGeneric) lines.push(raw);
	else if (hasFieldErrors) lines.push('Please fix the highlighted fields.');
	else if (!unmatched.length) lines.push(fallback);
	lines.push(...unmatched);

	return { form: lines.length === 1 ? lines[0] : lines, fields };
}
