#!/usr/bin/env node
// Wdrożenie dist/ na hosting (home.pl) przez FTPS (FTP z szyfrowaniem TLS).
//
//   npm run deploy -- --dry-run     pokaż, co by się zmieniło (nic nie wysyła)
//   npm run deploy                  wyślij nowe i zmienione pliki
//   npm run deploy -- --prune       dodatkowo usuń z serwera pliki, których nie ma w paczce
//   npm run deploy -- --yes         nie pytaj o potwierdzenie (np. drugi raz z rzędu)
//
// Dane logowania: deploy/.env.deploy (wzór: deploy/.env.deploy.example).
// Na serwerze zapisywany jest plik .deploy-manifest.json z sumami SHA-256
// wysłanych plików. Dzięki niemu kolejne wdrożenia wysyłają tylko zmiany.

import { Client } from 'basic-ftp';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { Readable, Writable } from 'node:stream';
import { createInterface } from 'node:readline/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEPLOY_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DEPLOY_DIR, '..');
const DIST = path.join(ROOT, 'dist');
const ENV_FILE = path.join(DEPLOY_DIR, '.env.deploy');
const MANIFEST = '.deploy-manifest.json';

const args = new Set(process.argv.slice(2));
const DRY = args.has('--dry-run') || args.has('-n');
const PRUNE = args.has('--prune');
const YES = args.has('--yes') || args.has('-y');
const VERBOSE = args.has('--verbose');

// Pliki, których --prune nigdy nie usunie (ustawienia serwera, logi, statystyki).
const NEVER_PRUNE = [/^\.well-known\//, /^cgi-bin\//, /^stats\//, /^logs?\//, /^\.user\.ini$/, /^kontakt\.config\.php$/, /^\.ftpquota$/];

function fail(msg) {
  console.error(`\n✖ ${msg}\n`);
  process.exit(1);
}

function readEnv() {
  if (!existsSync(ENV_FILE)) {
    fail(`Brak pliku deploy/.env.deploy.\n  Skopiuj deploy/.env.deploy.example jako deploy/.env.deploy i uzupełnij go (instrukcja: deploy/README.md).`);
  }
  const env = {};
  for (const raw of readFileSync(ENV_FILE, 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    env[line.slice(0, eq).trim()] = value;
  }
  const missing = ['FTP_HOST', 'FTP_USER', 'FTP_PASSWORD', 'FTP_REMOTE_DIR'].filter((k) => !env[k]);
  if (missing.length) fail(`W deploy/.env.deploy brakuje: ${missing.join(', ')}`);
  return {
    host: env.FTP_HOST,
    port: Number(env.FTP_PORT || 21),
    user: env.FTP_USER,
    password: env.FTP_PASSWORD,
    remoteDir: '/' + env.FTP_REMOTE_DIR.replace(/\\/g, '/').replace(/^\/+|\/+$/g, ''),
    secure: (env.FTP_SECURE || 'explicit').toLowerCase(), // explicit | implicit
    siteUrl: env.SITE_URL || '',
  };
}

function walk(dir, base = dir, out = new Map()) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, base, out);
    else if (entry.isFile()) out.set(path.relative(base, full).split(path.sep).join('/'), full);
  }
  return out;
}

function sha256(file) {
  return createHash('sha256').update(readFileSync(file)).digest('hex');
}

// Paczka = dist/ + .htaccess i .user.ini z deploy/ (jeśli dist ich nie ma) + kontakt.config.php (jeśli właściciel go utworzył).
function buildPackage() {
  if (!existsSync(DIST) || !statSync(DIST).isDirectory()) fail('Brak katalogu dist/. Najpierw uruchom: npm run build');
  const files = walk(DIST);
  if (!files.has('index.html')) fail('dist/ nie zawiera index.html. Czy build się udał?');
  const extras = [
    ['.htaccess', path.join(DEPLOY_DIR, '.htaccess')],
    ['.user.ini', path.join(DEPLOY_DIR, '.user.ini')],
    ['kontakt.config.php', path.join(DEPLOY_DIR, 'kontakt.config.php')],
  ];
  for (const [remote, local] of extras) {
    if (!files.has(remote) && existsSync(local)) files.set(remote, local);
  }
  const pkg = new Map();
  for (const [rel, full] of files) pkg.set(rel, { full, size: statSync(full).size, hash: sha256(full) });
  return pkg;
}

async function downloadText(client, remotePath) {
  const chunks = [];
  const sink = new Writable({ write(chunk, _enc, cb) { chunks.push(chunk); cb(); } });
  await client.downloadTo(sink, remotePath);
  return Buffer.concat(chunks).toString('utf8');
}

async function listRemote(client, dir, rel = '', out = new Map()) {
  for (const item of await client.list(dir)) {
    if (item.name === '.' || item.name === '..') continue;
    const r = rel ? `${rel}/${item.name}` : item.name;
    if (item.isDirectory) await listRemote(client, `${dir}/${item.name}`, r, out);
    else out.set(r, item.size);
  }
  return out;
}

function fmtSize(n) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} kB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
}

