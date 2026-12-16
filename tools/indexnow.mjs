// IndexNow для Яндекса. Cloudflare Pages отдаёт сайт как статику, отдельного
// шага сборки нет, поэтому пинг запускается после выкладки, а не на сервере.
// Ключ лежит в корне: https://lookastyle.ru/aa974838211b3f5e50a10e0b84a86f46.txt
//   node tools/indexnow.mjs
// По умолчанию берёт все адреса из sitemap.xml. Можно передать свои:
//   node tools/indexnow.mjs https://lookastyle.ru/cvetotip/
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'lookastyle.ru';
const KEY = 'aa974838211b3f5e50a10e0b84a86f46';
const KEY_FILE = path.join(ROOT, KEY + '.txt');

const keyOnDisk = fs.readFileSync(KEY_FILE, 'utf8').trim();
if(keyOnDisk !== KEY){
  console.error('Файл ключа не совпадает с ключом в скрипте:', KEY_FILE);
  process.exit(1);
}

let urls = process.argv.slice(2).filter(u => u.startsWith('http'));
if(!urls.length){
  const sm = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  urls = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
}
if(!urls.length){ console.error('Нечего отправлять'); process.exit(1); }

const body = { host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls };
const r = await fetch('https://yandex.com/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body)
});
const text = await r.text();
console.log('IndexNow', r.status, text.slice(0, 500) || '(пусто)');
if(r.status !== 200 && r.status !== 202) process.exit(1);
