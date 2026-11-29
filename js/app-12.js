
/* Приложение на телефоне: манифест делает сайт устанавливаемым (это же нужно для RuStore),
   а service worker даёт открытие без связи. Регистрируем после загрузки, чтобы не замедлять первый экран. */
const swOk = location.protocol === 'https:' || ['localhost','127.0.0.1'].indexOf(location.hostname) >= 0;
if ('serviceWorker' in navigator && swOk) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('sw не зарегистрирован:', e));
  });
}
