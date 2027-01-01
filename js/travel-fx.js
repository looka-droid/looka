(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mobile = window.matchMedia("(max-width: 979px)").matches;
  var dprCap = mobile ? 1.25 : 1.5;

  function capDpr() {
    return Math.min(window.devicePixelRatio || 1, dprCap);
  }

  /* ----- caustic canvas / WebGL ----- */
  var canvas = document.getElementById("fx");
  var running = true;
  var visible = true;
  var mouse = { x: 0.5, y: 0.35 };

  function resizeCanvas(c) {
    var dpr = capDpr();
    var w = Math.floor(window.innerWidth * dpr);
    var h = Math.floor(window.innerHeight * dpr);
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    c.style.width = window.innerWidth + "px";
    c.style.height = window.innerHeight + "px";
    return dpr;
  }

  function startFallback2d() {
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    if (!ctx) return;
    var t0 = performance.now();
    function frame(now) {
      if (!running || !visible || reduce) { requestAnimationFrame(frame); return; }
      var dpr = resizeCanvas(canvas);
      var w = canvas.width, h = canvas.height;
      var t = (now - t0) / 1000;
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#f3fdff");
      g.addColorStop(0.22, "#6fd4ea");
      g.addColorStop(0.58, "#1aa3c0");
      g.addColorStop(1, "#d8f7f4");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "screen";
      for (var i = 0; i < 9; i++) {
        var x = w * (0.08 + 0.1 * i + 0.05 * Math.sin(t * 0.45 + i));
        var y = h * (0.16 + 0.1 * Math.cos(t * 0.32 + i * 0.7));
        var r = (70 + i * 16) * dpr;
        var rg = ctx.createRadialGradient(x, y, 0, x, y, r);
        rg.addColorStop(0, i % 2 ? "rgba(255,255,255,0.38)" : "rgba(255, 210, 240, 0.18)");
        rg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    document.body.classList.add("fx-on");
  }

  function startWebGL() {
    if (!canvas || reduce) return false;
    var gl = canvas.getContext("webgl", { alpha: false, antialias: false, powerPreference: "low-power" });
    if (!gl) return false;
    var vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, "attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}");
    gl.compileShader(vs);
    var fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, [
      "precision mediump float;",
      "uniform vec2 u_res; uniform float u_time; uniform vec2 u_mouse;",
      "void main(){",
      "  vec2 uv = gl_FragCoord.xy / u_res;",
      "  vec2 p = uv * 2.0 - 1.0; p.x *= u_res.x / u_res.y;",
      "  float t = u_time * 0.16;",
      "  vec2 q = uv * vec2(2.4, 2.8);",
      "  q += 0.08 * vec2(sin(t + uv.y * 4.0), cos(t * 0.8 + uv.x * 3.5));",
      "  float n = sin(q.x * 5.2 + t * 1.1 + sin(q.y * 3.4 - t));",
      "  n += 0.7 * sin(q.y * 4.6 - t * 0.9 + cos(q.x * 3.8 + t));",
      "  n += 0.45 * sin((q.x + q.y) * 3.6 + t * 0.7);",
      "  float caust = smoothstep(0.15, 1.15, n);",
      "  caust *= caust;",
      "  vec2 sunp = vec2(0.80, 0.94);",
      "  vec2 d = uv - sunp;",
      "  float ang = atan(d.y, d.x);",
      "  float rays = pow(max(0.0, sin(ang * 8.0 + t * 0.28)), 10.0);",
      "  rays *= smoothstep(1.05, 0.12, length(d));",
      "  vec3 sun = vec3(1.0, 0.985, 0.95);",
      "  vec3 aqua = vec3(0.28, 0.76, 0.88);",
      "  vec3 lagoon = vec3(0.06, 0.50, 0.60);",
      "  vec3 iris = vec3(0.82, 0.66, 0.98);",
      "  vec3 pink = vec3(0.98, 0.76, 0.90);",
      "  vec3 col = mix(lagoon, aqua, smoothstep(0.0, 0.78, uv.y));",
      "  col = mix(col, sun, pow(uv.y, 1.45) * 0.58);",
      "  col += caust * vec3(0.95, 0.99, 1.0) * 0.28;",
      "  col += rays * vec3(1.0, 0.96, 0.82) * 0.34;",
      "  col = mix(col, iris, 0.09 * (1.0 - uv.y));",
      "  col += pink * 0.07 * (1.0 - length(uv - u_mouse));",
      "  float vig = smoothstep(1.35, 0.18, length(p));",
      "  col *= 0.92 + 0.10 * vig;",
      "  gl_FragColor = vec4(col, 1.0);",
      "}"
    ].join("\n"));
    gl.compileShader(fs);
    if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) return false;
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, "p");
    var uRes = gl.getUniformLocation(prog, "u_res");
    var uTime = gl.getUniformLocation(prog, "u_time");
    var uMouse = gl.getUniformLocation(prog, "u_mouse");
    var t0 = performance.now();
    function frame(now) {
      if (!running || !visible) { requestAnimationFrame(frame); return; }
      resizeCanvas(canvas);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - t0) / 1000);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    document.body.classList.add("fx-on");
    return true;
  }

  if (!reduce) {
    if (!startWebGL()) startFallback2d();
  }

  document.addEventListener("visibilitychange", function () {
    running = !document.hidden;
    if (running && !reduce) {
      if (document.body.classList.contains("fx-on")) {
        /* loops restart themselves only if still scheduled; force a tick */
        if (canvas && canvas.getContext) requestAnimationFrame(function () {});
      }
    }
  });
  if ("IntersectionObserver" in window && canvas) {
    new IntersectionObserver(function (entries) {
      visible = entries[0] && entries[0].isIntersecting;
    }).observe(document.body);
  }

  /* ----- orb tilt ----- */
  function bindOrb(el) {
    if (!el || reduce) return;
    function setFrom(cx, cy) {
      var r = el.getBoundingClientRect();
      var x = (cx - r.left) / r.width;
      var y = (cy - r.top) / r.height;
      el.style.setProperty("--ry", ((x - 0.5) * 16).toFixed(2) + "deg");
      el.style.setProperty("--rx", ((0.5 - y) * 14).toFixed(2) + "deg");
      el.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    }
    el.addEventListener("pointermove", function (e) { setFrom(e.clientX, e.clientY); });
    el.addEventListener("pointerleave", function () {
      el.style.setProperty("--rx", "0deg");
      el.style.setProperty("--ry", "0deg");
      el.style.setProperty("--mx", "32%");
      el.style.setProperty("--my", "24%");
    });
  }
  bindOrb(document.getElementById("orbHero"));
  bindOrb(document.getElementById("orbVoice"));
  bindOrb(document.getElementById("orbFinale"));
  window.addEventListener("pointermove", function (e) {
    mouse.x = e.clientX / window.innerWidth;
    mouse.y = 1 - e.clientY / window.innerHeight;
  }, { passive: true });
  window.addEventListener("deviceorientation", function (e) {
    if (reduce || e.gamma == null) return;
    var hero = document.getElementById("orbHero");
    if (!hero) return;
    hero.style.setProperty("--ry", Math.max(-12, Math.min(12, e.gamma / 3)).toFixed(2) + "deg");
    hero.style.setProperty("--rx", Math.max(-10, Math.min(10, (e.beta - 45) / 6)).toFixed(2) + "deg");
  });

  /* ----- parallax bubbles ----- */
  if (!reduce) {
    var bubbles = document.querySelectorAll(".bubble");
    window.addEventListener("scroll", function () {
      var y = window.scrollY || 0;
      bubbles.forEach(function (b, i) {
        b.style.translate = "0 " + (y * (0.015 + (i % 4) * 0.012)) + "px";
      });
    }, { passive: true });
  }

  /* ----- pinned story ----- */
  var steps = [
    { screen: "home", title: "Пульт поездки", text: "Перелёт, трансфер, отель и\u00a0выезд на\u00a0одном экране. Большая кнопка «Капля, помоги» всегда рядом." },
    { screen: "traps", title: "Ловушки заранее", text: "До\u00a0вылета видно, где туристы чаще переплачивают. В\u00a0демо открыты три карточки Дубая." },
    { screen: "sos", title: "SOS", text: "Спокойная помощь, фразы и\u00a0номера 999 и\u00a0998. Звонок подтверждаешь ты." },
    { screen: "voice", title: "Капля голосом", text: "Можно выбрать голос и\u00a0прочитать пример ответа. Если страшно — без\u00a0шуток." }
  ];
  var story = document.getElementById("story");
  var lastStep = -1;
  function storyTick() {
    if (!story) return;
    var rect = story.getBoundingClientRect();
    var total = story.offsetHeight - window.innerHeight;
    var passed = Math.min(Math.max(-rect.top, 0), Math.max(total, 1));
    var p = total > 0 ? passed / total : 0;
    var idx = Math.min(steps.length - 1, Math.floor(p * steps.length));
    var phone = document.querySelector(".phone-float");
    if (phone && !reduce && !mobile) {
      var rot = -12 + p * 18;
      phone.style.transform = "perspective(1400px) rotateY(" + rot.toFixed(2) + "deg) rotateX(" + (6 - p * 4).toFixed(2) + "deg) translateY(" + (Math.sin(p * Math.PI) * -10).toFixed(1) + "px)";
    }
    if (idx !== lastStep) {
      lastStep = idx;
      var s = steps[idx];
      var title = document.getElementById("storyTitle");
      var text = document.getElementById("storyText");
      if (title) title.textContent = s.title;
      if (text) text.textContent = s.text;
      document.querySelectorAll("#storyDots i").forEach(function (d, i) { d.classList.toggle("on", i === idx); });
      if (window.lookaGo) window.lookaGo(s.screen, true);
      if (s.screen === "traps") {
        setTimeout(function () {
          var btn = document.querySelector('[data-act="traps:show"]');
          if (btn) btn.click();
        }, 30);
      }
    }
  }
  window.addEventListener("scroll", storyTick, { passive: true });
  storyTick();
  var sky = document.getElementById("skyline");
  function skyTick() {
    if (!sky) return;
    sky.classList.toggle("hide", (window.scrollY || 0) > window.innerHeight * 0.55);
  }
  window.addEventListener("scroll", skyTick, { passive: true });
  skyTick();

  /* ----- trap fan ----- */
  var fan = document.getElementById("trapFan");
  if (fan && window.LOOKA_TRAVEL) {
    var traps = window.LOOKA_TRAVEL.traps.slice(0, mobile ? 8 : 5);
    fan.innerHTML = traps.map(function (t, i) {
      return '<article class="fan-card" data-i="' + i + '"><div class="n">' + (i + 1) + " · " + t.area + "</div><h3>" + t.icon + " " + t.title + "</h3></article>";
    }).join("");
    function fanLayout() {
      if (mobile) return;
      var cards = fan.querySelectorAll(".fan-card");
      var mid = (cards.length - 1) / 2;
      cards.forEach(function (c, i) {
        var rot = (i - mid) * 7;
        var x = (i - mid) * 214;
        var y = Math.abs(i - mid) * 10;
        c.style.transform = "translateX(" + x + "px) translateY(" + y + "px) rotate(" + rot + "deg)";
        c.style.zIndex = String(10 + Math.round(10 - Math.abs(i - mid)));
      });
    }
    fanLayout();
    window.addEventListener("resize", fanLayout);
  }

  /* ----- voice waves ----- */
  var wave = document.getElementById("waves");
  if (wave && !reduce) {
    var wctx = wave.getContext("2d");
    var wt0 = performance.now();
    var waveOn = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { waveOn = en[0] && en[0].isIntersecting; }).observe(wave);
    }
    function waveFrame(now) {
      if (!waveOn) { requestAnimationFrame(waveFrame); return; }
      var dpr = capDpr();
      var rect = wave.getBoundingClientRect();
      wave.width = Math.floor(rect.width * dpr);
      wave.height = Math.floor(rect.height * dpr);
      var t = (now - wt0) / 1000;
      wctx.clearRect(0, 0, wave.width, wave.height);
      var cx = wave.width / 2, cy = wave.height / 2;
      for (var i = 0; i < 6; i++) {
        var rad = (78 + i * 26 + Math.sin(t * 2.2 + i) * 10) * dpr;
        wctx.beginPath();
        wctx.arc(cx, cy, rad, 0, Math.PI * 2);
        wctx.strokeStyle = i % 2 ? "rgba(255,255,255," + (0.55 - i * 0.07) + ")" : "rgba(20, 170, 200," + (0.42 - i * 0.05) + ")";
        wctx.lineWidth = (2.4 - i * 0.15) * dpr;
        wctx.stroke();
      }
      wctx.beginPath();
      for (var x = 0; x < wave.width; x += 3) {
        var y = cy + Math.sin(x * 0.028 + t * 4.2) * 22 * dpr * Math.sin(t * 1.2 + x * 0.012);
        if (x === 0) wctx.moveTo(x, y); else wctx.lineTo(x, y);
      }
      wctx.strokeStyle = "rgba(8, 120, 160, 0.55)";
      wctx.lineWidth = 2.4 * dpr;
      wctx.stroke();
      requestAnimationFrame(waveFrame);
    }
    requestAnimationFrame(waveFrame);
  }
})();
