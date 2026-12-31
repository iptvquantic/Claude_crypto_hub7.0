// Conta sem conexão (3.6.3): falha de internet nunca tira ninguém da conta.
// Sessão guardada + servidor de contas fora do ar = as páginas da conta esperam e o app volta sozinho (nada de "crie sua
// conta" para quem já tem); login com falha passageira tenta de novo; sem resposta, explica e entra sozinho quando o
// servidor volta. Também: sessão recusada de verdade, senha errada, Sair sem internet e Sair só deste aparelho,
// bibliotecas do próprio site (e os endereços de reserva).
// Uso: node dev/test-conexao.mjs [--root]   (padrão: testa beta/)
import puppeteer from 'puppeteer-core';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { respond, makeSupabase } from './fixtures.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const SITE = 'https://iptvquantic.github.io/Claude_crypto_hub7.0/', BASE = process.argv.includes('--root') ? '' : 'beta/';
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json' };
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const fails = [];
const ok = (cond, msg) => { if (!cond) { fails.push(msg); console.log('  ✗ ' + msg); } else console.log('  ✓ ' + msg); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const KEY = 'nx3-auth', EMAIL = 'cliente@teste.com';
function session(uid, secs) {
  const exp = Math.floor(Date.now() / 1000) + secs;
  const user = { id: uid, aud: 'authenticated', role: 'authenticated', email: EMAIL, user_metadata: {}, app_metadata: {}, created_at: new Date().toISOString() };
  return JSON.stringify({ access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: uid, email: EMAIL, role: 'authenticated', aud: 'authenticated', exp })}.sig`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'rt-1', user });
}
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--lang=pt-BR', '--disable-background-networking', '--disable-component-update', '--no-first-run'] });
// srv.mode: 'ok' | 'fora' (nada responde) | '503' | 'revogada'; srv.failLogins: quantos logins falham antes de funcionar
async function open({ srv, storage = {}, hash = '#/dash' }) {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(), errs = [];
  const supa = makeSupabase({ plan: 'trial' }); srv.calls = []; srv.cdn = []; srv.supa = supa;
  await page.setViewport({ width: 1280, height: 860 });
  page.on('pageerror', (e) => errs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    const url = r.url(), m = r.method(); if (r.isInterceptResolutionHandled()) return;
    if (url.startsWith(SITE)) {
      const rel = decodeURIComponent(url.slice(SITE.length).split(/[?#]/)[0]), file = join(ROOT, rel.endsWith('/') ? rel + 'index.html' : rel);
      if (srv.noLib && /lib-[\w.-]+\.js$/.test(rel)) return r.respond({ status: 404, body: '' });
      if (existsSync(file) && statSync(file).isFile()) return r.respond({ status: 200, contentType: TYPES[extname(file)] || 'application/octet-stream', body: readFileSync(file) });
      return r.respond({ status: 404, contentType: 'text/plain', body: 'not found' });
    }
    if (url.startsWith('data:')) return r.continue();
    if (/cdn\.jsdelivr\.net|unpkg\.com/.test(url)) srv.cdn.push(url);
    if (/ccgpmnqlqsuetqindwkb\.supabase\.co/.test(url)) {
      const pth = url.replace(/^https:\/\/[^/]+/, '').split('&')[0], J = (o, s = 200) => r.respond({ status: s, headers: CORS, contentType: 'application/json', body: JSON.stringify(o) });
      if (m !== 'OPTIONS') srv.calls.push(`${m} ${pth}`);
      if (srv.mode === 'fora' || (srv.failLogins > 0 && /grant_type=password/.test(pth) && m === 'POST' && srv.failLogins--)) return r.abort('connectionfailed');
      if (m === 'OPTIONS') return r.respond({ status: 204, headers: CORS });
      if (pth.startsWith('/auth/v1/health')) return J({ name: 'GoTrue' });
      if (srv.mode === '503') return r.respond({ status: 503, headers: CORS, contentType: 'text/plain', body: 'Service Unavailable' });
      if (/refresh_token/.test(pth) && srv.mode === 'revogada') return J({ code: 400, error_code: 'refresh_token_not_found', msg: 'Invalid Refresh Token: Refresh Token Not Found' }, 400);
      if (/grant_type=password/.test(pth) && /errada/.test(r.postData() || '')) return J({ code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
    } else if (m === 'OPTIONS') return r.respond({ status: 204, headers: CORS });
    const res = respond(url, m, r.postData() || '', { pipeline: true, supabase: supa, headers: r.headers() });
    if (res) return r.respond({ status: res.status, contentType: res.contentType, body: res.body, headers: res.headers || CORS });
    return r.abort('blockedbyclient');
  });
  const seed = typeof storage === 'function' ? storage(supa) : storage;
  await page.evaluateOnNewDocument((st) => { try { if (!sessionStorage.getItem('__s')) { for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('__s', '1'); } } catch { /* */ } }, seed);
  await page.goto(SITE + BASE + 'index.html' + hash, { waitUntil: 'domcontentloaded' });
  return { ctx, page, errs, supa };
}
const st = (page) => page.evaluate(() => ({ state: ACCOUNT.state, pro: ACCOUNT.pro, chip: document.querySelector('#acct').textContent.trim(), pg: (document.querySelector('.pg.on') || {}).innerText || '', toast: document.querySelector('#toasts').innerText, saved: !!localStorage.getItem('nx3-auth'), msg: (document.querySelector('#au-msg') || {}).textContent || '', modal: !!document.querySelector('#scrim.open') }));
const until = async (page, fn, ms = 20000) => { const t0 = Date.now(); for (;;) { const s = await st(page); if (fn(s) || Date.now() - t0 > ms) return { ...s, t: (Date.now() - t0) / 1000 }; await sleep(200); } };
const enter = async (page, pass) => { await page.waitForSelector('#acct .acct-btn'); await sleep(1200); await page.click('#acct .acct-btn'); await sleep(400); await page.type('#au-email', EMAIL); await page.type('#au-pass', pass); await page.click('#au-go'); };
const entry = (supa) => supa.db.entries.push({ id: 'v1', user_id: supa.uid, type: 'buy', asset_id: 'bitcoin', sym: 'BTC', name: 'Bitcoin', binance_sym: 'BTCUSDT', date: new Date(Date.now() - 40 * 864e5).toISOString().slice(0, 10), qty: 0.05, currency: 'USD', amount_usd: 3500, amount_brl: 18900, fx_brl: 5.4, fee: 0, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), removed_at: null });

console.log('\n[1] Servidor de contas fora do ar com a sessão guardada (acesso vencido)');
{
  const srv = { mode: 'fora' }, { ctx, page, errs } = await open({ srv, hash: '#/lab', storage: (s) => ({ [KEY]: session(s.uid, -7200) }) });
  let s = await until(page, (x) => x.state === 'lost', 12000);
  ok(s.state === 'lost' && /Reconectando/.test(s.chip), `avisa em ${s.t.toFixed(0)} s que está reconectando (não mostra "Entrar"): ${s.chip}`);
  ok(/Sem conexão com a sua conta/.test(s.pg) && !/Criar conta grátis|15 dias/.test(s.pg), 'página PRO espera a conta (não oferece "criar conta" a quem já tem)');
  await sleep(33000); // a biblioteca desiste de renovar em ~25 s: era aqui que virava "visitante"
  s = await st(page);
  ok(s.state === 'lost' && s.saved, 'depois de 40 s fora do ar: a conta continua aberta e a sessão, guardada');
  for (const [pg, re] of [['alerts', /Criar conta grátis/], ['settings', /Criar conta grátis/], ['vault', /Criar conta grátis/], ['plans', /Entre na sua conta/]]) {
    await page.evaluate((p) => { location.hash = '#/' + p; }, pg); await sleep(500); s = await st(page);
    ok(/Sem conexão com a sua conta/.test(s.pg) && !re.test(s.pg), `página ${pg}: espera a conta`);
  }
  ok(!srv.calls.some((c) => /vault_entries|price_alerts|payment_claims/.test(c)), 'nada da conta foi lido sem o login (um Vault vazio enganaria)');
  await page.evaluate(() => { location.hash = '#/lab'; }); await sleep(400);
  srv.mode = 'ok'; await page.click('.pg.on [data-act=acctRetry]');
  s = await until(page, (x) => x.state === 'user' && x.pro, 15000);
  ok(s.state === 'user' && s.pro && s.t < 5, `servidor voltou: "Tentar agora" abre a conta na hora (${s.t.toFixed(1)} s)`);
  ok(/Cliente/.test(s.chip) && !/Sem conexão com a sua conta/.test(s.pg), 'nome no cabeçalho e página PRO aberta');
  // conta já aberta: uma falha ao reler o plano não fecha as páginas PRO
  srv.mode = 'fora'; await page.evaluate(() => loadProfile()); s = await st(page);
  ok(s.state === 'user' && s.pro, 'falha passageira ao reler o plano: o PRO continua aberto');
  ok(!errs.length, 'sem erro de JavaScript ' + errs.join(' | '));
  await ctx.close();
}
console.log('\n[2] Portfolio Vault volta sozinho');
{
  const srv = { mode: 'fora' }, { ctx, page, supa } = await open({ srv, hash: '#/vault', storage: (s) => ({ [KEY]: session(s.uid, -7200) }) });
  entry(supa);
  await until(page, (x) => x.state === 'lost', 12000); srv.mode = 'ok';
  const s = await until(page, (x) => x.state === 'user' && /Registrar aporte/.test(x.pg) && /BTC/.test(x.pg), 40000);
  ok(s.state === 'user' && /Registrar aporte/.test(s.pg) && /BTC/.test(s.pg), `sem clicar em nada: a carteira aparece com o aporte (${s.t.toFixed(0)} s)`);
  await ctx.close();
}
{
  const srv = { mode: '503' }, { ctx, page } = await open({ srv, hash: '#/lab', storage: (s) => ({ [KEY]: session(s.uid, 3600) }) });
  let s = await until(page, (x) => x.state === 'lost', 12000);
  ok(s.state === 'lost' && /Sem conexão com a sua conta/.test(s.pg), 'banco em erro (503) com o acesso ainda válido: espera, sem fechar a conta');
  srv.mode = 'ok'; s = await until(page, (x) => x.state === 'user' && x.pro, 20000);
  ok(s.state === 'user' && s.pro, `banco normalizou: abre sozinho (${s.t.toFixed(0)} s)`);
  await ctx.close();
}
console.log('\n[3] Sessão recusada pelo servidor');
{
  const srv = { mode: 'revogada' }, { ctx, page } = await open({ srv, storage: (s) => ({ [KEY]: session(s.uid, -7200) }) });
  const s = await until(page, (x) => x.state === 'guest' && /Entrar/.test(x.chip), 15000);
  ok(s.state === 'guest' && /Entrar/.test(s.chip) && !s.saved && /sessão terminou/.test(s.toast), 'aí sim vai para "Entrar", com o motivo: ' + s.toast.replace(/\s+/g, ' ').slice(0, 70));
  await ctx.close();
}
console.log('\n[4] Login com uma falha passageira e Sair');
{
  const srv = { mode: 'ok', failLogins: 1 }, { ctx, page } = await open({ srv });
  ok(!srv.cdn.length, 'bibliotecas vêm do próprio site (nenhum pedido a CDN)');
  await enter(page, 'senha1234');
  let s = await until(page, (x) => x.state === 'user', 12000);
  ok(s.state === 'user' && !s.modal && srv.calls.filter((c) => /grant_type=password/.test(c)).length === 2, 'falha de rede: tenta de novo sozinho e entra');
  ok(!srv.cdn.length && await page.evaluate(() => !!window.supabase), 'login sem depender de CDN');
  await page.evaluate(() => ACT.logout()); s = await until(page, (x) => x.state === 'guest', 9000);
  ok(srv.calls.some((c) => /POST \/auth\/v1\/logout\?scope=local/.test(c)), 'Sair encerra só este aparelho (os outros continuam na conta)');
  ok(s.state === 'guest' && !s.saved && !/sessão terminou/.test(s.toast), 'Sair: sem sessão guardada e sem o aviso de sessão encerrada');
  await enter(page, 'senha1234'); await until(page, (x) => x.state === 'user', 12000);
  srv.mode = 'fora'; await page.evaluate(() => { ACT.logout(); }); s = await until(page, (x) => x.state === 'guest', 12000);
  ok(s.state === 'guest' && !s.saved, 'Sair sem internet: a sessão é apagada deste aparelho mesmo assim');
  await ctx.close();
}
console.log('\n[5] Login com o servidor fora, em erro e senha errada');
{
  const srv = { mode: 'fora' }, { ctx, page } = await open({ srv });
  await enter(page, 'senha1234');
  let s = await until(page, (x) => /não conseguiu falar/.test(x.msg), 20000);
  ok(/Sua internet funciona/.test(s.msg) && /Antivírus/.test(s.msg), 'sem resposta: diz que a internet funciona e o que pode estar bloqueando');
  srv.mode = 'ok'; s = await until(page, (x) => x.state === 'user' && !x.modal, 15000);
  ok(s.state === 'user' && !s.modal, 'servidor voltou: entra sozinho');
  await ctx.close();
}
{
  const srv = { mode: '503' }, { ctx, page } = await open({ srv });
  await enter(page, 'senha1234');
  let s = await until(page, (x) => /servidor de contas está com problema/.test(x.msg), 20000);
  ok(/está com problema agora/.test(s.msg), 'servidor em erro: diz que o problema é dele');
  srv.mode = 'ok'; s = await until(page, (x) => x.state === 'user', 20000);
  ok(s.state === 'user', 'servidor normalizou: entra sozinho');
  await ctx.close();
}
{
  const srv = { mode: 'ok', noLib: true }, { ctx, page } = await open({ srv });
  await enter(page, 'errada123');
  const s = await until(page, (x) => x.msg, 6000);
  ok(/E-mail ou senha incorretos/.test(s.msg) && srv.calls.filter((c) => /grant_type=password/.test(c)).length === 1, 'senha errada: responde na hora, sem repetir');
  ok(srv.cdn.some((u) => /supabase-js@2\.117\.2/.test(u)), 'biblioteca do site indisponível: usa o endereço de reserva');
  await ctx.close();
}
await browser.close();
console.log(fails.length ? `\n✗ ${fails.length} falha(s)` : '\n✓ Tudo certo');
process.exit(fails.length ? 1 : 0);
