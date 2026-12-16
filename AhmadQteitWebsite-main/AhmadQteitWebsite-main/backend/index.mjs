// Neon Function: API for the Ahmad Qteit site, CRM and content panel.
// No dependencies: talks to Postgres through Neon's SQL-over-HTTP endpoint using DATABASE_URL.
import { createHmac, timingSafeEqual, scryptSync, randomBytes } from 'node:crypto';

const DB_URL = process.env.DATABASE_URL || '';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const SECRET = process.env.SESSION_SECRET || ADMIN_PASSWORD;
const SESSION_HOURS = 12;

/* ---------------- database ---------------- */
const pgArr = (a) => '{' + a.map((x) => '"' + String(x).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"').join(',') + '}';
async function sql(query, params = []) {
  params = params.map((p) => (Array.isArray(p) ? pgArr(p) : p));
  const host = new URL(DB_URL.replace(/^postgres(ql)?:/, 'https:')).hostname;
  const res = await fetch(`https://${host}/sql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': DB_URL },
    body: JSON.stringify({ query, params }),
  });
  const out = await res.json();
  if (!res.ok) throw new Error(out.message || 'db error');
  return out.rows || [];
}

/* Postgres array text like {a,"b c"} -> JS array (the HTTP endpoint may return arrays as text) */
function parseArr(v) {
  if (Array.isArray(v)) return v;
  if (typeof v !== 'string' || !v.startsWith('{')) return [];
  const out = [], re = /"((?:[^"\\]|\\.)*)"|([^,{}]+)/g;
  let m;
  while ((m = re.exec(v.slice(1, -1)))) out.push(m[1] !== undefined ? m[1].replace(/\\(.)/g, '$1') : m[2]);
  return out;
}
const fixLead = (r) => ({ ...r, tags: parseArr(r.tags) });

/* ---------------- http helpers ---------------- */
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
};
const SEC = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Cross-Origin-Resource-Policy': 'cross-origin' };
const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...SEC, ...CORS, ...extra } });

/* ---------------- auth: signed, expiring token ---------------- */
const sign = (v) => createHmac('sha256', SECRET).update(v).digest('hex');
function makeToken() {
  const exp = String(Date.now() + SESSION_HOURS * 3600e3);
  return `${exp}.${sign(exp)}`;
}
function authed(req) {
  if (!SECRET) return false;
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  const [exp, sig] = tok.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const a = Buffer.from(sig), b = Buffer.from(sign(exp));
  return a.length === b.length && timingSafeEqual(a, b);
}
const digest = (k, v) => createHmac('sha256', k).update(String(v)).digest();
const hashPw = (pw, salt) => scryptSync(String(pw), salt, 32).toString('hex');
// The login comes from the database once it has been changed in the panel; until then the deploy-time settings are used.
async function loadAccount() {
  const r = await sql('select email, pw_hash, salt from admin_account where id = 1');
  return r[0] || null;
}
async function currentEmail() { const a = await loadAccount(); return a ? a.email : ADMIN_EMAIL; }
async function checkLogin(email, password) {
  const acct = await loadAccount();
  const wantEmail = acct ? acct.email : ADMIN_EMAIL;
  const okE = timingSafeEqual(digest('em', String(email).trim().toLowerCase()), digest('em', wantEmail)) && wantEmail.includes('@');
  let okP;
  if (acct) okP = timingSafeEqual(Buffer.from(hashPw(password, acct.salt), 'hex'), Buffer.from(acct.pw_hash, 'hex'));
  else okP = ADMIN_PASSWORD.length >= 12 && timingSafeEqual(digest('pw', password), digest('pw', ADMIN_PASSWORD));
  return okE && okP; // both are always checked so the error never says which one was wrong
}
const fails = new Map(); // tiny per-instance brute-force brake
function tooMany(ip) {
  const f = fails.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - f.t > 15 * 60e3) { fails.delete(ip); return false; }
  return f.n >= 8;
}
function noteFail(ip) {
  const f = fails.get(ip) || { n: 0, t: Date.now() };
  f.n += 1; fails.set(ip, f);
}

/* ---------------- leads ---------------- */
const STATUSES = ['new', 'contacted', 'booked', 'done', 'won', 'lost', 'spam'];
const str = (v, max = 2000) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max) : '');
// allowed answers and their points: the server recomputes the score, the browser's score is ignored
const EXP = { beginner: 1, under_1y: 2, '1_3y': 3, '3y_plus': 4 };
const STAT = { not_started: 0, demo: 1, prop: 2, live: 3 };
const HRS = { lt5: 0, '5_10': 1, '10p': 2 };
const tierFor = (n) => (n >= 8 ? 'A' : n >= 5 ? 'B' : 'C');
const hits = new Map(); // per-instance burst limit per IP
function burst(ip) {
  const now = Date.now(), list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60e3);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 6;
}

async function createLead(body, req) {
  if (!body || typeof body !== 'object') return json({ error: 'bad request' }, 400);
  const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim();
  if (burst(ip)) return json({ error: 'too many requests' }, 429);
  const d = {
    name: str(body.name, 120), email: str(body.email, 160).toLowerCase(), whatsapp: str(body.whatsapp, 30),
    country: str(body.country, 80), experience: str(body.experience, 20), trading_status: str(body.trading_status, 20),
    hours_per_week: str(body.hours_per_week, 20), goal: str(body.goal, 1500), story: str(body.story, 2500),
    lang: body.lang === 'ar' ? 'ar' : 'en', source: 'dr-ahmad-qteit-landing',
  };
  for (const k of ['name', 'email', 'whatsapp', 'country', 'goal']) if (!d[k]) return json({ error: `missing ${k}` }, 400);
  if (!(d.experience in EXP) || !(d.trading_status in STAT) || !(d.hours_per_week in HRS)) return json({ error: 'bad answer' }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return json({ error: 'bad email' }, 400);
  if (!/^\+?[0-9 ()\-]{8,30}$/.test(d.whatsapp)) return json({ error: 'bad whatsapp' }, 400);
  if (body.consent !== true) return json({ error: 'consent required' }, 400);
  const [dup, recent] = await Promise.all([
    sql(`select 1 from leads where lower(email) = $1 and created_at > now() - interval '10 minutes' limit 1`, [d.email]),
    sql(`select count(*)::int n from leads where created_at > now() - interval '1 hour'`),
  ]);
  if (dup.length) return json({ ok: true }, 201); // same person pressed twice: keep one row
  if (recent[0].n >= 300) return json({ error: 'busy, try again later' }, 429);
  const score = EXP[d.experience] + STAT[d.trading_status] + HRS[d.hours_per_week] + (d.goal.length >= 60 ? 1 : 0) + (d.story.length >= 80 ? 1 : 0);
  const rows = await sql(
    `insert into leads (name,email,whatsapp,country,experience,trading_status,hours_per_week,goal,story,score,tier,lang,source)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) returning id`,
    [d.name, d.email, d.whatsapp, d.country, d.experience, d.trading_status, d.hours_per_week, d.goal, d.story || null, score, tierFor(score), d.lang, d.source],
  );
  return json({ ok: true, id: rows[0].id }, 201);
}

const MULTI = ['status', 'tier', 'country', 'experience', 'trading_status', 'hours_per_week', 'lang'];
function leadWhere(sp) {
  const w = [], p = [];
  const add = (cond, val) => { p.push(val); w.push(cond.replace('?', '$' + p.length)); };
  for (const k of MULTI) {
    const v = (sp.get(k) || '').split(',').filter(Boolean);
    if (v.length) add(`${k} = any(?::text[])`, v);
  }
  const q = sp.get('q');
  if (q) add(`(name ilike ? or email ilike ? or whatsapp ilike ? or goal ilike ? or coalesce(story,'') ilike ? or coalesce(notes,'') ilike ?)`.replace(/\?/g, '$' + (p.length + 1)), '%' + q + '%');
  if (sp.get('min_score')) add('score >= ?', parseInt(sp.get('min_score'), 10));
  if (sp.get('max_score')) add('score <= ?', parseInt(sp.get('max_score'), 10));
  if (sp.get('from')) add('created_at >= ?::timestamptz', sp.get('from'));
  if (sp.get('to')) add("created_at < (?::date + 1)", sp.get('to'));
  if (sp.get('has_notes') === '1') w.push("coalesce(notes,'') <> ''");
  if (sp.get('followup_due') === '1') w.push('follow_up_at is not null and follow_up_at <= now()');
  const tag = sp.get('tag');
  if (tag) add('? = any(tags)', tag);
  return { where: w.length ? 'where ' + w.join(' and ') : '', params: p };
}
const SORTS = { created_at: 'created_at', score: 'score', name: 'name', country: 'country', status: 'status', tier: 'tier' };

async function listLeads(sp) {
  const { where, params } = leadWhere(sp);
  const sort = SORTS[sp.get('sort')] || 'created_at';
  const dir = sp.get('dir') === 'asc' ? 'asc' : 'desc';
  const limit = Math.min(500, parseInt(sp.get('limit'), 10) || 50);
  const offset = Math.max(0, parseInt(sp.get('offset'), 10) || 0);
  const [rows, total] = await Promise.all([
    sql(`select * from leads ${where} order by ${sort} ${dir}, id desc limit ${limit} offset ${offset}`, params),
    sql(`select count(*)::int n from leads ${where}`, params),
  ]);
  return { rows: rows.map(fixLead), total: total[0].n };
}

async function leadStats() {
  const [totals, byStatus, byTier, byCountry, byDay, facets] = await Promise.all([
    sql(`select count(*)::int total, count(*) filter (where created_at > now() - interval '7 days')::int last7,
         count(*) filter (where status='new')::int fresh, round(avg(score)::numeric,1)::float avg_score,
         count(*) filter (where follow_up_at is not null and follow_up_at <= now() and status not in ('won','lost','spam'))::int due from leads`),
    sql(`select status k, count(*)::int n from leads group by 1`),
    sql(`select tier k, count(*)::int n from leads group by 1`),
    sql(`select country k, count(*)::int n from leads group by 1 order by n desc limit 10`),
    sql(`select to_char(d,'YYYY-MM-DD') k, coalesce(c.n,0)::int n from generate_series(current_date-29, current_date, '1 day') d
         left join (select created_at::date dd, count(*) n from leads group by 1) c on c.dd = d::date order by d`),
    sql(`select (select coalesce(array_agg(distinct country order by country),'{}') from leads) countries,
                (select coalesce(array_agg(distinct tag order by tag),'{}') from (select unnest(tags) tag from leads) t) tags`),
  ]);
  return { totals: totals[0], byStatus, byTier, byCountry, byDay, countries: parseArr(facets[0].countries), tags: parseArr(facets[0].tags) };
}

async function patchLead(id, b) {
  const sets = [], p = [];
  const add = (c, v) => { p.push(v); sets.push(`${c} = $${p.length}`); };
  if ('status' in b) { if (!STATUSES.includes(b.status)) return json({ error: 'bad status' }, 400); add('status', b.status); }
  if ('tier' in b) { if (!['A', 'B', 'C'].includes(b.tier)) return json({ error: 'bad tier' }, 400); add('tier', b.tier); }
  if ('notes' in b) add('notes', str(b.notes, 8000) || null);
  if ('follow_up_at' in b) add('follow_up_at', b.follow_up_at || null);
  if ('tags' in b) add('tags', (Array.isArray(b.tags) ? b.tags : []).map((t) => str(t, 30)).filter(Boolean).slice(0, 12));
  if (!sets.length) return json({ error: 'nothing to update' }, 400);
  p.push(id);
  const rows = await sql(`update leads set ${sets.join(', ')}, updated_at = now() where id = $${p.length} returning *`, p);
  return rows[0] ? json(fixLead(rows[0])) : json({ error: 'not found' }, 404);
}

const CSV_COLS = ['id', 'created_at', 'name', 'email', 'whatsapp', 'country', 'experience', 'trading_status', 'hours_per_week', 'goal', 'story', 'score', 'tier', 'status', 'tags', 'follow_up_at', 'notes', 'lang', 'source'];
function csvCell(v) {
  if (v == null) return '';
  let s = Array.isArray(v) ? v.join('|') : String(v);
  if (/^[=+\-@]/.test(s)) s = "'" + s; // spreadsheet formula guard
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

/* ---------------- content ---------------- */
async function publicContent() {
  const [text, settings, tm] = await Promise.all([
    sql('select key,en,ar from site_text'),
    sql('select key,value from site_settings'),
    sql('select id,quote_en,quote_ar,result_en,result_ar,verified from testimonials where visible order by sort, id'),
  ]);
  const t = {};
  for (const r of text) t[r.key] = { en: r.en, ar: r.ar };
  const s = {};
  for (const r of settings) if (['video_url', 'community_url', 'instagram_url'].includes(r.key)) s[r.key] = r.value;
  return { text: t, settings: s, testimonials: tm };
}

/* ---------------- router ---------------- */
export default {
  async fetch(req) {
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const sp = url.searchParams;
    try {
      /* public */
      if (path === '/' && req.method === 'GET') return json({ ok: true, service: 'ahmad-qteit-api' });
      if ((path === '/' || path === '/apply') && req.method === 'POST') {
        const raw = await req.text();
        if (raw.length > 20000) return json({ error: 'too large' }, 413);
        let b; try { b = JSON.parse(raw); } catch { return json({ error: 'bad json' }, 400); }
        return await createLead(b, req);
      }
      if (path === '/public' && req.method === 'GET') return json(await publicContent(), 200, { 'Cache-Control': 'public, max-age=30' });

      if (path === '/admin/login' && req.method === 'POST') {
        const ip = req.headers.get('x-forwarded-for') || 'x';
        if (tooMany(ip)) return json({ error: 'too many attempts, try later' }, 429);
        const b = await req.json().catch(() => ({}));
        if (!(await checkLogin(b.email || '', b.password || ''))) { noteFail(ip); await new Promise((r) => setTimeout(r, 700)); return json({ error: 'wrong email or password' }, 401); }
        return json({ token: makeToken() });
      }

      /* admin */
      if (!path.startsWith('/admin')) return json({ error: 'not found' }, 404);
      if (!authed(req)) return json({ error: 'unauthorized' }, 401);
      const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await req.json().catch(() => ({})) : {};
      if (!body || typeof body !== 'object') return json({ error: 'bad request' }, 400);

      if (path === '/admin/account' && req.method === 'GET') return json({ email: await currentEmail() });
      if (path === '/admin/account' && req.method === 'PUT') {
        const ip = req.headers.get('x-forwarded-for') || 'x';
        if (tooMany(ip)) return json({ error: 'too many attempts, try later' }, 429);
        const email = str(body.email, 160).toLowerCase(), np = typeof body.new_password === 'string' ? body.new_password : '';
        if (!(await checkLogin(await currentEmail(), body.current_password || ''))) { noteFail(ip); await new Promise((r) => setTimeout(r, 700)); return json({ error: 'current password is wrong' }, 401); }
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'enter a valid email' }, 400);
        if (np && (np.length < 12 || np.length > 200)) return json({ error: 'new password must be at least 12 characters' }, 400);
        const old = await loadAccount();
        let salt, hash;
        if (np) { salt = randomBytes(16).toString('hex'); hash = hashPw(np, salt); }
        else if (old) { salt = old.salt; hash = old.pw_hash; }
        else { salt = randomBytes(16).toString('hex'); hash = hashPw(body.current_password, salt); } // keep the same password, move it into the database
        await sql(`insert into admin_account (id,email,pw_hash,salt,updated_at) values (1,$1,$2,$3,now())
                   on conflict (id) do update set email = $1, pw_hash = $2, salt = $3, updated_at = now()`, [email, hash, salt]);
        return json({ ok: true, email });
      }

      if (path === '/admin/leads' && req.method === 'GET') return json(await listLeads(sp));
      if (path === '/admin/leads.csv' && req.method === 'GET') {
        sp.set('limit', '500');
        const { rows } = await listLeads(sp);
        const csv = '﻿' + [CSV_COLS.join(','), ...rows.map((r) => CSV_COLS.map((c) => csvCell(r[c])).join(','))].join('\n');
        return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="leads.csv"', 'Cache-Control': 'no-store', ...SEC, ...CORS } });
      }
      if (path === '/admin/stats' && req.method === 'GET') return json(await leadStats());
      let m = path.match(/^\/admin\/leads\/(\d+)$/);
      if (m && req.method === 'PATCH') return await patchLead(m[1], body);
      if (m && req.method === 'DELETE') { await sql('delete from leads where id = $1', [m[1]]); return json({ ok: true }); }

      if (path === '/admin/content' && req.method === 'GET') return json(await publicContent());
      if (path === '/admin/text' && req.method === 'PUT') {
        const key = str(body.key, 600);
        if (!key) return json({ error: 'key required' }, 400);
        const en = str(body.en, 4000), ar = str(body.ar, 4000);
        if (!en && !ar) { await sql('delete from site_text where key = $1', [key]); return json({ ok: true, removed: true }); }
        await sql(`insert into site_text(key,en,ar) values ($1,$2,$3)
                   on conflict (key) do update set en=excluded.en, ar=excluded.ar, updated_at=now()`, [key, en || null, ar || null]);
        return json({ ok: true });
      }
      if (path === '/admin/settings' && req.method === 'PUT') {
        const allowed = ['video_url', 'community_url', 'instagram_url'];
        const urlOk = (v) => v === '' || /^https?:\/\/[^\s<>"']+$/i.test(v);
        for (const [k, v] of Object.entries(body)) {
          if (!allowed.includes(k)) continue;
          if (!urlOk(str(v, 500))) return json({ error: `${k} must be an http(s) link` }, 400);
          await sql(`insert into site_settings(key,value) values ($1,$2) on conflict (key) do update set value=excluded.value, updated_at=now()`, [k, str(v, 500)]);
        }
        return json({ ok: true });
      }

      if (path === '/admin/testimonials' && req.method === 'GET') return json(await sql('select * from testimonials order by sort, id'));
      if (path === '/admin/testimonials' && req.method === 'POST') {
        const r = await sql(`insert into testimonials(quote_en,quote_ar,result_en,result_ar,sort,visible,verified) values ($1,$2,$3,$4,$5,$6,$7) returning *`,
          [str(body.quote_en), str(body.quote_ar), str(body.result_en, 300), str(body.result_ar, 300), parseInt(body.sort, 10) || 0, body.visible !== false, body.verified === true]);
        return json(r[0], 201);
      }
      m = path.match(/^\/admin\/testimonials\/(\d+)$/);
      if (m && req.method === 'PATCH') {
        const sets = [], p = [];
        for (const k of ['quote_en', 'quote_ar', 'result_en', 'result_ar']) if (k in body) { p.push(str(body[k], 2000)); sets.push(`${k}=$${p.length}`); }
        for (const k of ['visible', 'verified']) if (k in body) { p.push(!!body[k]); sets.push(`${k}=$${p.length}`); }
        if ('sort' in body) { p.push(parseInt(body.sort, 10) || 0); sets.push(`sort=$${p.length}`); }
        if (!sets.length) return json({ error: 'nothing to update' }, 400);
        p.push(m[1]);
        const r = await sql(`update testimonials set ${sets.join(',')}, updated_at=now() where id=$${p.length} returning *`, p);
        return r[0] ? json(r[0]) : json({ error: 'not found' }, 404);
      }
      if (m && req.method === 'DELETE') { await sql('delete from testimonials where id=$1', [m[1]]); return json({ ok: true }); }

      return json({ error: 'not found' }, 404);
    } catch (e) {
      console.error('api error', String(e && e.message || e).slice(0, 300)); // details stay in the function logs, never in the response
      return json({ error: 'server error' }, 500);
    }
  },
};
