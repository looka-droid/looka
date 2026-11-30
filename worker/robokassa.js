/* Приём оплаты через Robokassa для воркера LOOKA.

   Подключение в основном файле воркера:
     import { handleRobokassa } from './robokassa.js';
     if (path.startsWith('/pay/')) return handleRobokassa(path, req, env, ch, { session, credit });
   где session(req, env) -> { uid, email } | null, а credit(env, uid, order) зачисляет order.n подборов
   по тарифу order.plan и возвращает новый баланс (при ошибке — бросает исключение).

   Секреты (Cloudflare → Settings → Variables and Secrets, тип Secret):
     RK_LOGIN  — идентификатор магазина
     RK_PASS1  — пароль №1 (подпись ссылки на оплату)
     RK_PASS2  — пароль №2 (проверка уведомления об оплате)
   Необязательные переменные:
     RK_TEST=1     — тестовый режим (нужны тестовые пароли из настроек магазина)
     RK_HASH=md5   — алгоритм подписи, как в технических настройках магазина: md5 | sha256
     RK_RECEIPT=1  — передавать состав чека (Receipt); включать, только если этого требует поддержка Robokassa

   В технических настройках магазина:
     Result URL  — https://<воркер>/pay/result, метод POST
     Success URL — https://looka-droid.github.io/looka/?paid=1, метод GET
     Fail URL    — https://looka-droid.github.io/looka/?payfail=1, метод GET */

export const RK_PLANS = {
  mini:  { n: 5,   sum: 149,  name: 'LOOKA: 5 подборов образов' },
  start: { n: 10,  sum: 290,  name: 'LOOKA: 10 подборов образов' },
  big:   { n: 30,  sum: 690,  name: 'LOOKA: 30 подборов образов' },
  max:   { n: 100, sum: 1790, name: 'LOOKA: 100 подборов образов' },
};

const PAY_URL = 'https://auth.robokassa.ru/Merchant/Index.aspx';
const ORDER_TTL = 60 * 60 * 24 * 400;

export const rkSum = n => Number(n).toFixed(2);

export async function rkHash(alg, s) {
  const name = String(alg || 'md5').toLowerCase() === 'sha256' ? 'SHA-256' : 'MD5';
  const buf = await crypto.subtle.digest(name, new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export function rkReceipt(plan) {
  return JSON.stringify({
    items: [{ name: plan.name, quantity: 1, sum: plan.sum, payment_method: 'full_payment', payment_object: 'service', tax: 'none' }],
  });
}

export async function rkPayLink(env, { invId, plan, email }) {
  const out = rkSum(plan.sum);
  const receipt = env.RK_RECEIPT === '1' ? encodeURIComponent(rkReceipt(plan)) : '';
  const base = [env.RK_LOGIN, out, invId].concat(receipt ? [receipt] : []).concat([env.RK_PASS1]).join(':');
  const sig = await rkHash(env.RK_HASH, base);
  const q = new URLSearchParams({ MerchantLogin: env.RK_LOGIN, OutSum: out, InvId: String(invId), Description: plan.name, SignatureValue: sig, Culture: 'ru' });
  if (receipt) q.set('Receipt', receipt);
  if (email) q.set('Email', email);
  if (env.RK_TEST === '1') q.set('IsTest', '1');
  return PAY_URL + '?' + q.toString();
}

export async function rkResultOk(env, { OutSum, InvId, SignatureValue }) {
  if (!OutSum || !InvId || !SignatureValue) return false;
  const expect = await rkHash(env.RK_HASH, `${OutSum}:${InvId}:${env.RK_PASS2}`);
  return expect === String(SignatureValue).toLowerCase();
}

const newInvId = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

async function readParams(req, url) {
  const p = Object.fromEntries(url.searchParams);
  if (req.method === 'POST') {
    const ct = req.headers.get('content-type') || '';
    if (ct.includes('application/x-www-form-urlencoded') || ct.includes('multipart/form-data')) {
      for (const [k, v] of (await req.formData()).entries()) p[k] = String(v);
    }
  }
  return p;
}

export async function handleRobokassa(path, req, env, ch, deps) {
  const url = new URL(req.url);
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json; charset=utf-8', ...ch } });
  const ready = env.RK_LOGIN && env.RK_PASS1 && env.RK_PASS2 && env.USERS;

  if (path === '/pay/result') {
    if (!ready) return new Response('not configured', { status: 503 });
    const p = await readParams(req, url);
    if (!(await rkResultOk(env, p))) return new Response('bad sign', { status: 400 });
    const key = 'rk:' + p.InvId;
    const order = JSON.parse((await env.USERS.get(key)) || 'null');
    if (!order) return new Response('unknown order', { status: 404 });
    if (Number(p.OutSum) !== Number(order.sum)) return new Response('bad sum', { status: 400 });
    if (order.status !== 'paid') {
      order.status = 'paid'; order.paidAt = Date.now(); order.fee = p.Fee || null;
      await env.USERS.put(key, JSON.stringify(order), { expirationTtl: ORDER_TTL });
      try {
        order.bal = await deps.credit(env, order.uid, order);
      } catch (e) {
        /* не зачислили — возвращаем заказ в ожидание и не отвечаем OK: Robokassa пришлёт уведомление снова */
        order.status = 'new';
        await env.USERS.put(key, JSON.stringify(order), { expirationTtl: ORDER_TTL });
        return new Response('credit failed', { status: 500 });
      }
      await env.USERS.put(key, JSON.stringify(order), { expirationTtl: ORDER_TTL });
    }
    return new Response('OK' + p.InvId, { headers: { 'content-type': 'text/plain' } });
  }

  if (path === '/pay/create' && req.method === 'POST') {
    if (!ready) return J({ error: 'приём оплаты ещё не подключён', need: 'setup' }, 503);
    const s = await deps.session(req, env);
    if (!s) return J({ error: 'войдите в аккаунт' }, 401);
    const body = await req.json().catch(() => ({}));
    const planKey = Object.prototype.hasOwnProperty.call(RK_PLANS, body.plan) ? body.plan : 'big';
    const plan = RK_PLANS[planKey];
    const invId = newInvId();
    await env.USERS.put('rk:' + invId, JSON.stringify({ uid: s.uid, plan: planKey, n: plan.n, sum: plan.sum, status: 'new', created: Date.now() }), { expirationTtl: ORDER_TTL });
    return J({ id: String(invId), url: await rkPayLink(env, { invId, plan, email: s.email }) });
  }

  if (path === '/pay/check' && req.method === 'POST') {
    if (!ready) return J({ error: 'оплата не подключена' }, 503);
    const s = await deps.session(req, env);
    if (!s) return J({ error: 'войдите в аккаунт' }, 401);
    const { id } = await req.json().catch(() => ({}));
    const order = JSON.parse((await env.USERS.get('rk:' + String(id || '').replace(/\D/g, ''))) || 'null');
    if (!order || order.uid !== s.uid) return J({ paid: false });
    return J({ paid: order.status === 'paid', bal: order.bal ?? null });
  }

  return J({ error: 'not found' }, 404);
}
