// Запуск: node worker/robokassa.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const digest = crypto.subtle.digest.bind(crypto.subtle);
crypto.subtle.digest = async (alg, data) => {
  if (String(alg).toUpperCase() === 'MD5') return createHash('md5').update(Buffer.from(data)).digest().buffer;
  return digest(alg, data);
};

const { handleRobokassa, rkHash, rkPayLink, RK_PLANS } = await import(new URL('./robokassa.js', import.meta.url));

const md5 = s => createHash('md5').update(s, 'utf8').digest('hex');
const sha256 = s => createHash('sha256').update(s, 'utf8').digest('hex');

class KV {
  constructor() { this.m = new Map(); }
  async get(k) { return this.m.has(k) ? this.m.get(k) : null; }
  async put(k, v) { this.m.set(k, v); }
}

const env = { RK_LOGIN: 'looka', RK_PASS1: 'p1secret', RK_PASS2: 'p2secret', USERS: new KV() };
const credits = [];
const deps = {
  session: async req => (req.headers.get('authorization') === 'Bearer good' ? { uid: 'u1', email: 'a@b.ru' } : null),
  credit: async (_env, uid, order) => {
    if (deps.failNext) { deps.failNext = false; throw new Error('kv down'); }
    credits.push([uid, order.n, order.plan]); return 100 + order.n;
  },
};
const call = (path, init = {}) => handleRobokassa(path, new Request('https://w.example' + path, init), env, {}, deps);
const post = (path, body, tok = 'good') => call(path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tok }, body: JSON.stringify(body) });
const result = params => call('/pay/result', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(params).toString() });

// хеши совпадают с эталонными
assert.equal(await rkHash('md5', 'тест:1'), md5('тест:1'));
assert.equal(await rkHash('sha256', 'тест:1'), sha256('тест:1'));

// подпись ссылки: MerchantLogin:OutSum:InvId:Пароль#1
{
  const u = new URL(await rkPayLink(env, { invId: 42, plan: RK_PLANS.big, email: 'a@b.ru' }));
  assert.equal(u.origin + u.pathname, 'https://auth.robokassa.ru/Merchant/Index.aspx');
  assert.equal(u.searchParams.get('OutSum'), '690.00');
  assert.equal(u.searchParams.get('SignatureValue'), md5('looka:690.00:42:p1secret'));
  assert.equal(u.searchParams.get('IsTest'), null);
  assert.equal(u.searchParams.get('Receipt'), null);
  assert.ok(u.searchParams.get('Description').length <= 100);
}

// тестовый режим и чек
{
  const e2 = { ...env, RK_TEST: '1', RK_RECEIPT: '1' };
  const u = new URL(await rkPayLink(e2, { invId: 7, plan: RK_PLANS.mini }));
  assert.equal(u.searchParams.get('IsTest'), '1');
  const rc = u.searchParams.get('Receipt');
  assert.equal(JSON.parse(decodeURIComponent(rc)).items[0].sum, 149);
  assert.equal(u.searchParams.get('SignatureValue'), md5(`looka:149.00:7:${rc}:p1secret`));
}

// без входа — 401, без настроек — 503 need:setup
assert.equal((await post('/pay/create', { plan: 'big' }, 'bad')).status, 401);
{
  const r = await handleRobokassa('/pay/create', new Request('https://w/pay/create', { method: 'POST' }), { USERS: new KV() }, {}, deps);
  assert.equal(r.status, 503);
  assert.equal((await r.json()).need, 'setup');
}

// полный путь: создать → уведомление → проверка
const created = await (await post('/pay/create', { plan: 'start' })).json();
assert.match(created.id, /^\d+$/);
const link = new URL(created.url);
assert.equal(link.searchParams.get('OutSum'), '290.00');
assert.equal(link.searchParams.get('InvId'), created.id);

// подделанная сумма в запросе браузера ничего не меняет: сумма берётся из тарифа
const forged = await (await post('/pay/create', { plan: 'start', sum: 1 })).json();
assert.equal(new URL(forged.url).searchParams.get('OutSum'), '290.00');
// неизвестный тариф → «30 подборов»
const unknown = await (await post('/pay/create', { plan: '__proto__' })).json();
assert.equal(new URL(unknown.url).searchParams.get('OutSum'), '690.00');

assert.deepEqual(await (await post('/pay/check', { id: created.id })).json(), { paid: false, bal: null });

const out = '290.000000';
const good = { OutSum: out, InvId: created.id, SignatureValue: md5(`${out}:${created.id}:p2secret`).toUpperCase(), Fee: '11.6' };

// неверная подпись и неверная сумма отклоняются, подборы не зачисляются
assert.equal((await result({ ...good, SignatureValue: 'deadbeef' })).status, 400);
const badSum = '1.000000';
assert.equal((await result({ ...good, OutSum: badSum, SignatureValue: md5(`${badSum}:${created.id}:p2secret`) })).status, 400);
assert.equal(credits.length, 0);

// сбой зачисления: не отвечаем OK, заказ снова ждёт, следующее уведомление зачисляет
deps.failNext = true;
assert.equal((await result(good)).status, 500);
assert.equal(credits.length, 0);
assert.deepEqual(await (await post('/pay/check', { id: created.id })).json(), { paid: false, bal: null });

// верное уведомление → OK{InvId}, зачисление один раз даже при повторе
for (let i = 0; i < 2; i++) {
  const r = await result(good);
  assert.equal(r.status, 200);
  assert.equal(await r.text(), 'OK' + created.id);
}
assert.deepEqual(credits, [['u1', 10, 'start']]);

// уведомление о чужом/несуществующем заказе
const ghost = '999';
assert.equal((await result({ OutSum: out, InvId: ghost, SignatureValue: md5(`${out}:${ghost}:p2secret`) })).status, 404);

// проверка оплаты: свой заказ — оплачен, чужому — нет
assert.deepEqual(await (await post('/pay/check', { id: created.id })).json(), { paid: true, bal: 110 });
assert.equal((await post('/pay/check', { id: created.id }, 'bad')).status, 401);

// Result URL методом GET тоже принимается
const c2 = await (await post('/pay/create', { plan: 'mini' })).json();
const o2 = '149.000000';
const rg = await handleRobokassa('/pay/result', new Request(`https://w.example/pay/result?OutSum=${o2}&InvId=${c2.id}&SignatureValue=${md5(`${o2}:${c2.id}:p2secret`)}`), env, {}, deps);
assert.equal(await rg.text(), 'OK' + c2.id);
assert.deepEqual(credits.at(-1), ['u1', 5, 'mini']);

console.log('robokassa: все проверки пройдены');
