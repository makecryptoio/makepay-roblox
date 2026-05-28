import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();

const requiredFiles = [
  'README.md',
  'package.json',
  'src/MakePayServer.lua',
  'examples/roblox/ServerScript.lua',
  'examples/node-relay/makepay.js',
  'examples/node-relay/server.js',
  'test/relay.test.js',
  'docs/SETUP.md',
  'docs/ROADMAP.md',
  'docs/REPOSITORY_PROTECTION.md',
  'SECURITY.md',
  'CONTRIBUTING.md',
  '.github/workflows/validate.yml',
  '.github/dependabot.yml',
];

const forbidden = [
  new RegExp('Jo' + 'zef', 'i'),
  new RegExp('orange' + 'btc', 'i'),
  new RegExp('vcp' + '_[A-Za-z0-9]+'),
  new RegExp('sbp' + '_[A-Za-z0-9]+'),
  new RegExp('Payments' + '2025'),
];

function walk(dir) {
  const entries = [];
  for (const name of readdirSync(dir)) {
    if (['.git', 'node_modules', 'dist'].includes(name)) {
      continue;
    }
    const path = join(dir, name);
    const stat = statSync(path);
    if (stat.isDirectory()) {
      entries.push(...walk(path));
    } else {
      entries.push(path);
    }
  }
  return entries;
}

for (const file of requiredFiles) {
  if (!existsSync(join(root, file))) {
    throw new Error(`Missing required file: ${file}`);
  }
}

const moduleSource = readFileSync(join(root, 'src/MakePayServer.lua'), 'utf8');
for (const needle of ['HttpService:RequestAsync', 'pcall', 'X-MakePay-Relay-Secret', 'createPaymentLink']) {
  if (!moduleSource.includes(needle)) {
    throw new Error(`Roblox ModuleScript is missing ${needle}`);
  }
}

const relay = readFileSync(join(root, 'examples/node-relay/makepay.js'), 'utf8');
for (const needle of ['X-MakeCrypto-Key-Id', 'verifyWebhook', 'verifyRelaySecret']) {
  if (!relay.includes(needle)) {
    throw new Error(`Relay helper is missing ${needle}`);
  }
}

for (const path of walk(root)) {
  const rel = relative(root, path);
  if (/\.(png|jpg|jpeg|gif|webp|zip|tar|gz)$/i.test(rel)) {
    continue;
  }
  const content = readFileSync(path, 'utf8');
  for (const pattern of forbidden) {
    if (pattern.test(content)) {
      throw new Error(`Forbidden identifier or secret-like value found in ${rel}`);
    }
  }
}

console.log('MakePay Roblox module validation passed.');

