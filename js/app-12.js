
/* Приложение на телефоне: манифест делает сайт устанавливаемым (это же нужно для RuStore),
   а service worker даёт открытие без связи. Регистрируем после загрузки, чтобы не замедлять первый экран. */
const swOk = location.protocol === 'https:' || ['localhost','127.0.0.1'].indexOf(location.hostname) >= 0;
if ('serviceWorker' in navigator && swOk) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(e => console.warn('sw не зарегистрирован:', e));
  });
}

/* Подсказка «поставить LOOKA на экран».
   iPhone: в App Store мы не публикуемся, но Safari умеет добавить сайт на экран «Домой» —
   он открывается как приложение, без адресной строки. Сам Safari этого не предлагает,
   поэтому показываем короткую инструкцию.
   Android в Chrome: ловим системное предложение установки и даём свою кнопку.
   В нашем Android-приложении (WebView), во встроенных браузерах соцсетей
   и в уже установленной версии подсказки нет. */
(function(){
  const KEY = 'looka_inst_hint';
  const ua = navigator.userAgent || '';
  const standalone = window.navigator.standalone === true ||
    (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  const inApp = /; wv\)/.test(ua) || /Telegram|Instagram|FBAN|FBAV|VKClient/i.test(ua);
  if (standalone || inApp) return;
  let st = {};
  try { st = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch(e) {}
  const visits = (st.v || 0) + 1;
  st.v = visits;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch(e) {} };
  save();
  /* не надоедаем: со второго визита, а после «Не сейчас» молчим две недели */
  const quiet = st.no && (Date.now() - st.no < 14*864e5);
  if (visits < 2 || quiet) return;

  const iOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const safari = iOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|YaBrowser|OPiOS/.test(ua);

  function box(html, onOk){
    if (document.getElementById('instHint')) return;
    /* пока висит баннер про cookie или открыто окно — не лезем поверх, ждём */
    const ck = document.getElementById('ckBar');
    const busy = (ck && ck.getBoundingClientRect().height > 0 && getComputedStyle(ck).visibility !== "hidden") || document.querySelector('.modal.open,.sheet.open,[aria-modal="true"]') || document.body.classList.contains('quiz-view');
    if (busy) { setTimeout(() => box(html, onOk), 15000); return; }
    const d = document.createElement('div');
    d.id = 'instHint';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', 'Установить LOOKA');
    d.innerHTML =
      '<div class="ih-row"><img src="/icon-192.png" alt="" width="44" height="44"><div class="ih-t">' + html + '</div></div>' +
      '<div class="ih-btns"><button type="button" class="ih-no">Не сейчас</button>' +
      (onOk ? '<button type="button" class="ih-ok">Установить</button>' : '<button type="button" class="ih-ok">Понятно</button>') +
      '</div>';
    d.querySelector('.ih-no').onclick = () => { st.no = Date.now(); save(); d.remove(); };
    d.querySelector('.ih-ok').onclick = () => {
      d.remove();
      if (onOk) onOk(); else { st.no = Date.now(); save(); }
    };
    document.body.appendChild(d);
  }

  const SHARE = '<svg width="15" height="18" viewBox="0 0 15 18" aria-hidden="true"><path d="M7.5 1v11M3.5 5l4-4 4 4M1.5 9v7.5h12V9" fill="none" stroke="#00E5FF" stroke-width="1.6"/></svg>';
  if (safari) {
    setTimeout(() => box('<b>LOOKA на экране iPhone</b><br>Нажмите <b>«Поделиться»</b> ' + SHARE +
      ' внизу экрана, затем <b>«На экран „Домой“»</b>. LOOKA будет открываться как приложение.'), 25000);
  } else if (iOS) {
    setTimeout(() => box('<b>LOOKA на экране iPhone</b><br>Откройте этот сайт в <b>Safari</b> и нажмите «Поделиться» → «На экран „Домой“».'), 25000);
  }

  let deferred = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    deferred = e;
    setTimeout(() => {
      if (!deferred) return;
      box('<b>Установить LOOKA?</b><br>Значок на экране, открывается без браузера, гардероб и курсы всегда под рукой.',
        () => { if (deferred) { deferred.prompt(); deferred = null; } });
    }, 20000);
  });
  window.addEventListener('appinstalled', () => { const h = document.getElementById('instHint'); if (h) h.remove(); });
})();
