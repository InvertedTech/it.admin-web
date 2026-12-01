import { NextResponse } from 'next/server';
import { authHeaders, getSession } from '@/lib/cookies';
import { canViewMemberData } from '@/lib/roleHelpers';

/**
 * Streams an .xlsx from the dashboard API to the browser, adding the admin's
 * bearer token server-side (the token lives in an httpOnly cookie).
 */
export async function proxyXlsx(url: string): Promise<Response> {
	const session = await getSession();
	if (!session) return NextResponse.json({ message: 'Not signed in.' }, { status: 401 });
	if (!canViewMemberData(session.roles)) {
		return NextResponse.json({ message: "You don't have permission to export member data." }, { status: 403 });
	}

	let upstream: Response;
	try {
		upstream = await fetch(url, { cache: 'no-store', headers: { ...(await authHeaders()) } });
	} catch (error) {
		console.error(`Export request failed for ${url}:`, error);
		return NextResponse.json({ message: 'Could not reach the dashboard API.' }, { status: 502 });
	}

	if (!upstream.ok || !upstream.body) {
		const body = await upstream.text().catch(() => '');
		console.error(`Export ${upstream.status} for ${url}: ${body.slice(0, 500)}`);
		const message =
			upstream.status === 403
				? "You don't have permission to export this data."
				: upstream.status === 404
					? 'Nothing to export.'
					: `Export failed (${upstream.status}).`;
		return NextResponse.json({ message }, { status: upstream.ok ? 502 : upstream.status });
	}

	const headers = new Headers({
		'Content-Type':
			upstream.headers.get('content-type') ??
			'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
		'Cache-Control': 'no-store',
	});
	const disposition = upstream.headers.get('content-disposition');
	if (disposition) headers.set('Content-Disposition', disposition);
	const length = upstream.headers.get('content-length');
	if (length) headers.set('Content-Length', length);
	return new Response(upstream.body, { status: 200, headers });
}
