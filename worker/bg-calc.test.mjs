// Запуск: node worker/bg-calc.test.mjs
// Формула дохода блогера живёт в js/app-01.js (блок bg-earn). Тест берёт её оттуда,
// чтобы цифра на экране снова не разъехалась с формулой рядом.
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync(new URL('../js/app-01.js', import.meta.url), 'utf8');
const a = src.indexOf('/* === bg-earn ===');
const b = src.indexOf('/* === /bg-earn ===');
assert.ok(a >= 0 && b > a, 'блок bg-earn не найден в js/app-01.js');
const out = new Function(src.slice(a, b) + '\nreturn { bgEarn: bgEarn, PL: PL };')();
const bgEarn = out.bgEarn;

// дефолт страницы «Для блогеров»: 5 000 подписчиц, ползунок 20 → 2 %, пакет «30» за 690 ₽.
// 100 × 621 ₽ × 20 % = 12 420 ₽. Раньше лишний множитель 1/6 давал 2 070 ₽.
{
  const e = bgEarn(5000, 20, 2);
  assert.equal(e.buyers, 100);
  assert.equal(e.perPay, 621);
  assert.equal(e.price, 690);
  assert.equal(e.month, 12420);
  assert.notEqual(e.month, 2070);
  assert.equal(e.month, e.buyers * e.perPay * 0.2);
  // год: первая покупка со скидкой и ещё одна полная (пакет «30» — около 2 покупок в год)
  assert.equal(e.year, 100 * 0.2 * (621 + 690));
}

// на каждом пакете и на краях ползунков месяц равен формуле, без доли «до следующей покупки»
const subs = [300, 1000, 5000, 50000, 200000];
const crs = [1, 10, 20, 35, 60];
let n = 0;
for(let pi = 0; pi < out.PL.length; pi++){
  for(const sub of subs){
    for(const cr of crs){
      n++;
      const e = bgEarn(sub, cr, pi);
      const formula = e.buyers * e.perPay * 0.2;
      assert.ok(Math.abs(e.month - formula) < 1e-6, `месяц ${e.month} ≠ формула ${formula} при ${sub}/${cr}/${pi}`);
      assert.equal(e.perPay, e.price * 0.9);
      assert.ok(Math.abs(e.year - e.buyers * 0.2 * (e.perPay + e.price * (e.keep - 1))) < 1e-6);
      // старый множитель «покупок в год / 12» в месяц больше не входит
      assert.ok(Math.abs(e.month - formula * e.keep / 12) > 1, `старый множитель ещё в месяце при ${sub}/${cr}/${pi}`);
    }
  }
}

assert.equal(bgEarn(5000, 20, 99).price, out.PL[out.PL.length - 1][1]);
assert.equal(bgEarn(5000, 20, -3).price, out.PL[0][1]);
assert.equal(bgEarn(0, 0, 2).month, 0);

console.log('bg-calc: ok,', n, 'сочетаний');
