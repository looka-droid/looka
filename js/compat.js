/* Совместимость со старыми телефонами (Android 5–9 со старым браузером, iPhone на iOS 12–13).
   Файл написан на старом JavaScript нарочно: он должен выполниться везде.
   Подключается первым, до всех остальных скриптов. */
(function () {
  'use strict';
  var AP = Array.prototype;

  if (!AP.flat) {
    Object.defineProperty(AP, 'flat', { configurable: true, writable: true, value: function (d) {
      d = d === undefined ? 1 : Number(d) || 0;
      var out = [];
      (function walk(a, lvl) {
        for (var i = 0; i < a.length; i++) {
          if (Array.isArray(a[i]) && lvl > 0) walk(a[i], lvl - 1); else out.push(a[i]);
        }
      })(this, d);
      return out;
    } });
  }
  if (!AP.flatMap) {
    Object.defineProperty(AP, 'flatMap', { configurable: true, writable: true, value: function (fn, self) {
      return AP.map.call(this, fn, self).flat(1);
    } });
  }
  if (!Object.fromEntries) {
    Object.fromEntries = function (it) {
      var o = {};
      Array.from(it).forEach(function (kv) { o[kv[0]] = kv[1]; });
      return o;
    };
  }
  if (window.Promise && !Promise.prototype['finally']) {
    Promise.prototype['finally'] = function (fn) {
      return this.then(function (v) { return Promise.resolve(fn()).then(function () { return v; }); },
        function (e) { return Promise.resolve(fn()).then(function () { throw e; }); });
    };
  }
  if (window.NodeList && !NodeList.prototype.forEach) NodeList.prototype.forEach = AP.forEach;
  if (window.Element && !Element.prototype.matches) {
    Element.prototype.matches = Element.prototype.webkitMatchesSelector || Element.prototype.msMatchesSelector;
  }
  if (window.Element && !Element.prototype.closest) {
    Element.prototype.closest = function (s) {
      var el = this;
      while (el && el.nodeType === 1) { if (el.matches(s)) return el; el = el.parentElement; }
      return null;
    };
  }

  /* Без IntersectionObserver (iOS до 12.2) анимации появления не сработали бы,
     а блоки остались бы невидимыми. Заглушка сразу считает всё «на экране». */
  if (!('IntersectionObserver' in window)) {
    var IO = function (cb) { this._cb = cb; };
    IO.prototype.observe = function (el) {
      var cb = this._cb, self = this;
      setTimeout(function () {
        var r = el.getBoundingClientRect();
        cb([{ target: el, isIntersecting: true, intersectionRatio: 1, boundingClientRect: r, intersectionRect: r }], self);
      }, 0);
    };
    IO.prototype.unobserve = function () {};
    IO.prototype.disconnect = function () {};
    IO.prototype.takeRecords = function () { return []; };
    window.IntersectionObserver = IO;
  }

  /* Совсем древний браузер (старше 2018 года) основной код не поймёт.
     Тогда честно говорим, что сделать, вместо пустого экрана. */
  var modern = true;
  try { new Function('var a={...{x:1}}; return async function(){ await 0; }'); } catch (e) { modern = false; }
  if (!modern) {
    var show = function () {
      var d = document.createElement('div');
      d.setAttribute('role', 'alert');
      d.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483647;background:#0A0B10;color:#fff;' +
        'display:flex;align-items:center;justify-content:center;padding:28px;text-align:center;font:16px/1.5 sans-serif';
      d.innerHTML = '<div style="max-width:420px"><div style="font-size:28px;font-weight:700;letter-spacing:2px;margin-bottom:16px">LOOKA</div>' +
        'Браузер на этом телефоне слишком старый, и LOOKA в нём не откроется.<br><br>' +
        '<b>Android:</b> обновите в магазине приложений «Android System WebView» и «Chrome».<br>' +
        '<b>iPhone:</b> обновите iOS в «Настройки → Основные → Обновление ПО».</div>';
      document.body.appendChild(d);
    };
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  }
})();