async function main() {
  const cfg = readEnv();
  const pkg = buildPackage();

  const client = new Client(30_000);
  client.ftp.verbose = VERBOSE;
  console.log(`→ Łączę z ${cfg.host}:${cfg.port} (FTPS ${cfg.secure}) jako ${cfg.user}…`);
  try {
    await client.access({
      host: cfg.host,
      port: cfg.port,
      user: cfg.user,
      password: cfg.password,
      secure: cfg.secure === 'implicit' ? 'implicit' : true,
    });
  } catch (err) {
    fail(`Nie udało się połączyć: ${err.message}\n  Sprawdź FTP_HOST, FTP_USER i hasło w deploy/.env.deploy oraz czy konto FTP jest aktywne w panelu.`);
  }

  try {
    try {
      await client.cd(cfg.remoteDir);
    } catch {
      fail(`Na serwerze nie ma katalogu ${cfg.remoteDir}. Sprawdź FTP_REMOTE_DIR (katalog domeny z panelu home.pl).`);
    }
    await client.cd('/');

    const remote = await listRemote(client, cfg.remoteDir);
    let manifest = {};
    if (remote.has(MANIFEST)) {
      try { manifest = JSON.parse(await downloadText(client, `${cfg.remoteDir}/${MANIFEST}`)).files || {}; } catch { manifest = {}; }
    }

    const toAdd = [], toUpdate = [], unchanged = [], orphans = [];
    for (const [rel, f] of pkg) {
      if (!remote.has(rel)) toAdd.push(rel);
      else if (manifest[rel] === f.hash && remote.get(rel) === f.size) unchanged.push(rel);
      else toUpdate.push(rel);
    }
    for (const rel of remote.keys()) {
      if (rel === MANIFEST || pkg.has(rel)) continue;
      orphans.push(rel);
    }
    const toDelete = PRUNE ? orphans.filter((r) => !NEVER_PRUNE.some((re) => re.test(r))) : [];
    const kept = orphans.filter((r) => !toDelete.includes(r));

    // Kolejność wysyłki: najpierw zasoby, na końcu HTML/PHP/.htaccess,
    // żeby nowa strona nie wskazywała na pliki, których jeszcze nie ma.
    const late = (r) => /\.(html|php)$/.test(r) || r === '.htaccess';
    const uploads = [...toAdd, ...toUpdate].sort((a, b) => Number(late(a)) - Number(late(b)) || a.localeCompare(b));
    const uploadBytes = uploads.reduce((s, r) => s + pkg.get(r).size, 0);

    console.log(`\nKatalog na serwerze: ${cfg.remoteDir}`);
    console.log(`Paczka: ${pkg.size} plików, na serwerze: ${remote.size} plików${Object.keys(manifest).length ? '' : ' (brak manifestu z poprzedniego wdrożenia, porównanie po samej obecności pliku)'}\n`);
    for (const r of toAdd) console.log(`  + nowy       ${r} (${fmtSize(pkg.get(r).size)})`);
    for (const r of toUpdate) console.log(`  ~ zmieniony  ${r} (${fmtSize(pkg.get(r).size)})`);
    for (const r of toDelete) console.log(`  - usunę      ${r}`);
    if (kept.length) {
      console.log(`\n  Na serwerze zostaje ${kept.length} plików spoza paczki${PRUNE ? ' (chronione)' : ' (usuń je flagą --prune)'}:`);
      for (const r of kept.slice(0, 30)) console.log(`    · ${r}`);
      if (kept.length > 30) console.log(`    · … i ${kept.length - 30} więcej`);
    }
    console.log(`\nPodsumowanie: ${toAdd.length} nowych, ${toUpdate.length} zmienionych, ${unchanged.length} bez zmian, ${toDelete.length} do usunięcia. Do wysłania: ${fmtSize(uploadBytes)}.`);

    if (DRY) {
      console.log('\n(--dry-run: nic nie zostało wysłane ani usunięte)');
      return;
    }
    if (!uploads.length && !toDelete.length) {
      console.log('\nSerwer jest aktualny. Nic do zrobienia.');
      return;
    }
    if (!YES) {
      if (!process.stdin.isTTY) fail('Brak potwierdzenia. Uruchom w terminalu albo dodaj --yes.');
      const rl = createInterface({ input: process.stdin, output: process.stdout });
      const answer = (await rl.question(`\nOpublikować na ${cfg.siteUrl || cfg.host + cfg.remoteDir}? Wpisz "tak": `)).trim().toLowerCase();
      rl.close();
      if (answer !== 'tak') { console.log('Przerwano. Nic nie zostało zmienione.'); return; }
    }

    const newManifest = { ...manifest };
    for (const r of [...unchanged]) newManifest[r] = pkg.get(r).hash;
    let i = 0;
    for (const r of uploads) {
      i++;
      const remotePath = `${cfg.remoteDir}/${r}`;
      await client.ensureDir(path.posix.dirname(remotePath));
      await client.cd('/');
      await client.uploadFrom(pkg.get(r).full, remotePath);
      newManifest[r] = pkg.get(r).hash;
      console.log(`  ✓ [${i}/${uploads.length}] ${r}`);
    }
    for (const r of toDelete) {
      await client.remove(`${cfg.remoteDir}/${r}`);
      delete newManifest[r];
      console.log(`  ✓ usunięto ${r}`);
    }
    for (const r of Object.keys(newManifest)) if (!pkg.has(r) && !remote.has(r)) delete newManifest[r];
    const body = JSON.stringify({ deployedAt: new Date().toISOString(), files: newManifest }, null, 2);
    await client.uploadFrom(Readable.from([body]), `${cfg.remoteDir}/${MANIFEST}`);

    console.log(`\n✔ Gotowe. ${uploads.length} plików wysłanych, ${toDelete.length} usuniętych.${cfg.siteUrl ? ` Sprawdź: ${cfg.siteUrl}` : ''}`);
  } finally {
    client.close();
  }
}

main().catch((err) => fail(err.message || String(err)));
