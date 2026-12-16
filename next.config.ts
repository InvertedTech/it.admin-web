import type { NextConfig } from 'next';
import fs from 'node:fs';
import path from 'node:path';

// When `pnpm fragments:local` points the package at a folder outside this project,
// Turbopack needs a root that contains both, or it refuses to load the files.
function localFragmentsRoot(): string | undefined {
	try {
		const project = process.cwd();
		const real = fs.realpathSync(path.join(project, 'node_modules', '@inverted-tech', 'fragments'));
		if (!path.relative(project, real).startsWith('..')) return undefined;

		const a = project.split(path.sep);
		const b = real.split(path.sep);
		let i = 0;
		while (i < a.length && i < b.length && a[i].toLowerCase() === b[i].toLowerCase()) i++;
		return a.slice(0, i).join(path.sep) || undefined;
	} catch {
		return undefined;
	}
}

const turbopackRoot = localFragmentsRoot();

const nextConfig: NextConfig = {
	...(turbopackRoot ? { turbopack: { root: turbopackRoot } } : {}),
	images: {
		remotePatterns: [
			{
				protocol: 'http',
				hostname: 'localhost',
				port: '8001',
				pathname: '/api/cms/asset/**',
			},
			{
				protocol: 'https',
				hostname: 'combined',
				port: '80',
				pathname: '/api/cms/asset/**',
			},
		],
	},
	experimental: {
		serverActions: {
			bodySizeLimit: '5mb',
		},
	},
};

export default nextConfig;
