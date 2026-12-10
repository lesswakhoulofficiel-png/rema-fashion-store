import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.PORT || 3000);
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '';
const SESSION_SECRET = process.env.SESSION_SECRET || '';
const ALLOWED_ORIGIN = 'https://rema-fashion-store.onrender.com';
const sessions = new Map();
const loginAttempts = new Map();
const WINDOW_MS = 15 *  60 * 1000;
const MAX_ATTEMPTS = 6;
const SESSION_MS = 12 * 60 * 60 * 1000;

function send(res, status, payload, origin = '') {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin'
  });
  res.end(JSON.stringify(payload));
}
function tokenFor(now) {
  const payload = Buffer.from(JSON.stringify({iat: now, exp: now + SESSION_MS})).toString('base64url');
  const signature = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return payload + '.' + signature;
}
function validToken(token) {
  if (!SESSION_SECRET || !token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(parts[0]).digest();
  let actual;
  try { actual = Buffer.from(parts[1], 'base64url'); } catch { return false; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return false;
  try {
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    return Number.isFinite(data.exp) && data.exp > Date.now() && data.iat <= Date.now() && sessions.get(token) > Date.now();
  } catch { return false; }
}
function bearer(req) {
  const value = req.headers.authorization || '';
  return value.startsWith('Bearer ') ? value.slice(7) : '';
}
function configured() { return ADMIN_PASSWORD.length >= 12 && SESSION_SECRET.length >= 32; }

const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin || '';
  if (req.method === 'OPTIONS') {
    if (origin && origin !== ALLOWED_ORIGIN) return send(res, 403, {error:'Origine non autorisée.'}, origin);
    res.writeHead(204, {'Access-Control-Allow-Origin': ALLOWED_ORIGIN, 'Access-Control-Allow-Methods':'GET, POST, OPTIONS', 'Access-Control-Allow-Headers':'Content-Type, Authorization', 'Vary':'Origin'});
    return res.end();
  }
  if (origin && origin !== ALLOWED_ORIGIN) return send(res, 403, {error:'Origine non autorisée.'}, origin);
  if (req.url === '/health' && req.method === 'GET') return send(res, 200, {ok:true, securityConfigured:configured()}, origin);
  if (!['/api/admin/login','/api/admin/verify','/api/admin/logout'].includes(req.url)) return send(res, 404, {error:'Route introuvable.'}, origin);
  if (!configured()) return send(res, 503, {error:'La sécurité administrateur doit être configurée sur le serveur.'}, origin);

  if (req.url === '/api/admin/login' && req.method === 'POST') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown').split(',')[0].trim();
    const now = Date.now();
    const attempts = (loginAttempts.get(ip) || []).filter(t => now - t < WINDOW_MS);
    if (attempts.length >= MAX_ATTEMPTS) return send(res, 429, {error:'Trop de tentatives. Réessaie dans 15 minutes.'}, origin);
    let raw = '';
    try {
      for await (const chunk of req) { raw += chunk; if (raw.length > 4096) return send(res, 413, {error:'Requête trop volumineuse.'}, origin); }
      const body = JSON.parse(raw || '{}');
      const supplied = Buffer.from(String(body.password || ''), 'utf8');
      const expected = Buffer.from(ADMIN_PASSWORD, 'utf8');
      const match = supplied.length === expected.length && crypto.timingSafeEqual(supplied, expected);
      if (!match) {
        attempts.push(now); loginAttempts.set(ip, attempts);
        return send(res, 401, {error:'Mot de passe incorrect.'}, origin);
      }
      loginAttempts.delete(ip);
      const token = tokenFor(now);
      sessions.set(token, now + SESSION_MS);
      return send(res, 200, {ok:true, token, expiresAt:now + SESSION_MS}, origin);
    } catch { return send(res, 400, {error:'Requête invalide.'}, origin); }
  }
  const token = bearer(req);
  if (!validToken(token)) return send(res, 401, {error:'Session expirée ou invalide. Reconnecte-toi.'}, origin);
  if (req.url === '/api/admin/verify' && req.method === 'GET') return send(res, 200, {ok:true}, origin);
  if (req.url === '/api/admin/logout' && req.method === 'POST') { sessions.delete(token); return send(res, 200, {ok:true}, origin); }
  return send(res, 405, {error:'Méthode non autorisée.'}, origin);
});
server.listen(PORT, '0.0.0.0', () => console.log('REMA Fashion secure API listening on port ' + PORT));
