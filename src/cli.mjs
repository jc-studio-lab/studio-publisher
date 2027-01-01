#!/usr/bin/env node
// Uso:
//   node cli.mjs check   --root <repo>            valida guardias + huellas (sin publicar)
//   node cli.mjs approve --root <repo> <mes>      genera approvals/<mes>.lock.json con las huellas
//   node cli.mjs publish --root <repo> --state <published.json> [--dry-run]
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { checkPost } from './lib/guards.mjs';
import { buildLock, verifyPost, loadCaption } from './lib/approval.mjs';
import { selectDue, pendingMarks } from './lib/due.mjs';
import { publishInstagram, publishFacebook } from './adapters/meta.mjs';

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (name) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : undefined; };
const root = opt('root') ?? process.cwd();
const json = (p) => JSON.parse(readFileSync(p, 'utf8'));
const brand = json(join(root, 'brand.json'));
const months = () => readdirSync(join(root, 'calendar')).filter((f) => /^\d{4}-\d{2}\.json$/.test(f)).map((f) => f.replace('.json', ''));

function load(month) {
  const calendar = json(join(root, 'calendar', `${month}.json`));
  const lockPath = join(root, 'approvals', `${month}.lock.json`);
  return { calendar, lock: existsSync(lockPath) ? json(lockPath) : null };
}

function validate(month) {
  const { calendar, lock } = load(month);
  const problems = [];
  const ids = new Set();
  for (const post of calendar.posts) {
    if (ids.has(post.id)) problems.push(`${post.id}: id repetido`);
    ids.add(post.id);
    for (const e of checkPost(post, brand, loadCaption(root, post))) problems.push(`${post.id}: ${e}`);
    if (post.status === 'approved') { const v = verifyPost(root, post, lock); if (v) problems.push(`${post.id}: ${v}`); }
  }
  return { calendar, lock, problems };
}

if (cmd === 'check') {
  let bad = 0;
  for (const m of months()) { const { problems } = validate(m); problems.forEach((p) => console.error(`✗ ${m} ${p}`)); bad += problems.length; }
  console.log(bad ? `${bad} problema(s)` : 'Todo en orden');
  process.exit(bad ? 1 : 0);
}

if (cmd === 'approve') {
  const month = args.find((a) => /^\d{4}-\d{2}$/.test(a));
  if (!month) { console.error('Indica el mes: approve 2027-01'); process.exit(2); }
  const { calendar } = load(month);
  const errs = calendar.posts.filter((p) => p.status === 'approved').flatMap((p) => checkPost(p, brand, loadCaption(root, p)).map((e) => `${p.id}: ${e}`));
  if (errs.length) { errs.forEach((e) => console.error(`✗ ${e}`)); process.exit(1); }
  mkdirSync(join(root, 'approvals'), { recursive: true });
  writeFileSync(join(root, 'approvals', `${month}.lock.json`), JSON.stringify(buildLock(root, calendar), null, 2) + '\n');
  console.log(`Aprobación generada: approvals/${month}.lock.json`);
}

if (cmd === 'publish') {
  if (process.env.PAUSE === 'true') { console.log('PAUSA activa: no se publica nada.'); process.exit(0); }
  const dry = args.includes('--dry-run');
  const statePath = opt('state') ?? join(root, 'published.json');
  const state = existsSync(statePath) ? json(statePath) : {};
  const stuck = pendingMarks(state);
  if (stuck.length) { console.error(`Hay intentos sin confirmar (${stuck.join(', ')}). Revisa a mano en Facebook/Instagram y corrige el estado antes de seguir.`); process.exit(3); }
  const save = () => { mkdirSync(dirname(statePath), { recursive: true }); writeFileSync(statePath, JSON.stringify(state, null, 2) + '\n'); };
  const now = Date.now();
  const repo = process.env.GITHUB_REPOSITORY, sha = process.env.GITHUB_SHA;
  let failed = false;
  for (const month of months()) {
    const { calendar, problems } = validate(month);
    const badIds = new Set(problems.map((p) => p.split(':')[0]));
    for (const { post, platforms } of selectDue(calendar.posts, now, state)) {
      if (badIds.has(post.id)) { console.error(`✗ ${post.id} bloqueada por guardias o aprobación`); failed = true; continue; }
      const caption = loadCaption(root, post);
      const imageUrl = `https://raw.githubusercontent.com/${repo}/${sha}/${post.image}`; // commit exacto: inmutable
      for (const p of platforms) {
        if (dry) { console.log(`[simulacro] ${post.id} → ${p}`); continue; }
        state[post.id] = { ...(state[post.id] ?? {}), [p]: { status: 'pending', at: new Date().toISOString() } }; save();
        try {
          const id = p === 'instagram'
            ? await publishInstagram({ igId: process.env.META_IG_ID, token: process.env.META_PAGE_TOKEN, imageUrl, caption, story: post.story, aiGenerated: post.ai_generated })
            : await publishFacebook({ pageId: process.env.META_PAGE_ID, token: process.env.META_PAGE_TOKEN, imageUrl, caption, story: post.story });
          state[post.id][p] = { status: 'published', at: new Date().toISOString(), remote_id: String(id) }; save();
          console.log(`✓ ${post.id} → ${p}`);
        } catch (e) { // se deja 'pending': la siguiente ejecución se detiene hasta revisión humana
          console.error(`✗ ${post.id} → ${p}: ${e.message}`); failed = true;
        }
      }
    }
  }
  process.exit(failed ? 1 : 0);
}
