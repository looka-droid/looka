/* ================= СЕРТИФИКАТ ЗА КУРС И ПОРТФОЛИО =================
   Сертификат выдаётся за любой курс, когда пройдены все уроки и все проверки (crCertReady в app-01).
   Номер выдаёт воркер (/cert/issue) — по нему любой может проверить сертификат: lookastyle.ru/style/#cert/<номер>.
   Портфолио — фото своих работ в аккаунте (/pf/*). Закрыто, пока человек сам не откроет его по ссылке
   lookastyle.ru/style/#pf/<публичный номер>. Почта и внутренний номер аккаунта наружу не уходят.
   Код — ES2018: без ?. и ?? (старые телефоны). */
(function(){
  'use strict';
  const API = () => String((typeof LOOKA_API !== 'undefined' && LOOKA_API) || window.LOOKA_API || '').replace(/\/$/, '');
  const tok = () => { try{ return (JSON.parse(localStorage.getItem('looka_session') || 'null') || {}).token || ''; }catch(e){ return ''; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const toast = t => { if(window.myToast) myToast(t); };
  const goal = n => { if(window.lkGoal) try{ lkGoal(n); }catch(e){} };
  const plu = (n, a, b, c) => window.plural ? plural(n, a, b, c) : c;
  const SITE = 'https://lookastyle.ru';
  const CRS = () => window.CR_COURSES || [];
  const C_ = k => CRS().filter(c => c.k === k)[0] || null;
  const lessons = C => C.mods.reduce((s, m) => s + m.ls.length, 0);
  const quizzes = C => C.mods.filter(m => window.CR_QZ && window.CR_QZ[m.t]).length;
  const ready = k => !!(window.crCertReady && crCertReady(k));
  const fmtDate = t => new Date(t || Date.now()).toLocaleDateString('ru-RU', { day:'numeric', month:'long', year:'numeric' });
  const clean = s => String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim();
  const checkUrl = num => SITE + '/style/#cert/' + num;
  const pfUrl = pid => SITE + '/style/#pf/' + pid;

  /* выданные сертификаты помним и в телефоне: окно открывается сразу, без ожидания сервера */
  const LS = 'looka_certs';
  const myCerts = () => { try{ return JSON.parse(localStorage.getItem(LS) || '{}') || {}; }catch(e){ return {}; } };
  const keepCert = c => { const m = myCerts(); m[c.ck] = c; try{ localStorage.setItem(LS, JSON.stringify(m)); }catch(e){} };
  const accName = () => { try{ const a = JSON.parse(localStorage.getItem('looka_acc') || '{}'); return String(a.name || '').trim(); }catch(e){ return ''; } };

  async function call(p, body){
    const o = { headers:{} }; const t = tok();
    if(t) o.headers.Authorization = 'Bearer ' + t;
    if(body){ o.method = 'POST'; o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(body); }
    const r = await fetch(API() + p, o);
    let j = {}; try{ j = await r.json(); }catch(e){}
    if(!r.ok){ const e = new Error(j.error || ('сервер ответил ' + r.status)); e.status = r.status; throw e; }
    return j;
  }
  const errTxt = e => (e && e.status === 404 && /сервер ответил|not found/i.test(e.message)) ? 'Сервис сейчас обновляется — попробуйте чуть позже' : String((e && e.message) || e);

  /* ---------- общее окно поверх страницы ---------- */
  function ov(){
    let o = document.getElementById('certOv');
    if(!o){ o = document.createElement('div'); o.id = 'certOv'; o.className = 'prz';
      o.addEventListener('click', e => { if(e.target === o) close(); });
      document.body.appendChild(o); }
    o.classList.add('on'); document.body.style.overflow = 'hidden';
    return o;
  }
  function close(){
    const o = document.getElementById('certOv');
    if(o){ o.classList.remove('on'); o.innerHTML = ''; }
    document.body.style.overflow = '';
  }
  window.certClose = close;
  addEventListener('keydown', e => { if(e.key === 'Escape' && document.querySelector('#certOv.on')) close(); });

  /* ======================= СЕРТИФИКАТ ======================= */
  let S = null;   /* { ck, name, cert, busy, err } */

  const metaLine = C => {
    const m = C.mods.length, l = lessons(C), q = quizzes(C);
    return m + ' ' + plu(m, 'модуль', 'модуля', 'модулей') + ' · ' + l + ' ' + plu(l, 'урок', 'урока', 'уроков')
      + (q ? ' · все проверки сданы' : '');
  };
  const lvlLine = C => C.lvl === 'pro' ? 'профессиональная программа' : (C.life ? 'навыки на каждый день' : 'курс для себя');

  function paper(C, name, c){
    return `<div class="ct-paper" style="--a:${C.col[0]};--b:${C.col[1]}"><div class="ct-in">
      <div class="ct-top"><span class="ct-logo">LOO<em>KA</em></span><span class="ct-lvl">${esc(lvlLine(C))}</span></div>
      <div class="ct-h">Сертификат</div>
      <div class="ct-s">выдан</div>
      <div class="ct-nm${name ? '' : ' empty'}" id="ctPaperName">${esc(name || 'Ваше имя')}</div>
      <div class="ct-s">за прохождение курса</div>
      <div class="ct-t">«${esc(C.t)}»</div>
      <div class="ct-m">${esc(metaLine(C))}</div>
      <div class="ct-foot">
        <div><span>дата выдачи</span><b>${esc(fmtDate(c ? c.at : 0))}</b></div>
        <i class="ct-seal"><b>LOOKA</b>✦</i>
        <div><span>номер</span><b>${c ? esc(c.num) : '—'}</b></div>
      </div>
    </div></div>`;
  }

  /* «Поделиться» показываем только там, где телефон умеет отправлять файлы */
  const canShare = () => { try{ return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })); }catch(e){ return false; } };
  function draw(){
    if(!S) return;
    const C = C_(S.ck); if(!C) return close();
    const c = S.cert, signed = !!tok();
    const changed = !!(c && clean(S.name) !== c.name);
    const main = !c || changed
      ? `<button class="btn primary" ${S.busy ? 'disabled' : ''} onclick="certIssue()">${S.busy ? 'Оформляю…' : (!signed ? 'Войти и получить сертификат' : c ? 'Сохранить новое имя' : 'Получить сертификат')}</button>`
      : `<button class="btn primary" onclick="certDownload('png')"><svg class="ct-dl" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v8.5M4.2 7 8 10.8 11.8 7M3 13.5h10"/></svg>Скачать PNG</button>
         <button class="btn ghost" onclick="certDownload('pdf')"><svg class="ct-dl" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2v8.5M4.2 7 8 10.8 11.8 7M3 13.5h10"/></svg>Скачать PDF</button>
         ${canShare() ? `<button class="btn ghost" onclick="certDownload('share')">Поделиться</button>` : ''}
         <button class="btn ghost" onclick="certCopy('${esc(c.num)}')">Ссылка для проверки</button>`;
    ov().innerHTML = `<div class="prz-card ct-card" style="--a:#19C6F7;--b:#C79DF2">
      <button class="prz-x" onclick="certClose()" aria-label="Закрыть">✕</button>
      <div class="mo-k">${c ? 'ваш сертификат' : 'курс пройден целиком'}</div>
      <h3>${c ? 'Сертификат <span class="nw">№ ' + esc(c.num) + '</span>' : 'Поздравляем! Сертификат ваш'}</h3>
      ${paper(C, clean(S.name), c)}
      <label class="ct-lb"><span>Имя в сертификате</span>
        <input id="ctName" maxlength="60" autocomplete="name" value="${esc(S.name)}" placeholder="Например, Анна Смирнова" oninput="certName(this.value)"></label>
      ${S.err ? `<div class="ct-err">${esc(S.err)}</div>` : ''}
      ${c && !changed ? `<div class="ct-chk">Любой может проверить подлинность по номеру: <a href="#cert/${esc(c.num)}" onclick="certClose();pfGo('cert/${esc(c.num)}');return false">lookastyle.ru/style/#cert/${esc(c.num)}</a></div>` : ''}
      <div class="ct-acts">${main}</div>
      ${c && !changed ? `<button class="ct-pf" onclick="certClose();openPf()"><i>❖</i><span><b>Добавьте работы в портфолио</b>Сертификат и фото работ — одной ссылкой для клиенток и соцсетей</span><em>→</em></button>` : ''}
      <p class="ct-note">Сертификат подтверждает, что вы прошли все уроки${quizzes(C) ? ' и все проверки' : ''} онлайн-курса LOOKA. Это не документ об образовании государственного образца и не лицензия на оказание услуг.</p>
    </div>`;
    const n = document.getElementById('ctPaperName'); if(n) requestAnimationFrame(() => fitName(n));
  }

  window.crCert = ck => {
    const C = C_(ck); if(!C) return;
    if(!ready(ck)) return toast('Сертификат выдаётся, когда пройдены все уроки и все проверки курса');
    const qz = document.getElementById('qzOv'); if(qz && qz.classList.contains('on')){ qz.classList.remove('on'); qz.innerHTML = ''; }
    const have = myCerts()[ck] || null;
    S = { ck, name: (have && have.name) || accName(), cert: have, busy:false, err:'' };
    draw();
    goal('cert_open');
  };
  window.crCertHave = ck => !!myCerts()[ck];
  window.certName = v => {
    if(!S) return; S.name = v;
    const el = document.getElementById('ctPaperName');
    if(el){ const n = clean(v); el.textContent = n || 'Ваше имя'; el.classList.toggle('empty', !n); fitName(el); }
    /* имя поменяли у выданного сертификата — кнопки меняются на «Сохранить новое имя» */
    const c = S.cert;
    if(c && (clean(v) !== c.name) !== !!document.querySelector('#certOv .ct-acts [onclick="certIssue()"]')){
      const at = document.getElementById('ctName'), pos = at ? at.selectionStart : 0;
      draw(); const i = document.getElementById('ctName'); if(i){ i.focus(); try{ i.setSelectionRange(pos, pos); }catch(e){} }
    }
  };
  /* длинное имя уменьшаем, чтобы оно не ломало лист */
  function fitName(el){
    el.style.fontSize = ''; el.style.whiteSpace = '';
    const max = el.parentNode ? el.parentNode.clientWidth - 8 : 0;
    let fs = parseFloat(getComputedStyle(el).fontSize) || 30, g = 0;
    while(max && el.scrollWidth > max && fs > 17 && g++ < 30){ fs -= 1.5; el.style.fontSize = fs + 'px'; }
    /* совсем длинное имя — не мельчим, а переносим на вторую строку */
    if(max && el.scrollWidth > max) el.style.whiteSpace = 'normal';
  }

  window.certIssue = async () => {
    if(!S || S.busy) return;
    if(!tok()){ if(window.openAuth) openAuth('Войдите — сертификат получит номер, по которому его можно проверить'); return; }
    const name = clean(S.name).slice(0, 60);
    if(name.length < 2){ S.err = 'Впишите имя так, как оно должно стоять в сертификате'; draw(); const i = document.getElementById('ctName'); if(i) i.focus(); return; }
    const C = C_(S.ck);
    S.busy = true; S.err = ''; draw();
    try{
      const j = await call('/cert/issue', { ck: S.ck, t: C.t, lvl: C.lvl, mods: C.mods.length, ls: lessons(C), name });
      const first = !S.cert;
      S.cert = Object.assign({ ck: S.ck }, j.cert); S.name = S.cert.name;
      keepCert(S.cert);
      if(first){ goal('cert_issue'); toast('Сертификат готов — сохраните его картинкой'); } else toast('Имя в сертификате обновлено');
      PF.me = null;   /* список сертификатов в портфолио обновится */
      if(window.renderCourses) try{ renderCourses(); }catch(e){}
    }catch(e){ S.err = errTxt(e); }
    S.busy = false; draw();
    const n = document.getElementById('ctPaperName'); if(n) fitName(n);
  };

  /* prompt() во встроенных браузерах Telegram и Instagram бывает запрещён — копируем без него */
  const copyOld = txt => {
    try{ const t = document.createElement('textarea'); t.value = txt; t.setAttribute('readonly', '');
      t.style.cssText = 'position:fixed;top:0;left:0;opacity:0'; document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok; }catch(e){ return false; }
  };
  const copy = (txt, ok) => {
    const fail = () => { if(copyOld(txt)) toast(ok); else toast('Скопируйте ссылку: ' + txt); };
    if(navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(txt).then(() => toast(ok), fail);
    fail();
  };
  window.certCopy = num => copy(checkUrl(num), 'Ссылка для проверки скопирована');

  /* ---------- сертификат файлом: 1600×1131 (пропорции А4), в фирменном стиле сайта ----------
     Тёмный фон, голографический градиент LOOKA, шрифт Unbounded — как шапка и заголовки сайта.
     Одна и та же картинка уходит в PNG, в PDF (лист А4 для печати) и в «Поделиться». */
  const HOLO = ['#FF2E9A', '#7B2CFF', '#00E5FF', '#D4FF3F'];
  async function certCanvas(){
    const C = C_(S.ck), c = S.cert;
    const sample = 'СЕРТИФИКАТ LOOKA ' + c.name + ' ' + C.t + ' 0123456789№«»';
    try{ if(document.fonts && document.fonts.load) await Promise.all(['800 40px Unbounded', '700 40px Unbounded', '600 40px Unbounded', '400 20px Manrope', '600 20px Manrope', '700 20px "JetBrains Mono"']
      .map(f => document.fonts.load(f, sample).catch(() => 0))); }catch(e){}
    const W = 1600, H = 1131, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const x = cv.getContext('2d');
    const UNB = "Unbounded, 'Golos Text', Arial, sans-serif", MAN = "Manrope, 'Golos Text', Arial, sans-serif", MONO = "'JetBrains Mono', Consolas, monospace";
    const sp = v => { if('letterSpacing' in x) x.letterSpacing = v; };
    const holo = (x0, x1) => { const g = x.createLinearGradient(x0, 0, x1, 0); HOLO.forEach((col, i) => g.addColorStop(i / (HOLO.length - 1), col)); return g; };
    const glow = (cx, cy, r, rgb, a) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); };
    /* фон: ночное небо сайта и три мягких свечения */
    const bg = x.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#120F24'); bg.addColorStop(.55, '#0B0C14'); bg.addColorStop(1, '#0A1220');
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    glow(160, 120, 760, '123,44,255', .38);
    glow(W - 120, 180, 520, '255,46,154', .20);
    glow(W - 200, H - 80, 700, '0,229,255', .16);
    /* рамка: голографическая и тонкая внутренняя */
    const rr = (px, py, w, h, r) => { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); };
    rr(40, 40, W - 80, H - 80, 34); x.lineWidth = 4; x.strokeStyle = holo(40, W - 40); x.stroke();
    rr(60, 60, W - 120, H - 120, 22); x.lineWidth = 1; x.strokeStyle = 'rgba(255,255,255,.12)'; x.stroke();
    /* звёздочки, как в шапках разделов */
    x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    x.font = '400 34px ' + MAN; x.fillStyle = 'rgba(0,229,255,.75)'; x.fillText('✦', W - 150, 250);
    x.font = '400 22px ' + MAN; x.fillStyle = 'rgba(242,166,198,.7)'; x.fillText('✦', W - 210, 300);
    x.font = '400 26px ' + MAN; x.fillStyle = 'rgba(199,157,242,.6)'; x.fillText('✧', 205, 470);
    /* шапка: логотип как на сайте и уровень программы */
    x.textAlign = 'left'; x.font = '800 36px ' + UNB; sp('0px');
    x.fillStyle = '#FFFFFF'; x.fillText('LOO', 112, 150);
    const lw = x.measureText('LOO').width; x.fillStyle = '#3D5BFF'; x.fillText('KA', 112 + lw, 150);
    x.textAlign = 'right'; x.font = '700 16px ' + MONO; sp('4px'); x.fillStyle = '#C79DF2'; x.fillText(lvlLine(C).toUpperCase(), W - 112, 145);
    /* заголовок */
    x.textAlign = 'center';
    x.font = '600 64px ' + UNB; sp('16px'); x.fillStyle = '#FFFFFF'; x.fillText('СЕРТИФИКАТ', W / 2 + 8, 292);
    sp('0px');
    x.font = '400 26px ' + MAN; x.fillStyle = '#AEB4C8'; x.fillText('выдан', W / 2, 380);
    /* имя — голографическим градиентом, как акцент в заголовках сайта */
    const nm = c.name || '';
    let fs = 80; x.font = '800 ' + fs + 'px ' + UNB;
    while(x.measureText(nm).width > 1220 && fs > 38){ fs -= 3; x.font = '800 ' + fs + 'px ' + UNB; }
    const nw = x.measureText(nm).width;
    x.shadowColor = 'rgba(123,44,255,.55)'; x.shadowBlur = 40;
    x.fillStyle = holo(W / 2 - nw / 2, W / 2 + nw / 2); x.fillText(nm, W / 2, 486);
    x.shadowBlur = 0; x.shadowColor = 'transparent';
    x.fillStyle = holo(W / 2 - 260, W / 2 + 260); x.fillRect(W / 2 - 260, 526, 520, 3);
    x.font = '400 26px ' + MAN; x.fillStyle = '#AEB4C8'; x.fillText('за прохождение курса', W / 2, 600);
    fs = 50; x.font = '600 ' + fs + 'px ' + UNB;
    const tt = '«' + C.t + '»';
    while(x.measureText(tt).width > 1280 && fs > 26){ fs -= 2; x.font = '600 ' + fs + 'px ' + UNB; }
    x.fillStyle = '#FFFFFF'; x.fillText(tt, W / 2, 682);
    x.font = '500 23px ' + MAN; x.fillStyle = '#8E96AC'; x.fillText(metaLine(C), W / 2, 742);
    /* подвал: дата — печать — номер */
    const fy = 900;
    x.textAlign = 'left'; x.font = '700 15px ' + MONO; sp('3px'); x.fillStyle = '#8E96AC'; x.fillText('ДАТА ВЫДАЧИ', 150, fy - 30);
    sp('0px'); x.font = '700 28px ' + MAN; x.fillStyle = '#FFFFFF'; x.fillText(fmtDate(c.at), 150, fy + 12);
    x.textAlign = 'right'; x.font = '700 15px ' + MONO; sp('3px'); x.fillStyle = '#8E96AC'; x.fillText('НОМЕР', W - 150, fy - 30);
    sp('1px'); x.font = '700 28px ' + MONO; x.fillStyle = '#FFFFFF'; x.fillText(c.num, W - 150, fy + 12);
    sp('0px');
    const sx = W / 2, sy = fy - 10;
    glow(sx, sy, 130, '123,44,255', .35);
    x.beginPath(); x.arc(sx, sy, 76, 0, Math.PI * 2); x.fillStyle = '#0E0F1C'; x.fill();
    x.lineWidth = 5; x.strokeStyle = holo(sx - 76, sx + 76); x.stroke();
    x.beginPath(); x.arc(sx, sy, 63, 0, Math.PI * 2); x.lineWidth = 1.5; x.strokeStyle = 'rgba(255,255,255,.18)'; x.stroke();
    x.textAlign = 'center'; x.font = '800 21px ' + UNB; x.fillStyle = '#FFFFFF'; x.fillText('LOOKA', sx, sy + 4);
    x.font = '400 26px ' + MAN; x.fillStyle = holo(sx - 14, sx + 14); x.fillText('✦', sx, sy + 38);
    /* проверка и честная оговорка */
    x.font = '500 20px ' + MAN; x.fillStyle = '#AEB4C8'; x.fillText('Проверить подлинность: lookastyle.ru/style/#cert/' + c.num, W / 2, 1012);
    x.font = '400 16px ' + MAN; x.fillStyle = '#6F7690';
    x.fillText('Сертификат сервиса LOOKA о прохождении онлайн-курса. Не является документом об образовании государственного образца.', W / 2, 1046);
    return cv;
  }
  const fname = ext => 'LOOKA-sertifikat-' + S.cert.num + '.' + ext;
  const toBlob = (cv, type, q) => new Promise(res => { try{ cv.toBlob(b => res(b), type, q); }catch(e){ res(null); } });
  function saveBlob(blob, name){
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = u; a.download = name; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
  /* PDF собираем сами: одна страница А4 альбомом, внутри — та же картинка в высоком качестве */
  function pdfOf(jpg, w, h){
    const enc = s => new TextEncoder().encode(s);
    const PW = 842, PH = 595;
    const parts = [], offs = [];
    let len = 0;
    const push = b => { parts.push(b); len += b.length; };
    push(enc('%PDF-1.4\n')); push(new Uint8Array([37, 226, 227, 207, 211, 10]));
    const obj = (n, head, stream) => {
      offs[n] = len;
      push(enc(n + ' 0 obj\n' + head + (stream ? '\nstream\n' : '\nendobj\n')));
      if(stream){ push(stream); push(enc('\nendstream\nendobj\n')); }
    };
    const draw = enc('q ' + PW + ' 0 0 ' + PH + ' 0 0 cm /Im0 Do Q');
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>');
    obj(4, '<< /Type /XObject /Subtype /Image /Width ' + w + ' /Height ' + h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + jpg.length + ' >>', jpg);
    obj(5, '<< /Length ' + draw.length + ' >>', draw);
    obj(6, '<< /Title (LOOKA certificate) /Producer (lookastyle.ru) >>');
    const xref = len;
    let t = 'xref\n0 7\n0000000000 65535 f \n';
    for(let i = 1; i <= 6; i++) t += String(offs[i]).padStart(10, '0') + ' 00000 n \n';
    t += 'trailer\n<< /Size 7 /Root 1 0 R /Info 6 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
    push(enc(t));
    return new Blob(parts, { type: 'application/pdf' });
  }
  let dlBusy = false;
  window.certDownload = async kind => {
    if(!S || !S.cert || dlBusy) return;
    dlBusy = true; toast(kind === 'pdf' ? 'Готовлю PDF…' : 'Готовлю картинку…');
    try{
      const cv = await certCanvas();
      if(kind === 'pdf'){
        const jb = await toBlob(cv, 'image/jpeg', .95);
        if(!jb) throw new Error('jpeg');
        const jpg = new Uint8Array(await jb.arrayBuffer());
        saveBlob(pdfOf(jpg, cv.width, cv.height), fname('pdf'));
        goal('cert_pdf');
      } else if(kind === 'share'){
        const pb = await toBlob(cv, 'image/png');
        const f = pb && new File([pb], fname('png'), { type: 'image/png' });
        if(f && navigator.canShare && navigator.canShare({ files: [f] })){
          try{ await navigator.share({ files: [f], title: 'Мой сертификат LOOKA' }); }catch(e){ if(!e || e.name !== 'AbortError') saveBlob(pb, fname('png')); }
        } else if(pb) saveBlob(pb, fname('png'));
        goal('cert_share');
      } else {
        const pb = await toBlob(cv, 'image/png');
        if(!pb) throw new Error('png');
        saveBlob(pb, fname('png'));
        goal('cert_png');
      }
    }catch(e){ toast('Не получилось сохранить — сделайте скриншот сертификата'); }
    dlBusy = false;
  };
  window.certPng = () => certDownload('png');

  /* ======================= ПОРТФОЛИО ======================= */
  const PF = { me:null, loading:false, err:'', pub:{}, chk:{}, add:null, edit:'', imgs:{}, busy:false };
  window.__PF = PF;
  const route = () => { const m = location.hash.match(/^#(pf|cert)\/([A-Za-z0-9-]{4,40})/); return m ? { k: m[1], id: m[2] } : { k: 'own' }; };
  const box = () => document.getElementById('pfBox');
  const courseName = ck => { const C = C_(ck); return C ? C.t : ''; };

  /* переход внутри раздела: #pf/<номер>, #cert/<номер> или своё портфолио */
  window.pfGo = h => {
    const active = !!document.querySelector('#pfPage.active-page');
    if(!active && window.openPage) openPage('pfPage');
    try{
      const st = { looka:1, page:'pfPage' }, url = '#' + (h || 'pfPage');
      if(active && location.hash !== url) history.pushState(st, '', url); else history.replaceState(st, '', url);
    }catch(e){}
    render();
    window.scrollTo(0, 0);
  };
  window.openPf = () => pfGo('');

  const hero = (k, title, lead) => `<div class="mk-hero pf-hero"><i class="pg-spark a">✦</i><i class="pg-spark b">✧</i>
    <div class="eyebrow">${k}</div><h2 class="big">${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ''}</div>`;

  function render(){
    const b = box(); if(!b) return;
    const r = route();
    if(r.k === 'cert') return renderCheck(b, r.id.toUpperCase());
    if(r.k === 'pf') return renderPub(b, r.id.toLowerCase());
    return renderOwn(b);
  }
  window.pfRender = render;

  /* ---------- своё портфолио ---------- */
  async function loadMe(){
    if(PF.loading) return; PF.loading = true; PF.err = '';
    try{ PF.me = await call('/pf/me'); }catch(e){ PF.err = errTxt(e); }
    PF.loading = false; render();
  }
  function renderOwn(b){
    const top = hero('ваше портфолио', 'Покажите, <span class="holo">чему научились</span>',
      'Фото ваших работ и сертификаты курсов — на одной странице. Пока вы её не откроете, её видите только вы. Откроете — получите ссылку для клиенток, соцсетей и мастеров.');
    if(!tok()){
      b.innerHTML = top + `<div class="pt-card pf-empty"><i>❖</i><b>Портфолио хранится в аккаунте</b>
        <p>Войдите — и сможете добавлять фото своих работ, получать сертификаты с номером для проверки и делиться всем одной ссылкой.</p>
        <div class="ct-acts center"><button class="btn primary" onclick="openAuth('Войдите, чтобы собрать портфолио')">Войти</button><button class="btn ghost" onclick="openCourses()">Смотреть курсы</button></div></div>`;
      return;
    }
    if(!PF.me){
      b.innerHTML = top + (PF.err
        ? `<div class="pt-card pf-empty"><b>Не получилось загрузить портфолио</b><p>${esc(PF.err)}</p><div class="ct-acts center"><button class="btn primary" onclick="pfReload()">Попробовать ещё раз</button></div></div>`
        : `<div class="pf-load"><i></i>Загружаю портфолио…</div>`);
      if(!PF.err) loadMe();
      return;
    }
    const me = PF.me, items = me.items || [], n = items.length, max = me.max || 24, pub = !!me.pub;
    const certs = me.certs || [];
    certs.forEach(c => { const m = myCerts(); if(!m[c.ck]) keepCert(Object.assign({}, c, { name: accName() })); });
    const issued = {}; certs.forEach(c => { issued[c.ck] = 1; });
    const waiting = CRS().filter(C => ready(C.k) && !issued[C.k]);
    const opts = CRS().map(C => `<option value="${esc(C.k)}">${esc(C.t)}</option>`).join('');
    b.innerHTML = top + `
      <div class="pf-bar pt-card${pub ? ' on' : ''}">
        <div class="pf-st"><i></i><span><b>${pub ? 'Открыто по ссылке' : 'Видно только вам'}</b>${pub ? 'Отправьте ссылку клиентке или поставьте в профиль соцсети' : 'Откройте, когда будет что показать'}</span></div>
        <div class="pf-bar-b">${pub
          ? `<button class="btn primary" onclick="pfCopy()">Скопировать ссылку</button><button class="btn ghost" onclick="pfGo('pf/${esc(me.pid)}')" title="Как портфолио видят другие">Просмотр</button><button class="btn ghost" onclick="pfPub(false)">Закрыть</button>`
          : `<button class="btn primary" ${n || certs.length ? '' : 'disabled title="Сначала добавьте работу"'} onclick="pfPub(true)">Открыть по ссылке</button>`}</div>
      </div>
      <section class="pt-card pf-sec"><div class="pt-n">❖</div><h3>Мои работы <span class="pf-cnt">${n} из ${max}</span></h3>
      ${PF.add ? `<div class="pf-cmp"><img src="${PF.add.url}" alt="">
        <div class="pf-cmp-b">
          <label class="ct-lb"><span>Подпись</span><input id="pfT" maxlength="80" value="${esc(PF.add.t || '')}" placeholder="Например: вечерний макияж со стрелками" oninput="__PF.add.t=this.value"></label>
          <label class="ct-lb"><span>Курс</span><select id="pfCk" onchange="__PF.add.ck=this.value"><option value="">Без курса</option>${opts}</select></label>
          <div class="ct-acts"><button class="btn primary" ${PF.busy ? 'disabled' : ''} onclick="pfSave()">${PF.busy ? 'Сохраняю…' : 'Добавить в портфолио'}</button><button class="btn ghost" onclick="pfCancel()">Отмена</button></div>
          <p class="pf-mut">Публикуйте только свои работы. Если на фото другой человек — спросите, согласна ли она.</p>
        </div></div>` : ''}
      <div class="pf-grid">
        ${n < max && !PF.add ? `<button class="pf-add" onclick="pfPick()"><i>+</i><b>Добавить работу</b><span>макияж, брови, укладка, маникюр, ресницы — лучше при дневном свете</span></button>` : ''}
        ${items.map(it => ownFig(it)).join('')}
      </div>
      ${n ? '' : `<p class="pt-tip pf-tip">Совет: снимайте работу при дневном свете у окна, без фильтров. Хорошо работает пара «до / после» в одном кадре.</p>`}
      </section>
      <section class="pt-card pf-sec"><div class="pt-n">✦</div><h3>Сертификаты <span class="pf-cnt">${certs.length}</span></h3>
      <div class="pf-certs">
        ${certs.map(c => certCard(c, true)).join('')}
        ${waiting.map(C => `<button class="pf-cert wait" style="--a:${C.col[0]};--b:${C.col[1]}" onclick="crCert('${C.k}')"><i>✦</i><span><b>${esc(C.t)}</b>курс пройден — сертификат ждёт вас</span><em>Получить</em></button>`).join('')}
        ${certs.length || waiting.length ? '' : `<div class="pf-empty in"><b>Пока нет сертификатов</b><p>Пройдите любой курс до конца — все уроки и проверки — и сертификат с номером появится здесь.</p><div class="ct-acts center"><button class="btn primary" onclick="openCourses()">Выбрать курс</button></div></div>`}
      </div></section>` + catPanel();
    if(PF.add){ const s = document.getElementById('pfCk'); if(s) s.value = PF.add.ck || ''; }
    loadImgs(b);
    catBind();
  }
  const ownFig = it => {
    const ed = PF.edit === it.id, cn = courseName(it.ck);
    return `<figure class="pf-it${it.off ? ' off' : ''}">
      <button class="pf-im" onclick="pfView('${esc(it.id)}')" aria-label="Открыть"><img data-pf="${esc(it.id)}" alt="${esc(it.t || 'Работа')}"></button>
      <figcaption>${ed
        ? `<input id="pfE" maxlength="80" value="${esc(it.t || '')}" placeholder="Подпись"><div class="pf-acts"><button onclick="pfEditSave('${esc(it.id)}')">Сохранить</button><button onclick="pfEdit('')">Отмена</button></div>`
        : `<b>${esc(it.t || 'Без подписи')}</b>${cn ? `<span>${esc(cn)}</span>` : ''}${it.off ? '<span class="pf-off">скрыто модератором</span>' : ''}
           <div class="pf-acts"><button onclick="pfEdit('${esc(it.id)}')">Подпись</button><button class="del" onclick="pfDel('${esc(it.id)}')">Удалить</button></div>`}
      </figcaption></figure>`;
  };
  const certCard = (c, own) => {
    const C = C_(c.ck), col = C ? C.col : ['#19C6F7', '#C79DF2'];
    return `<button class="pf-cert" style="--a:${col[0]};--b:${col[1]}" onclick="${own && C ? `crCertOpen('${esc(c.ck)}')` : `pfGo('cert/${esc(c.num)}')`}">
      <i>✓</i><span><b>${esc(c.t)}</b><span class="nw">№ ${esc(c.num)}</span> · <span class="nw">${esc(fmtDate(c.at))}</span></span><em>${own ? 'Открыть' : 'Проверить'}</em></button>`;
  };
  /* открыть уже выданный сертификат, даже если прогресс курса на этом телефоне не сохранился */
  window.crCertOpen = ck => {
    const C = C_(ck); if(!C) return;
    const have = myCerts()[ck] || ((PF.me && PF.me.certs) || []).filter(c => c.ck === ck)[0];
    if(!have) return crCert(ck);
    S = { ck, name: have.name || accName(), cert: Object.assign({ ck }, have), busy:false, err:'' };
    if(!have.name) S.cert.name = S.name;
    draw();
  };

  /* картинки своего портфолио отдаются только с входом — грузим их запросом с ключом */
  function loadImgs(b){
    b.querySelectorAll('img[data-pf]').forEach(im => {
      const id = im.getAttribute('data-pf');
      if(PF.imgs[id]){ im.src = PF.imgs[id]; return; }
      fetch(API() + '/pf/img/' + id, { headers: { Authorization: 'Bearer ' + tok() } })
        .then(r => r.ok ? r.blob() : null)
        .then(bl => { if(!bl) return; PF.imgs[id] = URL.createObjectURL(bl); document.querySelectorAll('img[data-pf="' + id + '"]').forEach(x => { x.src = PF.imgs[id]; }); })
        .catch(() => {});
    });
  }

  window.pfReload = () => { PF.me = null; PF.cat = null; PF.err = ''; render(); };
  window.pfPick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*';
    i.onchange = async () => {
      const f = i.files && i.files[0]; if(!f) return;
      if(!/^image\//.test(f.type || 'image/')) return toast('Нужна фотография');
      try{
        const d = await window.shrinkImage(f, 1280, .84);
        let url = d.url || ('data:image/jpeg;base64,' + d.data);
        if(url.length > 540000){ const d2 = await window.shrinkImage(f, 1080, .74); url = d2.url || ('data:image/jpeg;base64,' + d2.data); }
        PF.add = { url, t:'', ck: lastCk() };
        render();
        const t = document.getElementById('pfT'); if(t) t.focus();
      }catch(e){ toast('Не получилось открыть фото — попробуйте другое'); }
    };
    i.click();
  };
  /* по умолчанию предлагаем курс, который человек проходил последним */
  function lastCk(){
    try{ const p = JSON.parse(localStorage.getItem('looka_course') || '{}') || {}; if(p.open && C_(p.open)) return p.open;
      const m = myCerts(); const ks = Object.keys(m); return ks.length ? ks[ks.length - 1] : ''; }catch(e){ return ''; }
  }
  window.pfCancel = () => { PF.add = null; render(); };
  window.pfSave = async () => {
    if(!PF.add || PF.busy) return;
    PF.busy = true; render();
    try{
      const j = await call('/pf/add', { img: PF.add.url, t: clean(PF.add.t).slice(0, 80), ck: PF.add.ck || '' });
      PF.imgs[j.item.id] = PF.add.url;
      PF.me.items.unshift(j.item); PF.add = null; PF.cat = null;
      goal('pf_add'); toast('Работа добавлена');
    }catch(e){ toast(errTxt(e)); }
    PF.busy = false; render();
  };
  window.pfEdit = id => { PF.edit = id; render(); const i = document.getElementById('pfE'); if(i) i.focus(); };
  window.pfEditSave = async id => {
    const i = document.getElementById('pfE'); const t = clean(i ? i.value : '').slice(0, 80);
    try{ const j = await call('/pf/edit', { id, t }); PF.me.items = PF.me.items.map(x => x.id === id ? Object.assign(x, j.item) : x); PF.edit = ''; render(); toast('Подпись сохранена'); }
    catch(e){ toast(errTxt(e)); }
  };
  window.pfDel = async id => {
    if(!confirm('Удалить эту работу из портфолио?')) return;
    try{ await call('/pf/del', { id }); PF.me.items = PF.me.items.filter(x => x.id !== id); PF.cat = null; render(); toast('Работа удалена'); }
    catch(e){ toast(errTxt(e)); }
  };
  window.pfPub = async on => {
    try{ const j = await call('/pf/pub', { on: !!on }); PF.me.pub = j.pub; PF.me.pid = j.pid || PF.me.pid; PF.pub = {}; PF.cat = null; MS.res = {}; render();
      if(on){ goal('pf_pub'); copy(pfUrl(PF.me.pid), 'Портфолио открыто — ссылка скопирована'); } else toast('Портфолио снова видно только вам'); }
    catch(e){ toast(errTxt(e)); }
  };
  window.pfCopy = () => { if(PF.me && PF.me.pid) copy(pfUrl(PF.me.pid), 'Ссылка на портфолио скопирована'); };

  /* ---------- чужое (или своё глазами гостя) портфолио ---------- */
  async function loadPub(pid){
    PF.pub[pid] = { loading: true };
    try{ PF.pub[pid] = await call('/pf/pub/' + pid); }
    catch(e){ PF.pub[pid] = { err: e.status === 404 && !/сервер ответил/.test(e.message) ? 'closed' : errTxt(e) }; }
    if(route().k === 'pf') render();
  }
  function renderPub(b, pid){
    const d = PF.pub[pid];
    if(!d){ b.innerHTML = hero('портфолио', 'Загружаю…', '') + `<div class="pf-load"><i></i>Открываю портфолио…</div>`; loadPub(pid); return; }
    if(d.loading){ b.innerHTML = hero('портфолио', 'Загружаю…', '') + `<div class="pf-load"><i></i>Открываю портфолио…</div>`; return; }
    if(d.err){
      b.innerHTML = hero('портфолио', d.err === 'closed' ? 'Портфолио закрыто' : 'Не получилось открыть', '')
        + `<div class="pt-card pf-empty"><b>${d.err === 'closed' ? 'Автор закрыл портфолио или ссылка неверная' : esc(d.err)}</b>
           <p>Попросите прислать ссылку ещё раз. А пока — загляните в курсы LOOKA: там учат делать макияж, брови, укладку, маникюр и ресницы себе и другим.</p>
           <div class="ct-acts center"><button class="btn primary" onclick="openCourses()">Смотреть курсы</button></div></div>`;
      return;
    }
    const items = d.items || [], certs = d.certs || [];
    const lead = items.length + ' ' + plu(items.length, 'работа', 'работы', 'работ') + (certs.length ? ' · ' + certs.length + ' ' + plu(certs.length, 'сертификат', 'сертификата', 'сертификатов') + ' LOOKA' : '');
    const WHO = { brow: 'бровист', mk: 'визажист', hair: 'стилист по волосам', nail: 'мастер маникюра', lash: 'лэшмейкер' };
    const who = d.cat ? (d.cat.sv || []).map(k => WHO[k]).filter(Boolean).join(', ') : '';
    const lead2 = d.cat ? (who ? who[0].toUpperCase() + who.slice(1) + ' · ' : '') + d.cat.city + ' · ' + lead : lead;
    b.innerHTML = hero(d.cat ? 'мастер · LOOKA' : 'портфолио · LOOKA', esc(d.name || 'Портфолио'), esc(lead2))
      + (d.me ? `<div class="pf-bar pt-card on me"><div class="pf-st"><i></i><span><b>${d.pub ? 'Так ваше портфолио видят другие' : 'Портфолио закрыто — его видите только вы'}</b>${d.pub ? 'Жалоб и чужих глаз не бойтесь: почта и аккаунт здесь не показываются' : 'Откройте его, чтобы ссылка заработала'}</span></div>
          <div class="pf-bar-b"><button class="btn primary" onclick="openPf()">← К редактированию</button></div></div>` : '')
      + catPub(d, pid)
      + (certs.length ? `<section class="pt-card pf-sec"><div class="pt-n">✦</div><h3>Сертификаты LOOKA <span class="pf-cnt">${certs.length}</span></h3><div class="pf-certs">${certs.map(c => certCard(c, false)).join('')}</div></section>` : '')
      + `<section class="pt-card pf-sec"><div class="pt-n">❖</div><h3>Работы <span class="pf-cnt">${items.length}</span></h3>`
      + (items.length ? `<div class="pf-grid pub">${items.map(it => `<figure class="pf-it">
          <button class="pf-im" onclick="pfView('${esc(it.id)}','${esc(pid)}')" aria-label="Открыть"><img loading="lazy" src="${API()}/pf/img/${esc(it.id)}" alt="${esc(it.t || 'Работа')}"></button>
          ${it.t || it.ck ? `<figcaption><b>${esc(it.t || '')}</b>${courseName(it.ck) ? `<span>курс «${esc(courseName(it.ck))}»</span>` : ''}</figcaption>` : ''}</figure>`).join('')}</div>`
        : `<div class="pf-empty in"><b>Работ пока нет</b><p>Здесь появятся фото работ, когда автор их добавит.</p></div>`) + `</section>`
      + `<button class="gl-cta pf-cta" onclick="openCourses()"><i>▤</i><span><b>Хотите так же?</b>Курсы LOOKA: макияж, брови, укладка, маникюр и ресницы — для себя бесплатно, для работы с клиентками — профессиональные программы.</span><em>Смотреть курсы →</em></button>`;
  }

  /* ---------- просмотр работы крупно ---------- */
  window.pfView = (id, pid) => {
    let it = null, src = '';
    if(pid){ const d = PF.pub[pid]; it = d && (d.items || []).filter(x => x.id === id)[0]; src = API() + '/pf/img/' + id; }
    else { it = PF.me && PF.me.items.filter(x => x.id === id)[0]; src = PF.imgs[id] || ''; }
    if(!it) return;
    const cn = courseName(it.ck);
    ov().innerHTML = `<div class="prz-card pf-lb"><button class="prz-x" onclick="certClose()" aria-label="Закрыть">✕</button>
      <img src="${src}" alt="${esc(it.t || 'Работа')}">
      <div class="pf-lb-b"><div>${it.t ? `<b>${esc(it.t)}</b>` : ''}${cn ? `<span>курс «${esc(cn)}» · LOOKA</span>` : ''}</div>
        ${pid && !(PF.pub[pid] && PF.pub[pid].me) ? `<button class="pf-rep" onclick="pfReport('${esc(pid)}','${esc(id)}')">Пожаловаться</button>` : ''}</div>
      <div id="pfRep"></div></div>`;
  };
  const WHY = ['Чужое фото', 'Неприличное', 'Реклама или спам', 'Другое'];
  window.pfReport = (pid, id, i) => {
    const el = document.getElementById('pfRep'); if(!el) return;
    if(i === undefined){
      el.innerHTML = `<div class="pf-rp"><b>Что не так с этой работой?</b><div class="pf-rp-w">${WHY.map((w, n) => `<button onclick="pfReport('${esc(pid)}','${esc(id)}',${n})">${w}</button>`).join('')}</div></div>`;
      return;
    }
    el.innerHTML = `<div class="pf-rp"><b>${WHY[i]}</b><input id="pfRpT" maxlength="250" placeholder="Пара слов, если хотите (необязательно)">
      <div class="ct-acts"><button class="btn primary" onclick="pfReportSend('${esc(pid)}','${esc(id)}',${i})">Отправить жалобу</button><button class="btn ghost" onclick="pfReport('${esc(pid)}','${esc(id)}')">Назад</button></div></div>`;
  };
  window.pfReportSend = async (pid, id, i) => {
    const t = document.getElementById('pfRpT');
    const why = WHY[i] + (t && clean(t.value) ? ': ' + clean(t.value) : '');
    try{ await call('/pf/report', { pid, id, why: why.slice(0, 300) }); close(); toast('Спасибо — посмотрим в течение дня'); }
    catch(e){ toast(errTxt(e)); }
  };

  /* ---------- проверка сертификата по номеру ---------- */
  async function loadCheck(num){
    PF.chk[num] = { loading: true };
    try{ PF.chk[num] = await call('/cert/' + num); }
    catch(e){ PF.chk[num] = { err: e.status === 404 && !/сервер ответил/.test(e.message) ? 'none' : errTxt(e) }; }
    if(route().k === 'cert') render();
  }
  function renderCheck(b, num){
    const valid = /^LK\d{2}-[A-Z0-9]{6}$/.test(num);
    const d = valid ? PF.chk[num] : { err:'none' };
    if(valid && !d){ loadCheck(num); }
    const form = `<form class="pt-card pv-f" onsubmit="pfCheck(this.n.value);return false"><label class="ct-lb"><span>Проверить другой номер</span>
      <div class="pv-row"><input name="n" maxlength="12" placeholder="LK26-XXXXXX" autocapitalize="characters" spellcheck="false"><button class="btn primary">Проверить</button></div></label></form>`;
    let res;
    if(!d || d.loading) res = `<div class="pf-load"><i></i>Ищу сертификат…</div>`;
    else if(d.err === 'none') res = `<div class="pt-card pv-card no"><div class="pv-st"><i>✕</i><b>Сертификата с таким номером нет</b></div>
        <p>Проверьте номер: он выглядит так — LK26-7KQ3MX (буквы латинские, без «О» и «I»). Если номер верный, а сертификат не находится, напишите нам — разберёмся.</p></div>`;
    else if(d.err) res = `<div class="pt-card pv-card no"><div class="pv-st"><i>!</i><b>Не получилось проверить</b></div><p>${esc(d.err)}</p></div>`;
    else {
      const c = d.cert, C = C_(c.ck), col = C ? C.col : ['#19C6F7', '#C79DF2'];
      res = `<div class="pt-card pv-card ok" style="--a:${col[0]};--b:${col[1]}"><div class="pv-st"><i>✓</i><b>Сертификат действителен</b></div>
        <dl class="pv-dl">
          <div><dt>Кому выдан</dt><dd>${esc(c.name)}</dd></div>
          <div><dt>Курс</dt><dd>«${esc(c.t)}»</dd></div>
          <div><dt>Программа</dt><dd>${c.lvl === 'pro' ? 'профессиональная' : 'для себя'}${c.mods || c.ls ? ' · ' + (c.mods ? c.mods + ' ' + plu(c.mods, 'модуль', 'модуля', 'модулей') : '') + (c.mods && c.ls ? ' · ' : '') + (c.ls ? c.ls + ' ' + plu(c.ls, 'урок', 'урока', 'уроков') : '') : ''}</dd></div>
          <div><dt>Дата выдачи</dt><dd>${esc(fmtDate(c.at))}</dd></div>
          <div><dt>Номер</dt><dd class="mono">${esc(c.num)}</dd></div>
        </dl>
        ${d.pf ? `<button class="btn primary" onclick="pfGo('pf/${esc(d.pf)}')">Работы в портфолио →</button>` : ''}
      </div>`;
    }
    b.innerHTML = hero('проверка сертификата', valid ? 'Сертификат № <span class="holo">' + esc(num) + '</span>' : 'Проверка сертификата', '')
      + res + form
      + `<p class="pf-mut pv-note">Сертификат LOOKA выдаётся, когда человек прошёл все уроки и все проверки онлайн-курса. Это подтверждение обучения на LOOKA, а не документ об образовании государственного образца и не лицензия.</p>`;
  }
  window.pfCheck = v => {
    const n = String(v || '').toUpperCase().replace(/[^A-Z0-9-]/g, '').replace(/^(LK\d{2})([A-Z0-9]{6})$/, '$1-$2');
    if(!n) return;
    delete PF.chk[n];
    pfGo('cert/' + n);
  };

  /* ======================= КАТАЛОГ МАСТЕРОВ =======================
     В каталог попадают выпускницы профкурсов с открытым портфолио. Услуги берутся из
     профессиональных сертификатов (их выдают только после оплаты), поэтому вписать себе
     «визажист» без курса нельзя. Контакты — только ники в Telegram и Instagram. */
  const SV = { brow: 'Брови', mk: 'Макияж', hair: 'Укладка', nail: 'Маникюр', lash: 'Ресницы' };
  const PIN = '<svg class="mst-pin" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 15s5-4.6 5-8.6A5 5 0 0 0 3 6.4C3 10.4 8 15 8 15z"/><circle cx="8" cy="6.4" r="1.8"/></svg>';
  const TG_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 4.3 2.9 11.5c-1 .4-1 1.6.1 1.9l4.6 1.4 1.8 5.6c.3.8 1.3 1 1.9.4l2.6-2.4 4.7 3.5c.7.5 1.7.1 1.9-.8l3-14.9c.2-1-.8-1.8-1.9-1.4zM9.9 14.3l-.5 4-1.6-5 9.6-6.1-7.5 7.1z"/></svg>';
  const IG_I = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.4" cy="6.6" r="1.3"/></svg>';
  const META_NOTE = 'Instagram принадлежит компании Meta, деятельность которой запрещена в России как экстремистская.';
  const nick = s => String(s || '').replace(/[^A-Za-z0-9_.]/g, '');
  const contacts = (tg, ig, cls) => (tg ? `<a class="mst-ct tg ${cls || ''}" href="https://t.me/${nick(tg)}" target="_blank" rel="noopener nofollow" onclick="lkGoal&&lkGoal('ms_tg')">${TG_I}<span>Telegram</span></a>` : '')
    + (ig ? `<a class="mst-ct ig ${cls || ''}" href="https://instagram.com/${nick(ig)}" target="_blank" rel="noopener nofollow" onclick="lkGoal&&lkGoal('ms_ig')">${IG_I}<span>Instagram*</span></a>` : '');
  const svTags = sv => (sv || []).filter(k => SV[k]).map(k => `<span class="mst-tag ${k}">${SV[k]}</span>`).join('');

  const MS = { city: '', sv: '', res: {}, busy: false };
  window.__MS = MS;
  const msBox = () => document.getElementById('msBox');
  const msKey = () => MS.city.toLowerCase() + '|' + MS.sv;
  window.openMasters = sv => {
    if(typeof sv === 'string' && (SV[sv] || sv === '')) MS.sv = sv;
    if(window.openPage) openPage('mastersPage');
    msRender(); window.scrollTo(0, 0); goal('ms_open');
  };
  async function msLoad(more){
    const k = msKey(), have = MS.res[k];
    if(MS.busy) return; MS.busy = true;
    if(!more) MS.res[k] = { loading: true };
    try{
      const q = '?city=' + encodeURIComponent(MS.city) + '&sv=' + encodeURIComponent(MS.sv) + (more && have ? '&from=' + have.items.length : '');
      const j = await call('/cat/list' + q);
      MS.res[k] = more && have ? Object.assign(j, { items: have.items.concat(j.items) }) : j;
      if(j.cities) MS.cities = j.cities;
    }catch(e){ MS.res[k] = { err: e.status === 404 ? 'soon' : errTxt(e) }; }
    MS.busy = false;
    if(msKey() === k) msRender();
  }
  window.msMore = () => msLoad(true);
  window.msSv = k => { MS.sv = MS.sv === k ? '' : k; msRender(); };
  window.msCity = v => { MS.city = clean(v).slice(0, 40); const i = document.getElementById('msCity'); if(i) i.value = MS.city; msRender(); };
  window.msFind = () => { const i = document.getElementById('msCity'); msCity(i ? i.value : ''); };

  const cover = it => {
    const ids = (it.cover || []).slice(0, 3);
    if(!ids.length) return `<div class="mst-cov n0"><i>❖</i></div>`;
    return `<button class="mst-cov n${ids.length}" onclick="pfGo('pf/${esc(it.pid)}')" aria-label="Портфолио: ${esc(it.name)}">${ids.map(id => `<img loading="lazy" src="${API()}/pf/img/${esc(id)}" alt="">`).join('')}</button>`;
  };
  const msCard = it => `<article class="mst-card">
    <div class="mst-cw">${cover(it)}<span class="mst-pro"><i>✓</i>сертификат LOOKA</span><span class="mst-n">${it.n} ${plu(it.n, 'работа', 'работы', 'работ')}</span></div>
    <div class="mst-b">
      <b class="mst-nm">${esc(it.name)}</b>
      <div class="mst-sub"><span class="mst-city">${PIN}${esc(it.city)}</span>${svTags(it.sv)}</div>
      ${it.about ? `<p class="mst-ab">${esc(it.about)}</p>` : ''}
      <div class="mst-acts"><button class="btn primary" onclick="pfGo('pf/${esc(it.pid)}')">Портфолио</button>${contacts(it.tg, it.ig)}</div>
    </div></article>`;

  const chipsHtml = () => `<button type="button" class="${MS.sv ? '' : 'on'}" onclick="msSv('')">Все услуги</button>`
    + Object.keys(SV).map(s => `<button type="button" class="${MS.sv === s ? 'on' : ''}" onclick="msSv('${s}')">${SV[s]}</button>`).join('');
  const citiesHtml = cities => cities.length > 1 || (cities.length && !MS.city)
    ? `<div class="mst-cities"><span>Уже есть мастера:</span>${cities.slice(0, 10).map(c => `<button type="button" class="${MS.city.toLowerCase() === c.city.toLowerCase() ? 'on' : ''}" onclick="window.msCity('${esc(c.city).replace(/'/g, '')}')">${esc(c.city)}<em>${c.n}</em></button>`).join('')}</div>` : '';
  /* форма рисуется один раз — иначе догрузка списка стирала бы то, что человек уже вводит в поле города */
  function msRender(){
    const b = msBox(); if(!b) return;
    const k = msKey(), d = MS.res[k];
    if(!d) msLoad();
    const cities = MS.cities || [];
    const shell = b.querySelector('.mst-f');
    if(shell){
      const ch = document.getElementById('mstChips'); if(ch) ch.innerHTML = chipsHtml();
      const ct = document.getElementById('mstCities'); if(ct) ct.innerHTML = citiesHtml(cities);
      const inp = document.getElementById('msCity'); if(inp && document.activeElement !== inp) inp.value = MS.city;
      const r = document.getElementById('mstRes'); if(r) r.innerHTML = resHtml(d);
      return;
    }
    const top = `<div class="mk-hero mst-hero"><i class="pg-spark a">✦</i><i class="pg-spark b">✧</i>
      <div class="eyebrow">найти мастера</div><h2 class="big">Мастер <span class="holo nw">рядом с&nbsp;вами</span></h2>
      <p class="lead">Бровисты, визажисты, стилисты по волосам, мастера маникюра и лэшмейкеры, которые прошли профессиональные курсы LOOKA. Смотрите реальные работы и пишите мастеру напрямую — без посредников и процентов.</p>
      <div class="mst-trust"><span><i>✓</i>только выпускницы профкурсов</span><span><i>✓</i>работы в открытом портфолио</span><span><i>✓</i>сертификат с номером для проверки</span></div></div>`;
    const form = `<form class="pt-card mst-f" onsubmit="msFind();return false" autocomplete="off"><div class="pt-n">✧</div><h3>Где и что ищем</h3>
      <div class="mst-row">
        <label class="ct-lb mst-cl"><span>Город</span><span class="ac-wrap"><input id="msCity" value="${esc(MS.city)}" placeholder="Например, Казань" maxlength="40"><div class="wm-sug ac-sug" id="msCitySug"></div></span></label>
        <button class="btn primary mst-go">Найти</button>
      </div>
      <div class="mst-chips" role="group" aria-label="Услуга" id="mstChips">${chipsHtml()}</div>
      <div id="mstCities">${citiesHtml(cities)}</div>
    </form>`;
    b.innerHTML = top + form + `<div id="mstRes">${resHtml(d)}</div>`
      + `<button class="gl-cta pf-cta mst-cta" onclick="openPf()"><i>✦</i><span><b>Вы мастер?</b>Пройдите профессиональный курс LOOKA, получите сертификат и откройте портфолио — и клиентки из вашего города найдут вас здесь.</span><em>Попасть в каталог →</em></button>`
      + `<p class="pf-mut pv-note">LOOKA не берёт процент и не участвует в записи: вы договариваетесь с мастером напрямую. Сертификат подтверждает обучение на LOOKA, а не медицинскую лицензию — про процедуры с иглой и химией спрашивайте документы у мастера.</p>`;
    const inp = document.getElementById('msCity'), sug = document.getElementById('msCitySug');
    if(inp && sug && window.cityAC) cityAC(inp, sug, c => msCity(c[0]));
  }
  function resHtml(d){
    let res = '';
    if(!d || d.loading) res = `<div class="pf-load"><i></i>Ищу мастеров…</div>`;
    else if(d.err === 'soon') res = `<div class="pt-card pf-empty"><i>❖</i><b>Каталог вот-вот откроется</b><p>Мы как раз запускаем раздел. Загляните чуть позже — или посмотрите курсы, если хотите сами стать мастером.</p></div>`;
    else if(d.err) res = `<div class="pt-card pf-empty"><b>Не получилось загрузить каталог</b><p>${esc(d.err)}</p><div class="ct-acts center"><button class="btn primary" onclick="__MS.res={};msRender()">Попробовать ещё раз</button></div></div>`;
    else if(!d.items.length){
      const whoTxt = { hair: 'стилистов по волосам', brow: 'бровистов', mk: 'визажистов', nail: 'мастеров маникюра', lash: 'лэшмейкеров' }[MS.sv] || 'мастеров';
      res = `<div class="pt-card pf-empty"><i>❖</i><b>${MS.city ? `В городе «${esc(MS.city)}» пока нет ${whoTxt}` : `Пока нет ${whoTxt}`} LOOKA</b>
        <p>${MS.city || MS.sv ? 'Попробуйте убрать фильтр — возможно, мастер есть в соседнем городе или с другой услугой.' : 'Каталог только открылся — первые мастера появятся здесь совсем скоро.'}</p>
        ${MS.city || MS.sv ? `<div class="ct-acts center"><button class="btn primary" onclick="MS_reset()">Показать всех мастеров</button></div>` : ''}</div>`;
    } else {
      res = `<div class="mst-rh"><h3>${MS.city || MS.sv ? 'Нашлось' : 'В каталоге'} <span class="holo">${d.total} ${plu(d.total, 'мастер', 'мастера', 'мастеров')}</span>${MS.city ? `<em>${PIN}${esc(MS.city)}</em>` : ''}</h3>${MS.city || MS.sv ? `<button class="mst-lnk" onclick="MS_reset()">Сбросить фильтр ✕</button>` : ''}</div>
        <div class="mst-grid">${d.items.map(msCard).join('')}</div>
        ${d.total > d.items.length ? `<div class="ct-acts center"><button class="btn ghost" onclick="msMore()">Показать ещё</button></div>` : ''}
        ${d.items.some(x => x.ig) ? `<p class="pf-mut mst-note">* ${META_NOTE}</p>` : ''}`;
    }
    return res;
  }
  window.msRender = msRender;
  window.MS_reset = () => { MS.city = ''; MS.sv = ''; msRender(); };

  /* ---------- своя карточка в каталоге: в разделе «Портфолио» ---------- */
  async function loadCat(){
    if(PF.catLoading) return; PF.catLoading = true;
    try{ PF.cat = await call('/cat/me'); }catch(e){ PF.cat = { err: e.status === 404 ? 'soon' : errTxt(e) }; }
    PF.catLoading = false; if(route().k === 'own') render();
  }
  const catPanel = () => {
    const c = PF.cat;
    if(!c){ loadCat(); return ''; }
    if(c.err) return '';
    const head = `<section class="pt-card pf-sec mst-own${c.listed ? ' on' : ''}" id="msOwn"><div class="pt-n">◎</div><h3>Каталог мастеров</h3>`;
    if(!c.sv.length) return head + `<p class="mst-own-p">Клиентки ищут бровистов, визажистов, стилистов, мастеров маникюра и лэшмейкеров своего города в разделе «Найти мастера». Попасть туда могут выпускницы <b>профессиональных курсов</b> LOOKA: «Бровист», «Визажист», «Стилист по волосам» или «Мастер маникюра» — с сертификатом и открытым портфолио.</p>
      <div class="ct-acts"><button class="btn primary" onclick="openCourses()">Профессиональные курсы</button><button class="btn ghost" onclick="openMasters()">Посмотреть каталог</button></div></section>`;
    const cc = c.cat || {};
    if(cc.off) return head + `<p class="mst-own-p">Карточку сняла модерация после жалобы. Если это ошибка — напишите нам, разберёмся.</p><div class="ct-acts"><button class="btn ghost" onclick="openPage('contactsPage')">Написать в LOOKA</button></div></section>`;
    const miss = [];
    if(!c.works) miss.push('добавьте хотя бы одну работу');
    if(!c.pub) miss.push('откройте портфолио по ссылке');
    const st = c.listed ? `<div class="mst-st ok"><i></i><span><b>Вас видят клиентки</b>Карточка в каталоге — с городом, услугами и тремя последними работами.</span><button class="btn ghost" onclick="openMasters()">Открыть каталог</button></div>`
      : cc.on && miss.length ? `<div class="mst-st wait"><i></i><span><b>Почти готово</b>Чтобы карточка появилась: ${miss.join(' и ')}.</span></div>` : '';
    return head + st + `
      <div class="mst-svc"><span>Ваши услуги</span>${svTags(c.sv)}<em>по сертификатам</em></div>
      <div class="mst-ff">
        <label class="ct-lb"><span>Город</span><span class="ac-wrap"><input id="msoCity" maxlength="40" value="${esc(cc.city)}" placeholder="Где вы принимаете"><div class="wm-sug ac-sug" id="msoCitySug"></div></span></label>
        <label class="ct-lb"><span>Telegram</span><input id="msoTg" maxlength="60" value="${cc.tg ? '@' + esc(cc.tg) : ''}" placeholder="@ваш_ник" autocapitalize="off" spellcheck="false"></label>
        <label class="ct-lb"><span>Instagram*</span><input id="msoIg" maxlength="80" value="${cc.ig ? '@' + esc(cc.ig) : ''}" placeholder="@ваш.ник" autocapitalize="off" spellcheck="false"></label>
        <label class="ct-lb mst-abl"><span>Пара слов о себе <em id="msoN">${(cc.about || '').length}/160</em></span><textarea id="msoAb" maxlength="160" rows="2" placeholder="Например: ламинирование и окрашивание бровей, принимаю в центре" oninput="document.getElementById('msoN').textContent=this.value.length+'/160'">${esc(cc.about || '')}</textarea></label>
      </div>
      <p class="pf-mut">Нужен хотя бы один контакт — по нему клиентки и запишутся. Телефон и ссылки в описании не публикуем. * ${META_NOTE}</p>
      <div class="ct-acts">${cc.on
        ? `<button class="btn primary" ${PF.busy ? 'disabled' : ''} onclick="msoSave(true)">Сохранить</button><button class="btn ghost" onclick="msoSave(false)">Убрать из каталога</button>`
        : `<button class="btn primary" ${PF.busy ? 'disabled' : ''} onclick="msoSave(true)">Показать меня в каталоге</button>`}</div>
    </section>`;
  };
  window.msoSave = async on => {
    if(PF.busy) return;
    const v = id => { const i = document.getElementById(id); return i ? i.value : ''; };
    const body = { on: !!on, city: clean(v('msoCity')), tg: clean(v('msoTg')), ig: clean(v('msoIg')), about: clean(v('msoAb')).slice(0, 160) };
    PF.busy = true;
    try{
      const j = await call('/cat/save', body);
      PF.cat.cat = j.cat; PF.cat.listed = j.listed; MS.res = {};
      if(on && j.listed){ goal('ms_join'); toast('Готово — вы в каталоге мастеров'); }
      else if(on) toast('Сохранено. Карточка появится, когда портфолио будет открыто');
      else toast('Вы убраны из каталога');
    }catch(e){ toast(errTxt(e)); }
    PF.busy = false; render();
  };
  /* после рисования своего портфолио — подсказки городов в поле карточки */
  const catBind = () => { const i = document.getElementById('msoCity'), s = document.getElementById('msoCitySug'); if(i && s && window.cityAC && !i._ac){ i._ac = 1; cityAC(i, s); } };

  /* ---------- карточка мастера в публичном портфолио ---------- */
  const catPub = (d, pid) => {
    const c = d.cat; if(!c) return '';
    return `<section class="pt-card pf-sec mst-pub"><div class="pt-n">◎</div><h3>Записаться к мастеру</h3><div class="mst-pub-h"><span class="mst-city">${PIN}${esc(c.city)}</span><div class="mst-tags">${svTags(c.sv)}</div></div>
      ${c.about ? `<p class="mst-ab">${esc(c.about)}</p>` : ''}
      <div class="mst-acts">${contacts(c.tg, c.ig, 'big')}</div>
      <div class="mst-pub-f"><button class="mst-lnk" onclick="openMasters()">← Все мастера</button>${d.me ? '' : `<button class="mst-lnk rep" onclick="msRep('${esc(pid)}')">Пожаловаться на мастера</button>`}</div>
      <div id="msRep"></div>
      ${c.ig ? `<p class="pf-mut mst-note">* ${META_NOTE}</p>` : ''}</section>`;
  };
  const MWHY = ['Не та услуга или город', 'Чужие работы', 'Обман или грубость', 'Другое'];
  window.msRep = (pid, i) => {
    const el = document.getElementById('msRep'); if(!el) return;
    if(i === undefined){ el.innerHTML = `<div class="pf-rp"><b>Что случилось?</b><div class="pf-rp-w">${MWHY.map((w, n) => `<button onclick="msRep('${esc(pid)}',${n})">${w}</button>`).join('')}</div></div>`; return; }
    el.innerHTML = `<div class="pf-rp"><b>${MWHY[i]}</b><input id="msRpT" maxlength="250" placeholder="Пара слов, если хотите (необязательно)">
      <div class="ct-acts"><button class="btn primary" onclick="msRepSend('${esc(pid)}',${i})">Отправить жалобу</button><button class="btn ghost" onclick="msRep('${esc(pid)}')">Назад</button></div></div>`;
  };
  window.msRepSend = async (pid, i) => {
    const t = document.getElementById('msRpT');
    const why = MWHY[i] + (t && clean(t.value) ? ': ' + clean(t.value) : '');
    try{ await call('/cat/report', { pid, why: why.slice(0, 300) }); const el = document.getElementById('msRep'); if(el) el.innerHTML = ''; toast('Спасибо — посмотрим в течение дня'); }
    catch(e){ toast(errTxt(e)); }
  };

  /* страницу открывают прямой ссылкой (#pf/…, #cert/…, #pfPage) или из меню — рисуем, как только она видна */
  const boot = () => { if(document.querySelector('#pfPage.active-page')) render(); if(document.querySelector('#mastersPage.active-page')) msRender(); };
  setInterval(() => { const b = box(); if(b && !b.firstChild && document.querySelector('#pfPage.active-page')) render();
    const m = msBox(); if(m && !m.firstChild && document.querySelector('#mastersPage.active-page')) msRender(); }, 700);
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(boot, 450)); else setTimeout(boot, 450);
  addEventListener('hashchange', () => { if(/^#(pf|cert)\//.test(location.hash) && !document.querySelector('#pfPage.active-page') && window.openPage){ const h = location.hash.slice(1); pfGo(h); } else boot(); });
  addEventListener('popstate', () => setTimeout(boot, 30));
  setInterval(() => { const s = !!tok(); if(s !== window.__pfSigned){ window.__pfSigned = s; PF.me = null; PF.cat = null; boot(); } }, 1500);
})();
