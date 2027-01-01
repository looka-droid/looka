(function () {
  "use strict";
  var D = window.LOOKA_TRAVEL;
  var root = document.getElementById("app");
  if (!D || !root) return;

  var state = {
    screen: "home",
    stage: 1,
    radar: 0,
    quiet: false,
    voice: "female-soft",
    trapCity: "Дубай",
    trapFrom: "2027-01-08",
    trapTo: "2027-01-17",
    trapsShown: false,
    trapError: "",
    sosOpen: false,
    sosId: null,
    sosDone: {},
    phrase: "reception",
    place: "cafe",
    walletTab: "timeline",
    walletEvent: 0,
    walletDoc: "Страховка",
    soloOn: false,
    evening: false,
    safetyView: "menu",
    callLang: "ru",
    callVoice: "calm",
    callStage: "incoming",
    callLine: 0,
    dropTaps: 0,
    recording: false,
    recordAsk: false,
    more: false
  };

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }
  function go(screen, silent) {
    state.screen = screen;
    state.more = false;
    if (screen !== "sos") { state.sosOpen = false; state.sosId = null; }
    if (screen !== "safety" && screen !== "fakecall") state.safetyView = "menu";
    if (screen === "fakecall") { state.screen = "safety"; state.safetyView = "call"; state.callStage = "incoming"; state.callLine = 0; }
    render();
    var phone = document.getElementById("demo");
    if (!silent && phone && window.matchMedia("(max-width: 979px)").matches) phone.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  window.lookaGo = go;

  function btn(label, action, cls) {
    return '<button type="button" class="' + (cls || "btn") + '" data-act="' + action + '">' + label + "</button>";
  }
  function card(html, action) {
    if (action) return '<button type="button" class="card card-btn" data-act="' + action + '">' + html + "</button>";
    return '<div class="card">' + html + "</div>";
  }
  function switchRow(label, detail, key) {
    var on = !!state[key];
    return '<div class="switch"><div><div class="strong">' + label + '</div><p class="muted">' + detail + '</p></div>' +
      '<button type="button" role="switch" aria-checked="' + on + '" data-act="toggle:' + key + '"><i></i></button></div>';
  }

  function emergencyCard() {
    var e = D.emergency;
    return card('<div class="strong">Экстренные номера в ОАЭ</div>' +
      '<div class="grid-2" style="margin-top:8px">' +
      '<a class="btn btn-danger btn-block" href="tel:' + e.police + '">999 · полиция</a>' +
      '<a class="btn btn-block" href="tel:' + e.ambulance + '">998 · скорая</a></div>' +
      '<p class="line">Генконсульство России в Дубае: ' + e.consulate + "</p>" +
      '<p class="line">Экстренная связь для граждан России: ' + e.consulateEmergency + "</p>" +
      '<p class="muted">Приложение или Капля не звонят в полицию сами. Звонок подтверждаешь ты.</p>');
  }

  function locationCard() {
    return '<div class="coords"><p class="muted">Где ты сейчас · пример для демонстрации</p>' +
      '<div class="addr">' + esc(D.hotel.address) + "</div>" +
      '<div class="xy">' + esc(D.hotel.coords) + "</div>" +
      '<p class="muted">' + esc(D.hotel.coordsNote) + ". Прочитай этот адрес и координаты диспетчеру.</p></div>";
  }

  function policeTips() {
    return card('<div class="strong">Официальное приложение Dubai Police</div>' +
      '<p class="line">В приложении полиции Дубая есть функция SOS «Protect Child and Woman». Её отправляет сам человек: открывает приложение и сдвигает кнопку SOS.</p>' +
      '<p class="muted">Looka не может автоматически вызвать полицию ОАЭ или передать ей сообщение.</p>' +
      '<a class="btn btn-block" href="https://www.dubaipolice.gov.ae/" target="_blank" rel="noopener">Открыть сайт Dubai Police</a>');
  }

  function recordingCard() {
    return card(switchRow("Аудиозапись", state.recording ? "В демонстрации запись отмечена включённой. Микрофон не работает." : "Выключена по умолчанию. Никуда не отправляется.", "recording") +
      (state.recordAsk && !state.recording ?
        '<p class="line">В ОАЭ запись людей без согласия может быть ограничена законом. Включай только если понимаешь риск. Запись останется на этом телефоне.</p>' +
        '<div class="row" style="margin-top:8px">' + btn("Понимаю, включить", "record:on", "btn") + btn("Не включать", "record:off", "btn") + "</div>" : ""));
  }

  function home() {
    var t = D.timeline;
    var n = D.nearby;
    var html = '<p class="muted">Дубай · Марина · демонстрация</p><h2 class="screen-title">Пульт поездки</h2>' +
      '<p class="muted">' + D.demoNote + "</p>" +
      card(switchRow("Тихий режим", state.quiet ? "Капля молчит и отвечает только на вопросы." : "Капля присылает только важные уведомления.", "quiet")) +
      card('<div class="strong">Моя поездка · 8–17 января</div><div class="grid-4" style="margin-top:10px">' +
        t.map(function (x, i) {
          return '<button type="button" class="stage" data-act="stage:' + i + '" aria-pressed="' + (state.stage === i) + '"><div>' + x.icon + '</div><div class="nm">' + x.name + '</div><div class="wh">' + (i < state.stage ? "готово" : i === state.stage ? "сейчас" : x.when) + "</div></button>";
        }).join("") + "</div><p class=\"line\">" + t[state.stage].detail + "</p>") +
      '<div class="sos-orb"><button type="button" data-act="go:sos"><small>SOS</small>Капля, помоги</button></div>' +
      card('<div class="strong">Ловушки рядом</div><p class="muted">пример рядом с тобой</p>' +
        n.map(function (x, i) {
          return '<button type="button" class="card-btn" data-act="radar:' + i + '" style="display:block;width:100%;text-align:left;background:' + (state.radar === i ? "rgba(255,255,255,.95)" : "transparent") + ';border:0;border-radius:10px;padding:6px 4px;font:inherit;color:inherit">' + (i + 1) + ". " + x.icon + " " + x.title + " · " + x.where + "</button>";
        }).join("") + '<p class="line">' + n[state.radar].tip + "</p>" + btn("Все 17 ловушек Дубая", "go:traps", "btn btn-block")) +
      '<div class="grid-3">' +
      card('<div style="text-align:center"><div>💬</div><div class="strong">Фразы</div></div>', "go:phrases") +
      card('<div style="text-align:center"><div>🔍</div><div class="strong">Минусы</div></div>', "go:place") +
      card('<div style="text-align:center"><div>👛</div><div class="strong">Кошелёк</div></div>', "go:wallet") +
      "</div>" +
      btn("Еду одна", "go:solo", "btn btn-block") +
      btn("Настройки Капли", "go:settings", "btn btn-block");
    return html;
  }

  function traps() {
    var html = '<h2 class="screen-title">Ловушки города заранее</h2><p class="muted">До вылета: где туристы чаще всего переплачивают. Это типичные ситуации, а не обвинение каждого продавца.</p>' +
      card('<label class="strong">Город<input id="trapCity" type="text" value="' + esc(state.trapCity) + '"></label>' +
        '<div class="grid-2" style="margin-top:8px"><label>Начало<input id="trapFrom" type="date" value="' + state.trapFrom + '"></label>' +
        '<label>Конец<input id="trapTo" type="date" value="' + state.trapTo + '"></label></div>' +
        '<div style="height:10px"></div>' + btn("Показать ловушки", "traps:show", "btn-primary btn-block"));
    if (state.trapError) html += '<p class="muted">' + esc(state.trapError) + "</p>";
    if (state.trapsShown) {
      var dubai = /^(дубай|dubai)$/i.test(state.trapCity.trim());
      if (!dubai) {
        html += card('<p class="line">В демонстрации собраны ловушки Дубая.</p>' + btn("Открыть пример Дубая", "traps:dubai", "btn btn-block"));
      } else {
        var save = D.savings.reduce(function (a, x) { return a + x.aed; }, 0);
        html += card('<div class="screen-title">' + D.traps.length + ' ловушек Дубая</div><p class="muted">' + state.trapFrom.split("-").reverse().join(".") + " — " + state.trapTo.split("-").reverse().join(".") + '</p><p class="line">Можно сэкономить примерно</p><div class="screen-title">' + save + ' дирхам</div><p class="muted">Примерная оценка, не обещание.</p>');
        html += '<p class="muted">Первые три карточки бесплатные.</p>';
        D.traps.forEach(function (t, i) {
          if (i < 3) {
            html += card('<p class="muted">' + (i + 1) + " · Бесплатно · " + t.area + '</p><div class="strong">' + t.icon + " " + t.title + '</div><p class="line">' + t.what + '</p><p class="line"><b>Как избежать:</b> ' + t.avoid + '</p><a href="' + t.source + '" target="_blank" rel="noopener">Источник</a>');
          } else {
            html += card('<div class="row" style="justify-content:space-between"><span>🔒 Ловушка № ' + (i + 1) + '</span><span class="muted">В полном путеводителе</span></div>');
          }
        });
        html += card('<div class="strong">Полный путеводитель · скоро</div><p class="line">Доступ на поездку 299–490 ₽. Сейчас продажи нет.</p>');
      }
    }
    return html;
  }

  function sos() {
    if (!state.sosOpen) {
      return '<h2 class="screen-title">Что случилось?</h2><p class="muted">Капля поможет шаг за шагом. Шуток на этом экране нет.</p>' +
        '<div class="sos-orb"><button type="button" data-act="sos:open"><small>SOS</small>Капля, помоги</button></div>' +
        btn("Еду одна: полиция и имитация звонка", "go:safety", "btn btn-block") +
        '<p class="muted">Демонстрация не звонит сама, не записывает голос и ничего не отправляет.</p>' + emergencyCard();
    }
    if (!state.sosId) {
      return '<h2 class="screen-title">Я рядом. Расскажи, что случилось</h2>' +
        btn("Связь с полицией — 999", "go:safety", "btn-primary btn-block") +
        D.sos.map(function (x) { return card('<div class="strong">' + x.icon + " " + x.title + "</div>", "sos:" + x.id); }).join("") +
        emergencyCard();
    }
    var c = D.sos.filter(function (x) { return x.id === state.sosId; })[0];
    var html = btn("← Другая ситуация", "sos:reset", "btn") +
      '<h2 class="screen-title">' + c.icon + " " + c.title + "</h2>" +
      card('<p class="muted">Капля · спокойный режим</p><p class="line">' + c.intro + "</p>");
    if (c.id === "sick" || c.id === "harass") html += locationCard() + emergencyCard();
    html += card('<div class="strong">Что делать</div>' + c.steps.map(function (s, i) {
      var k = c.id + i;
      return '<button type="button" data-act="done:' + k + '" style="display:flex;gap:8px;width:100%;text-align:left;font:inherit;background:transparent;border:0;padding:7px 0;color:inherit"><span>' + (state.sosDone[k] ? "✓" : i + 1) + ".</span><span>" + s + "</span></button>";
    }).join(""));
    html += card('<div class="strong">Что сказать</div><p class="line">' + c.ru + '</p><p class="line"><b>' + c.en + '</b></p><p class="muted">Произношение: ' + c.say + '</p><p class="line" dir="rtl">' + c.ar + '</p><p class="muted">По-арабски: ' + c.arSay + "</p>");
    if (!(c.id === "sick" || c.id === "harass")) html += emergencyCard();
    html += '<p class="muted">Ситуации на этом экране — примеры.</p>';
    return html;
  }

  function phrases() {
    var keys = Object.keys(D.phrases);
    var p = D.phrases[state.phrase];
    return '<h2 class="screen-title">Что сказать</h2><p class="muted">Фразы сохраняются для работы без интернета. В Дубае чаще всего достаточно английского.</p>' +
      '<div class="row">' + keys.map(function (k) { return btn(D.phrases[k].label, "phrase:" + k, state.phrase === k ? "btn-primary" : "btn"); }).join("") + "</div>" +
      p.items.map(function (x) {
        return card('<div class="strong">' + x.ru + '</div><p class="line"><b>' + x.en + '</b></p><p class="muted">Произношение: ' + x.say + '</p><p class="line" dir="rtl">' + x.ar + '</p><p class="muted">По-арабски: ' + x.arSay + "</p>");
      }).join("") +
      card('<div class="strong">Как не попасться</div><p class="line">' + p.tip + "</p>");
  }

  function place() {
    var ids = Object.keys(D.places);
    var p = D.places[state.place];
    return '<div class="row">' + ids.map(function (id) { return btn(D.places[id].emoji + " " + (id === "cafe" ? "Кафе" : id === "hotel" ? "Отель" : id === "marina" ? "Марина" : id === "shawarma" ? "Шаурма" : "Пляж"), "place:" + id, state.place === id ? "btn-primary" : "btn"); }).join("") + "</div>" +
      '<p class="muted">' + p.kind + '</p><h2 class="screen-title">' + p.emoji + " " + p.name + '</h2><p class="line">' + p.desc + "</p>" +
      card('<div class="strong">За что любим</div>' + p.pros.map(function (x) { return '<p class="line">+ ' + x + "</p>"; }).join("")) +
      card('<div class="strong">Честные минусы</div>' + p.cons.map(function (x) { return '<p class="line">− ' + x + "</p>"; }).join("")) +
      '<p class="muted">В демонстрации отзывы и цены вымышлены, если место помечено как пример.</p>' +
      card('<div class="strong">' + p.price + '</div><p class="line">Капля: ' + p.verdict + "</p>");
  }

  function wallet() {
    var w = D.wallet;
    var html = '<h2 class="screen-title">Кошелёк поездки</h2><p class="muted">Дубай · 8–17 января 2027 · все данные вымышлены</p>' +
      '<div class="row">' + [["timeline", "План"], ["docs", "Документы"], ["transfer", "Трансфер"]].map(function (x) {
        return btn(x[1], "wallet:" + x[0], state.walletTab === x[0] ? "btn-primary" : "btn");
      }).join("") + "</div>";
    if (state.walletTab === "timeline") {
      html += w.events.map(function (e, i) {
        return card('<p class="muted">' + e.time + '</p><div class="strong">' + e.title + '</div><p class="line">' + e.detail + "</p>", "wevent:" + i);
      }).join("");
      html += card('<div class="strong">Сейчас пригодится: ' + w.events[state.walletEvent].doc + '</div><p class="line" style="white-space:pre-line">' + w.events[state.walletEvent].text + "</p>");
    } else if (state.walletTab === "docs") {
      html += '<div class="row">' + Object.keys(w.docs).map(function (d) { return btn(d, "wdoc:" + d, state.walletDoc === d ? "btn-primary" : "btn"); }).join("") + "</div>";
      html += card('<div class="strong">' + state.walletDoc + '</div><p class="line" style="white-space:pre-line">' + w.docs[state.walletDoc] + "</p>");
    } else {
      html += card('<div class="strong">Что в ваучере · пример</div><p class="line">Встреча в зале прилёта после таможни, табличка «DEMO GUEST».</p><p class="line">Если водителя нет: не уходи с первым, кто предложит машину. Напиши компании по контакту из ваучера.</p><p class="line">Hi, I have a transfer booking. I\'m in the arrivals hall.</p><p class="muted">Хай, ай хэв э трансфер букинг. Айм ин зе эрайвалс холл.</p>');
    }
    return html;
  }

  function solo() {
    return '<h2 class="screen-title">Еду одна</h2><p class="muted">Спокойный режим. Геопозиция никому не передаётся.</p>' +
      card(switchRow("Режим «Еду одна»", state.soloOn ? "Включён в демонстрации." : "Можно включить одним нажатием.", "soloOn")) +
      card(switchRow("Вечернее «как ты?»", "Только если ты сама включишь. Ответ видишь только ты. Если не ответишь, никому ничего не отправляется.", "evening")) +
      D.soloTips.map(function (t) { return card('<div class="strong">' + t.title + '</div><p class="line">' + t.text + "</p>"); }).join("") +
      locationCard() +
      '<a class="btn btn-danger btn-block" href="tel:999">Позвонить 999 — подтверждаешь ты</a>' +
      policeTips() + recordingCard() +
      btn("Фейковый парень", "go:fakecall", "btn btn-block") +
      '<p class="muted">Ни одно приложение не может само вызвать полицию ОАЭ. Экстренный звонок всегда подтверждаешь ты.</p>';
  }

  function safety() {
    var html = '<p class="muted" style="text-align:center">Демонстрация. Настоящих звонков, звука и записи нет.</p>';
    if (state.safetyView === "menu") {
      html += '<h2 class="screen-title">Если вечером стало небезопасно</h2>' +
        card('<p class="line">Я рядом. Выбери, что поможет сейчас.</p><div style="height:8px"></div>' +
          btn("Позвонить в полицию — 999", "safety:police", "btn-primary btn-block") +
          '<div style="height:8px"></div>' + btn("Фейковый парень", "safety:call", "btn btn-block")) +
        '<button type="button" class="card card-btn" data-act="drop:tap" style="text-align:center"><div class="orb-mini" style="margin:0 auto"></div><p class="muted">Скрытый запуск: нажми на каплю три раза</p></button>' +
        card('<div class="strong">Язык и голос звонка</div><div class="row" style="margin-top:8px">' +
          btn("Русский", "clang:ru", state.callLang === "ru" ? "btn-primary" : "btn") +
          btn("English", "clang:en", state.callLang === "en" ? "btn-primary" : "btn") +
          btn("العربية", "clang:ar", state.callLang === "ar" ? "btn-primary" : "btn") + "</div>" +
          '<div class="row" style="margin-top:8px">' +
          btn("Спокойный мужской", "cvoice:calm", state.callVoice === "calm" ? "btn-primary" : "btn") +
          btn("Тёплый мужской", "cvoice:warm", state.callVoice === "warm" ? "btn-primary" : "btn") + "</div>" +
          '<p class="muted">Выбирается заранее, чтобы в тревожный момент хватило одного нажатия.</p>') +
        recordingCard();
    }
    if (state.safetyView === "police") {
      html += '<h2 class="screen-title">Связь с полицией</h2>' + locationCard() +
        '<a class="btn btn-danger btn-block" href="tel:999">Открыть звонок 999</a>' +
        '<p class="muted">Звонок подтверждаешь ты. Looka не вызывает полицию автоматически.</p>' +
        card('<div class="strong">Скажи или покажи диспетчеру</div><p class="line">I need the police. Someone is following me.</p><p class="muted">Ай нид зе полис. Самуан из фолоуинг ми. — Мне нужна полиция. Кто-то идёт за мной.</p><p class="line">Please send help to my location.</p><p class="muted">Плиз сенд хэлп ту май лоукейшн. — Пожалуйста, пришлите помощь туда, где я нахожусь.</p>') +
        policeTips() + '<p class="line">Скорая помощь — 998.</p>' + btn("← Назад", "safety:menu", "btn btn-block");
    }
    if (state.safetyView === "call") {
      var lines = D.fakeCall[state.callLang];
      var line = lines[state.callLine];
      var text = typeof line === "string" ? line : line.t;
      var pron = typeof line === "string" ? "" : line.p;
      html += '<div class="call-screen"><p class="muted">' + (state.callStage === "incoming" ? "Входящий звонок" : "Идёт разговор · демонстрация") + '</p><div class="call-avatar">☎</div><div class="screen-title">Алекс</div><p class="muted">' + (state.callLang === "ru" ? "Русский" : state.callLang === "en" ? "English" : "العربية") + " · " + (state.callVoice === "calm" ? "спокойный мужской голос" : "тёплый мужской голос") + "</p></div>" +
        '<div class="row">' + btn("Русский", "clang:ru", state.callLang === "ru" ? "btn-primary" : "btn") + btn("English", "clang:en", state.callLang === "en" ? "btn-primary" : "btn") + btn("العربية", "clang:ar", state.callLang === "ar" ? "btn-primary" : "btn") + "</div>";
      if (state.callStage === "incoming") html += btn("Ответить", "call:talk", "btn-primary btn-block");
      else html += card('<p class="muted">Реплика ' + (state.callLine + 1) + " из " + lines.length + '</p><p class="line" dir="' + (state.callLang === "ar" ? "rtl" : "ltr") + '"><b>' + text + "</b></p>" + (pron ? '<p class="muted">' + pron + "</p>" : "")) + btn("Следующая реплика", "call:next", "btn btn-block");
      html += btn("Завершить", "safety:menu", "btn btn-block") +
        '<a class="btn btn-danger btn-block" href="tel:999">Позвонить в полицию — 999</a>';
    }
    return html;
  }

  function voice() {
    var selected = D.voices.filter(function (v) { return v.id === state.voice; })[0] || D.voices[0];
    return '<div style="text-align:center"><h2 class="screen-title">Я Капля</h2><p class="muted">Пример голосового ответа. Звук в демо не воспроизводится.</p></div>' +
      '<div class="sos-orb"><button type="button" data-act="go:settings" aria-label="Выбрать голос"><small>голос</small>Капля</button></div>' +
      card('<p class="muted">Ты</p><p class="line">Слушай, я только прилетела. Что сделать сначала?</p>') +
      card('<p class="muted">Капля · ' + selected.label + '</p><p class="line">С добрым прибытием. Сначала связь и немного денег на такси. Остальное поменяем в городе, там курс обычно лучше.</p>') +
      btn("Выбрать голос", "go:settings", "btn btn-block");
  }

  function settings() {
    var selected = D.voices.filter(function (v) { return v.id === state.voice; })[0] || D.voices[0];
    return '<h2 class="screen-title">Настройки Капли</h2>' +
      card(switchRow("Тихий режим", "Капля отвечает, когда ты её позовёшь.", "quiet")) +
      card('<div class="strong">Чьим голосом говорить</div>' +
        ["Женский", "Мужской"].map(function (g) {
          return '<p class="muted" style="margin-top:8px">' + g + ' голос</p><div class="row">' +
            D.voices.filter(function (v) { return v.group === g; }).map(function (v) {
              return btn(v.label, "voice:" + v.id, state.voice === v.id ? "btn-primary" : "btn");
            }).join("") + "</div>";
        }).join("") + '<p class="line">Капля: ' + selected.sample + '</p><p class="muted">В демонстрации звук не воспроизводится.</p>') +
      card('<div class="strong">Это твоя личная поездка</div><p class="line">Никто не видит, где ты находишься. Геопозицию можно отправить только вручную, и в этой демонстрации отправка не выполняется.</p>');
  }

  function more() {
    return '<h2 class="screen-title">Ещё</h2><div class="grid-2">' +
      [["traps", "Ловушки"], ["place", "Честные минусы"], ["wallet", "Кошелёк"], ["solo", "Еду одна"], ["safety", "Вечерняя защита"], ["settings", "Настройки"], ["phrases", "Фразы"], ["sos", "Капля, помоги"]].map(function (x) {
        return btn(x[1], "go:" + x[0], "btn");
      }).join("") + "</div>";
  }

  function view() {
    if (state.screen === "home") return home();
    if (state.screen === "traps") return traps();
    if (state.screen === "sos") return sos();
    if (state.screen === "phrases") return phrases();
    if (state.screen === "place") return place();
    if (state.screen === "wallet") return wallet();
    if (state.screen === "solo") return solo();
    if (state.screen === "safety") return safety();
    if (state.screen === "voice") return voice();
    if (state.screen === "settings") return settings();
    if (state.screen === "more") return more();
    return home();
  }

  function navId() {
    if (state.screen === "home") return "home";
    if (state.screen === "phrases") return "phrases";
    if (state.screen === "sos" || state.screen === "safety") return "sos";
    if (state.screen === "wallet") return "wallet";
    return "more";
  }

  function render() {
    root.innerHTML = view();
    document.querySelectorAll(".nav-btn").forEach(function (b) {
      b.setAttribute("aria-current", b.getAttribute("data-nav") === navId() ? "page" : "false");
    });
  }

  root.addEventListener("click", function (e) {
    var t = e.target.closest("[data-act]");
    if (!t) return;
    var a = t.getAttribute("data-act");
    var p = a.split(":");
    if (p[0] === "go") return go(p[1]);
    if (p[0] === "stage") { state.stage = +p[1]; return render(); }
    if (p[0] === "radar") { state.radar = +p[1]; return render(); }
    if (p[0] === "toggle") {
      if (p[1] === "recording") {
        if (state.recording) { state.recording = false; state.recordAsk = false; }
        else state.recordAsk = true;
      } else state[p[1]] = !state[p[1]];
      return render();
    }
    if (a === "record:on") { state.recording = true; state.recordAsk = false; return render(); }
    if (a === "record:off") { state.recordAsk = false; return render(); }
    if (a === "traps:show") {
      var city = document.getElementById("trapCity");
      var from = document.getElementById("trapFrom");
      var to = document.getElementById("trapTo");
      state.trapCity = city ? city.value : state.trapCity;
      state.trapFrom = from ? from.value : state.trapFrom;
      state.trapTo = to ? to.value : state.trapTo;
      if (!state.trapCity.trim()) { state.trapError = "Напиши, в какой город едешь."; state.trapsShown = false; }
      else if (!state.trapFrom || !state.trapTo || state.trapTo < state.trapFrom) { state.trapError = "Проверь даты: окончание поездки не может быть раньше начала."; state.trapsShown = false; }
      else { state.trapError = ""; state.trapsShown = true; }
      return render();
    }
    if (a === "traps:dubai") { state.trapCity = "Дубай"; state.trapsShown = true; return render(); }
    if (a === "sos:open") { state.sosOpen = true; return render(); }
    if (a === "sos:reset") { state.sosId = null; return render(); }
    if (p[0] === "sos") { state.sosOpen = true; state.sosId = p[1]; state.sosDone = {}; return render(); }
    if (p[0] === "done") { state.sosDone[p[1]] = !state.sosDone[p[1]]; return render(); }
    if (p[0] === "phrase") { state.phrase = p[1]; return render(); }
    if (p[0] === "place") { state.place = p[1]; return render(); }
    if (p[0] === "wallet") { state.walletTab = p[1]; return render(); }
    if (p[0] === "wevent") { state.walletEvent = +p[1]; return render(); }
    if (p[0] === "wdoc") { state.walletDoc = a.slice(a.indexOf(":") + 1); return render(); }
    if (a === "safety:police") { state.safetyView = "police"; return render(); }
    if (a === "safety:call") { state.safetyView = "call"; state.callStage = "incoming"; state.callLine = 0; return render(); }
    if (a === "safety:menu") { state.safetyView = "menu"; return render(); }
    if (p[0] === "clang") { state.callLang = p[1]; return render(); }
    if (p[0] === "cvoice") { state.callVoice = p[1]; return render(); }
    if (a === "call:talk") { state.callStage = "talking"; return render(); }
    if (a === "call:next") {
      state.callLine = (state.callLine + 1) % D.fakeCall[state.callLang].length;
      return render();
    }
    if (a === "drop:tap") {
      state.dropTaps += 1;
      if (state.dropTaps >= 3) { state.dropTaps = 0; state.safetyView = "call"; state.callStage = "incoming"; }
      return render();
    }
  });

  document.querySelectorAll(".nav-btn").forEach(function (b) {
    b.addEventListener("click", function () { go(b.getAttribute("data-nav")); });
  });

  render();
})();
