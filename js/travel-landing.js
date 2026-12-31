(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll("[data-open]").forEach(function (el) {
    el.addEventListener("click", function () {
      var screen = el.getAttribute("data-open");
      if (window.lookaGo) window.lookaGo(screen);
      var demo = document.getElementById("demo");
      if (demo) demo.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
    });
  });

  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) en.target.classList.add("in"); });
    }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
    setTimeout(function () {
      document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
    }, 1600);
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("in"); });
  }

  if (!reduce) {
    var bubbles = document.querySelectorAll(".bubble");
    window.addEventListener("scroll", function () {
      var y = window.scrollY || 0;
      bubbles.forEach(function (b, i) {
        b.style.translate = "0 " + (y * (0.02 + (i % 4) * 0.01)) + "px";
      });
    }, { passive: true });
  }

  var access = document.getElementById("wantAccess");
  var access2 = document.getElementById("wantAccess2");
  function want() {
    try {
      if (window.ym) window.ym(114776424, "reachGoal", "want_access");
    } catch (e) {}
    document.querySelectorAll(".thanks-slot").forEach(function (el) {
      el.hidden = false;
    });
    document.querySelectorAll(".cta-access").forEach(function (el) {
      el.textContent = "Заявка отмечена";
    });
  }
  if (access) access.addEventListener("click", want);
  if (access2) access2.addEventListener("click", want);

  var YM_ID = 114776424;
  var CONSENT_KEY = "looka_cookie";
  function consent() { try { return localStorage.getItem(CONSENT_KEY) || ""; } catch (e) { return ""; } }
  function setConsent(v) { try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {} }
  function loadYm() {
    if (!YM_ID || window.__lookaYm) return;
    window.__lookaYm = true;
    (function (m, e, t, r, i, k, a) {
      m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); };
      m[i].l = 1 * new Date();
      k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a);
    })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js?id=" + YM_ID, "ym");
    window.ym(YM_ID, "init", { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false, trackHash: true, referrer: document.referrer, url: location.href });
  }
  function banner() {
    if (!YM_ID || consent() || document.getElementById("ckBar")) return;
    var b = document.createElement("div");
    b.id = "ckBar";
    b.setAttribute("role", "dialog");
    b.setAttribute("aria-label", "Согласие на cookie");
    b.innerHTML = '<p>Cookie и Яндекс Метрика — только с вашего согласия. <a href="/oferta/">Подробнее</a></p><div><button type="button" class="ck-yes" data-v="yes">Принять</button><button type="button" class="ck-no" data-v="no">Нет</button></div>';
    b.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      var v = btn && btn.getAttribute("data-v");
      if (!v) return;
      setConsent(v); b.remove();
      if (v === "yes") loadYm();
    });
    document.body.appendChild(b);
  }
  if (consent() === "yes") loadYm();
  setTimeout(banner, 2800);

  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/sw.js").catch(function () {});
    });
  }
})();
