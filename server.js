#!/usr/bin/env node
/* ============================================================
   OgaFix server — zero-dependency Node backend + static host
   - Serves the built SPA from ./public and images from ../img
   - Owns ALL escrow state + business logic (single source of truth)
   - Persists to data.json (atomic write). Swappable for Supabase later:
     the state shapes here map 1:1 to the planned tables.
   - Paystack scaffold: /api/bookings + /api/pay/confirm mirror
     init → webhook. When PAYSTACK_SECRET_KEY is set, swap the
     confirm handler for webhook verification (see README).
   ============================================================ */
'use strict';
const http = require('http');
const https = require('https');
const crypto = require('crypto');
const fs   = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUB  = __dirname; // flat phone-friendly layout: index.html + images sit beside server.js
const DBF  = path.join(__dirname, 'data.json');
const PORT = Number(process.env.PORT || 3000);

/* ---- seed data shared with the docs/demo (src/data.js) ---- */
const seedSrc = fs.readFileSync(path.join(__dirname, 'data.js'), 'utf8'); // flat layout
const { CATS, AREAS, ARTISANS, APPS } = new Function(
  seedSrc + '\n;return { CATS, AREAS, ARTISANS, APPS };'
)();

function seedState(){
  const now = Date.now(), D = 864e5;
  return {
    seq: 2482,
    viewPro: 'ade',
    bookings: [
      { id:'BK-2481', pro:'ade', task:'AC Gas Refill (R22 / R410a)', amount:18000, callout:3000,
        when:'Today · 2–4pm', area:'Lokongoma', addr:'12B Saliyu Street, Lokongoma',
        phone:'0803 123 4567', custName:'You (demo)',
        note:'AC cools weakly in the afternoon; probably needs gas.',
        status:'job_done', created: now - 3*D },
      { id:'BK-2477', pro:'chinedu', task:'Full Servicing (small gen)', amount:12500, callout:2500,
        when:'Tomorrow · 9–11am', area:'Ganaja', addr:'5 Roadblock Street, Ganaja',
        phone:'0803 123 4567', custName:'You (demo)',
        note:'Generator starts then stops after a few minutes.',
        status:'accepted', created: now - D },
      { id:'BK-2479', pro:'musa', task:'Socket / Switch Replacement', amount:5500, callout:2000,
        when:'Last week · 10–12pm', area:'Phase 2', addr:'7 Commissioner Road, Phase 2',
        phone:'0803 123 4567', custName:'You (demo)',
        note:'Burnt socket in the kitchen.',
        status:'released', created: now - 9*D, releasedAt: now - 8*D }
    ],
    balances: {},
    apps: APPS.map(a => ({ ...a, status: 'pending' })),
    avail: {}
  };
}

/* ---- Firebase Firestore (permanent storage) ----
   Zero-dependency client: signs a service-account JWT with Node's built-in
   crypto and talks to the Firestore REST API. Activated by 3 env vars:
   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY.
   Without them the server falls back to the local data.json file.        */
const FB = {
  projectId:   (process.env.FIREBASE_PROJECT_ID   || '').trim(),
  clientEmail: (process.env.FIREBASE_CLIENT_EMAIL || '').trim(),
  privateKey:  (process.env.FIREBASE_PRIVATE_KEY  || '')
    .replace(/\\n/g, '\n').replace(/\r/g, '')
};
if (FB.privateKey && !FB.privateKey.endsWith('\n')) FB.privateKey += '\n';
const FB_ON = !!(FB.projectId && FB.clientEmail && FB.privateKey.includes('BEGIN PRIVATE KEY'));

let S = null;
let fbTok = null;
let saveChain = Promise.resolve();

