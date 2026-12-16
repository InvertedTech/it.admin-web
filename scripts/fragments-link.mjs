// Points node_modules/@inverted-tech/fragments at a local Fragments working copy, or back at the npm version.
// Nothing in package.json or pnpm-lock.yaml changes, so nothing here can be committed by accident.
//
//   pnpm fragments:local    link to FRAGMENTS_LOCAL_PATH (from .env.local or the environment)
//   pnpm fragments:npm      restore the installed npm version
//   pnpm fragments:status   show which one is in use
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const linkPath = path.join(root, 'node_modules', '@inverted-tech', 'fragments');
const savedPath = path.join(root, 'node_modules', '.fragments-npm-target');
const mode = process.argv[2];

function fail(message) {
	console.error(`fragments: ${message}`);
	process.exit(1);
}

function readEnvLocal(name) {
	const file = path.join(root, '.env.local');
	if (!fs.existsSync(file)) return undefined;
	const line = fs
		.readFileSync(file, 'utf8')
		.split(/\r?\n/)
		.find((l) => l.trim().startsWith(`${name}=`));
	return line?.slice(line.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '');
}

function currentTarget() {
	try {
		return fs.realpathSync(linkPath);
	} catch {
		return undefined;
	}
}

function isInsideProject(target) {
	return !path.relative(root, target).startsWith('..');
}

// Removes only the link itself; never recurses into the folder it points at.
function removeLink() {
	const stat = fs.lstatSync(linkPath, { throwIfNoEntry: false });
	if (!stat) return;
	try {
		fs.unlinkSync(linkPath);
	} catch {
		fs.rmdirSync(linkPath);
	}
}

function link(target) {
	removeLink();
	fs.mkdirSync(path.dirname(linkPath), { recursive: true });
	fs.symlinkSync(target, linkPath, 'junction');
}

const current = currentTarget();

if (mode === 'local') {
	const configured = process.env.FRAGMENTS_LOCAL_PATH ?? readEnvLocal('FRAGMENTS_LOCAL_PATH');
	if (!configured) fail('set FRAGMENTS_LOCAL_PATH in .env.local');

	const target = path.resolve(root, configured);
	const pkgFile = path.join(target, 'package.json');
	if (!fs.existsSync(pkgFile)) fail(`no package.json at ${target}`);
	if (JSON.parse(fs.readFileSync(pkgFile, 'utf8')).name !== '@inverted-tech/fragments') fail(`${target} is not @inverted-tech/fragments`);
	if (!fs.existsSync(path.join(target, 'dist'))) console.warn('fragments: no dist/ yet; run `npm run build:gen` in Fragments');

	if (!current) fail('the package is not installed; run pnpm install first');
	if (isInsideProject(current)) fs.writeFileSync(savedPath, current);

	link(target);
	console.log(`fragments: using local copy ${target}`);
	console.log('fragments: restart `pnpm dev` after each Fragments rebuild');
} else if (mode === 'npm') {
	if (current && isInsideProject(current)) {
		console.log('fragments: already using the npm version');
	} else if (!fs.existsSync(savedPath)) {
		fail('no saved npm location; run `pnpm install --force` to restore it');
	} else {
		link(fs.readFileSync(savedPath, 'utf8').trim());
		fs.rmSync(savedPath);
		console.log('fragments: using the npm version');
	}
} else if (mode === 'status') {
	if (!current) console.log('fragments: not installed');
	else console.log(isInsideProject(current) ? `fragments: npm version (${current})` : `fragments: LOCAL copy (${current})`);
} else {
	fail('usage: fragments-link.mjs local | npm | status');
}
