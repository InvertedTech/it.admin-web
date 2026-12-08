/**
 * Helpers that turn a pasted YouTube / Rumble link into the bare video ID
 * that the content record stores (RumbleVideoId / YoutubeVideoId).
 * A value that is already a bare ID is returned unchanged.
 */

export type VideoIdParse = {
	/** The ID to store, or the trimmed input when nothing could be extracted. */
	id: string;
	/** Set when the input looks like a link we can't turn into an embeddable ID. */
	warning?: string;
};

function toUrl(raw: string): URL | null {
	const v = raw.trim();
	if (!/[./]/.test(v)) return null;
	try {
		return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? v : `https://${v}`);
	} catch {
		return null;
	}
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/;

export function parseYoutubeVideoId(raw: string): VideoIdParse {
	const v = (raw ?? '').trim();
	if (!v) return { id: '' };
	if (YOUTUBE_ID.test(v)) return { id: v };

	const url = toUrl(v);
	const host = url?.hostname.replace(/^(www\.|m\.|music\.)/, '') ?? '';
	if (!url || !/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(host)) {
		return { id: v };
	}

	let candidate: string | null = null;
	if (host === 'youtu.be') {
		candidate = url.pathname.split('/')[1] ?? null;
	} else if (url.searchParams.get('v')) {
		candidate = url.searchParams.get('v');
	} else {
		const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
		candidate = m?.[1] ?? null;
	}

	if (candidate && YOUTUBE_ID.test(candidate)) return { id: candidate };
	return {
		id: v,
		warning: "Couldn't find a video ID in this YouTube link. Paste the video's watch link or its 11-character ID.",
	};
}

export function parseRumbleVideoId(raw: string): VideoIdParse {
	const v = (raw ?? '').trim();
	if (!v) return { id: '' };

	const url = toUrl(v);
	const host = url?.hostname.replace(/^www\./, '') ?? '';
	if (!url || !/(^|\.)rumble\.com$/.test(host)) return { id: v };

	const embed = url.pathname.match(/^\/embed\/([A-Za-z0-9]+)/);
	if (embed) return { id: embed[1] };

	return {
		id: v,
		warning:
			"This is a Rumble page link, which uses a different ID than the player. On Rumble, open Share → Embed and paste the embed link (rumble.com/embed/…).",
	};
}