function httpsReq(method, url, body, headers){
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const data = body == null ? null : (typeof body === 'string' ? body : JSON.stringify(body));
    const req = https.request({
      hostname: u.hostname, path: u.pathname + u.search, method,
      headers: Object.assign({ 'Content-Type': 'application/json' }, headers || {},
        data ? { 'Content-Length': Buffer.byteLength(data) } : {})
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        let out = null; try { out = d ? JSON.parse(d) : null; } catch (e) {}
        if (res.statusCode >= 200 && res.statusCode < 300) return resolve(out);
        const e = new Error('HTTP ' + res.statusCode + (out && out.error ? ' — ' + (out.error.message || JSON.stringify(out.error)).slice(0, 200) : (d || '').slice(0, 200)));
        e.status = res.statusCode; reject(e);
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

function fbSignJWT(){
  const now = Math.floor(Date.now() / 1000);
  const head = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claims = Buffer.from(JSON.stringify({
    iss: FB.clientEmail,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now, exp: now + 3600
  })).toString('base64url');
  const input = head + '.' + claims;
  const sig = crypto.createSign('RSA-SHA256').update(input).sign(FB.privateKey, 'base64url');
  return input + '.' + sig;
}

async function fbToken(){
  if (fbTok && Date.now() < fbTok.exp - 5 * 60000) return fbTok.t;
  const res = await httpsReq('POST', 'https://oauth2.googleapis.com/token',
    'grant_type=' + encodeURIComponent('urn:ietf:params:oauth:grant-type:jwt-bearer') +
    '&assertion=' + encodeURIComponent(fbSignJWT()),
    { 'Content-Type': 'application/x-www-form-urlencoded' });
  if (!res || !res.access_token) throw new Error('Google token endpoint returned no access_token');
  fbTok = { t: res.access_token, exp: Date.now() + (res.expires_in || 3600) * 1000 };
  return fbTok.t;
}

const fbDocURL = () => 'https://firestore.googleapis.com/v1/projects/' + FB.projectId + '/databases/(default)/documents/ogafix/state';

async function fbLoadState(){
  try {
    const doc = await httpsReq('GET', fbDocURL(), null, { Authorization: 'Bearer ' + await fbToken() });
    const v = doc && doc.fields && doc.fields.json && doc.fields.json.stringValue;
    return v ? JSON.parse(v) : null;
  } catch (e) {
    if (e.status === 404) return null;      // first run — no document yet
    throw e;
  }
}

async function fbSaveState(obj){
  const token = await fbToken();
  await httpsReq('PATCH', fbDocURL(),
    { fields: { json: { stringValue: JSON.stringify(obj) } } },
    { Authorization: 'Bearer ' + token });
}

/* persist(): local mirror (always, best-effort) + Firestore (queue-serialized) */
function persist(){
  const snapshot = S;
  if (!snapshot) return;
  try {
    const tmp = DBF + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(snapshot));
    fs.renameSync(tmp, DBF);
  } catch (e) { /* ephemeral FS — non-fatal */ }
  if (!FB_ON) return;
  if (JSON.stringify(snapshot).length > 900000){
    console.error('Firebase save skipped: state exceeds 900KB document limit');
    return;
  }
  saveChain = saveChain.then(() => fbSaveState(snapshot))
    .catch(e => console.error('Firebase save failed (data still served locally):', e.message));
}

async function initDB(){
  if (FB_ON){
    try {
      const remote = await fbLoadState();
      if (remote && Array.isArray(remote.bookings)){
        S = remote;
        console.log('Firebase: state loaded from Firestore — ' + S.bookings.length + ' bookings');
      } else {
        S = seedState();
        await fbSaveState(S);
        console.log('Firebase: fresh state seeded into Firestore');
      }
      persist();
      return;
    } catch (e) {
      console.error('Firebase unavailable this run — using local file. Reason: ' + e.message);
    }
  }
  try { S = JSON.parse(fs.readFileSync(DBF, 'utf8')); }
  catch (e) { S = seedState(); persist(); }
}

/* ---- escrow state machine (server is the only judge) ---- */
const pro = id => ARTISANS.find(a => a.id === id);
const bk  = id => S.bookings.find(b => b.id === id);
const ACTIVE = ['funded', 'accepted', 'job_done', 'disputed'];
const NG = n => '₦' + Number(n).toLocaleString('en-NG');

const ok  = (msg, warn)  => ({ ok: true, msg: msg || '', warn: !!warn });
const err = error        => ({ ok: false, error });

const ACTIONS = {
  accept(a){
    if (!a || a.status !== 'funded') return err('Booking is not awaiting acceptance');
    a.status = 'accepted';
    return ok('Job accepted — customer notified on WhatsApp');
  },
  decline(a){
    if (!a || a.status !== 'funded') return err('Only funded bookings can be declined');
    a.status = 'declined';
    return ok('Job declined — escrow auto-refunds to the customer', true);
  },
  done(a){
    if (!a || a.status !== 'accepted') return err('Accept the job first');
    a.status = 'job_done';
    return ok('Marked done — customer asked to inspect & approve');
  },
  release(a){ /* customer approval OR admin force-release */
    if (!a || !['job_done', 'disputed', 'accepted', 'funded'].includes(a.status))
      return err('Nothing to release for this booking');
    a.status = 'released'; a.releasedAt = Date.now();
    const out = Math.round(a.amount * 0.9);
    S.balances[a.pro] = (S.balances[a.pro] || 0) + out;
    return ok('Funds released — ' + NG(out) + ' now available to ' + (pro(a.pro) || {}).short);
  },
  freeze(a, args){
    if (!a || a.status !== 'job_done') return err('Only jobs awaiting approval can be disputed');
    a.status = 'disputed'; a.reason = String(args.reason || 'Not specified').slice(0, 200);
    return ok('Escrow frozen — a mediator will WhatsApp you within 2 hours', true);
  },
  refund(a){
    if (!a || !ACTIVE.includes(a.status)) return err('Only active bookings can be refunded');
    a.status = 'refunded';
    return ok('Escrow refunded to customer', true);
  },
  withdraw(a, args){
    const bal = S.balances[args.id] || 0;
    if (!bal) return err('Nothing to withdraw yet');
    S.balances[args.id] = 0;
    return ok('Withdrawal sent — ' + NG(bal) + ' on its way to GTBank ••1234 (demo)');
  },
  toggleAvail(a, args){
    if (!pro(args.id)) return err('Unknown artisan');
    S.avail[args.id] = !!args.v;
    return ok(args.v ? 'You\'re visible in search — Available today'
                     : 'Hidden from search — marked Busy today');
  },
  switchPro(a, args){
    if (!pro(args.id)) return err('Unknown artisan');
    S.viewPro = args.id;
    return ok('');
  },
  adminApp(a, args){
    const app = S.apps[args.i];
    if (!app) return err('No such application');
    app.status = args.ok ? 'approved' : 'rejected';
    return ok(app.name + (args.ok ? ' approved — onboarding started' : ' rejected'));
  },
  reset(){ S = seedState(); return ok('Demo data reset'); }
};

/* ---- background sweep: simulate artisan acceptance + payment expiry ----
   In production these two are replaced by:
   - artisan acceptance: a real authenticated action
   - payment: Paystack charge.success webhook                      */
function sweep(){
  if (!S) return;
  const now = Date.now();
  let dirty = false;
  for (const b of S.bookings){
    if (b.status === 'pending_pay' && now - b.created > 15 * 60000){ b.status = 'expired'; dirty = true; }
    else if (b.status === 'funded'    && now - b.created > 10000)   { b.status = 'accepted'; dirty = true; }
  }
  if (dirty) persist();
}
setInterval(sweep, 5000);
sweep();

/* ---- helpers ---- */
function json(res, obj, code = 200){
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function body(req){
  return new Promise((resolve, reject) => {
    let d = '';
    req.on('data', c => { d += c; if (d.length > 1e6){ reject(new Error('Payload too large')); req.destroy(); } });
    req.on('end', () => { try { resolve(d ? JSON.parse(d) : {}); } catch (e) { resolve({}); } });
    req.on('error', reject);
  });
}

const MIME = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8',  '.json':'application/json',
  '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.png':'image/png',
  '.svg':'image/svg+xml', '.ico':'image/x-icon', '.webp':'image/webp', '.txt':'text/plain'
};
const BLOCKED = new Set(['server.js', 'data.json', 'package.json', 'DEPLOY-STEPS.txt']);
function serveStatic(res, rel, baseDir){
  const real = path.resolve(baseDir, rel);
  if (!real.startsWith(path.resolve(baseDir) + path.sep) && real !== path.resolve(baseDir)){
    res.writeHead(403); return res.end('Forbidden');
  }
  if (BLOCKED.has(path.basename(real))){ res.writeHead(404, {'Content-Type':'text/plain'}); return res.end('Not found'); }
  fs.stat(real, (er, st) => {
    if (er || !st.isFile()){ res.writeHead(404, {'Content-Type':'text/plain'}); return res.end('Not found'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(real).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': real.includes(path.join('img', '')) ? 'public, max-age=604800' : 'no-cache'
    });
    fs.createReadStream(real).pipe(res);
  });
}

/* ---- routes ---- */
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  try {
    /* full state bundle the SPA needs */
    if (p === '/api/state'){
      return json(res, { ok: true, state: S, artisans: ARTISANS, cats: CATS, areas: AREAS });
    }

    /* create booking (pre-payment). Server recomputes price from the
       artisan's rate card — the client cannot set the amount. */
    if (p === '/api/bookings' && req.method === 'POST'){
      const b = await body(req);
      const art = pro(b.proId);
      if (!art) return json(res, err('Unknown artisan'));
      const task = String(b.task || '').slice(0, 120);
      const taskPrice = Number(b.taskPrice);
      if (!task)                return json(res, err('Select a task'));
      if (!Number.isFinite(taskPrice) || taskPrice < 0) return json(res, err('Bad task price'));
      /* anti-tamper: the price must exist on this artisan's rate card (or be 0 = inspection) */
      if (taskPrice !== 0 && !art.rates.some(r => r[1] === taskPrice))
        return json(res, err('Task price does not match the rate card'));
      if (!b.when)              return json(res, err('Pick a preferred date'));
      if (!b.addr || String(b.addr).trim().length < 6)  return json(res, err('Enter the job address (house number & street)'));
      if (!b.phone || String(b.phone).trim().length < 7) return json(res, err('Enter a valid WhatsApp number'));
      const booking = {
        id: 'BK-' + (++S.seq),
        pro: art.id, task,
        amount: art.callout + taskPrice,
        callout: art.callout,
        when: String(b.when).slice(0, 60),
        area: String(b.area || art.area).slice(0, 40),
        addr: String(b.addr).slice(0, 140),
        phone: String(b.phone).slice(0, 30),
        custName: 'You (demo)',
        note: String(b.note || '').slice(0, 300),
        status: 'pending_pay',
        created: Date.now()
      };
      S.bookings.unshift(booking);
      persist();
      return json(res, { ok: true, booking });
    }

    /* payment confirmation — SIMULATED Paystack webhook.
       Production: verify signature, match reference, then set funded. */
    if (p === '/api/pay/confirm' && req.method === 'POST'){
      const { id } = await body(req);
      const b = bk(id);
      if (!b) return json(res, err('Unknown booking'));
      if (b.status !== 'pending_pay') return json(res, err('This booking is not awaiting payment'));
      b.status = 'funded';
      b.created = Date.now(); b.paidAt = Date.now();
      persist();
      return json(res, { ok: true, id: b.id });
    }

    /* action bus — every state change goes through ACTIONS with guards */
    if (p === '/api/action' && req.method === 'POST'){
      const args = await body(req);
      const fn = ACTIONS[args.type];
      if (!fn) return json(res, err('Unknown action: ' + args.type));
      const target = args.id ? bk(args.id) : null;
      const r = fn(target, args);
      if (r.ok) persist();
      return json(res, r);
    }

    if (p === '/api/reset' && req.method === 'POST'){
      const r = ACTIONS.reset(null, {});
      persist();
      return json(res, r);
    }

    /* static files */
    if (p.startsWith('/img/')) return serveStatic(res, p.slice('/img/'.length), __dirname);
    return serveStatic(res, p === '/' ? 'index.html' : p.slice(1), PUB);
  } catch (e) {
    return json(res, { ok: false, error: 'Server error: ' + e.message }, 500);
  }
});

initDB().then(() => {
  server.listen(PORT, '0.0.0.0', () => {
    console.log('OgaFix server running on http://0.0.0.0:' + PORT);
    console.log('Storage mode: ' + (FB_ON ? 'FIREBASE FIRESTORE (permanent — survives restarts)' : 'local file (resets on restart)'));
    console.log('Bookings in DB: ' + S.bookings.length);
  });
});
