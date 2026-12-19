"use strict";
(() => {
  const { characters, items, news, encounters, watchReturn, endings, story, openingOffer } = PawnData;
  const paths={
    book:'<path d="M3 4q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 5v15"/>',
    gallery:'<rect x="6" y="5" width="13" height="16" rx="1.5"/><path d="m4 17-2-14 13-2m-2 8 3 4-3 4-3-4z"/>',
    help:'<circle cx="12" cy="12" r="9"/><path d="M9.4 9a2.7 2.7 0 0 1 5.3 0c0 2-2.7 2.1-2.7 4.3M12 16.5h.01"/>',
    sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
    mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
    shop:'<path d="m3 10 2-6h14l2 6q-2 4-5 1-2 3-4 0-2 3-4 0-3 3-5-1zM5 13v7h14v-7M9 20v-5h5v5"/>',
    key:'<circle cx="8" cy="8" r="4.6"/><path d="m11.5 11.5 9 9m-6-6 3-3m0 6 3-3"/>',
    arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
    chevron:'<path d="m9 5 7 7-7 7"/>',
    trophy:'<path d="M7 3h10v5a5 5 0 0 1-10 0zM7 5H3v2a5 5 0 0 0 5 5m9-7h4v2a5 5 0 0 1-5 5m-4 1v6m-5 2h10"/>',
    gem:'<path d="m2 9 5-6h10l5 6-10 12zM2 9h20M7 3l5 18 5-18"/>',
    star:'<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>',
    moon:'<path d="M18 17A8 8 0 0 1 8 5a8.4 8.4 0 1 0 10 12z"/>',
    menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
    lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
    close:'<path d="m5 5 14 14M19 5 5 19"/>',
    coin:'<circle cx="12" cy="12" r="9"/><path d="m12 7 3 5-3 5-3-5z"/>',
    lens:'<circle cx="10" cy="10" r="6"/><path d="m14.5 14.5 6 6"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2"/>'
  };
  const icon=n=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+paths[n]+'</svg>';
  const compass='<svg class="sigil" viewBox="0 0 56 56" fill="none" stroke="currentColor" aria-hidden="true"><circle cx="28" cy="28" r="17"/><circle cx="28" cy="28" r="20" stroke-dasharray="19 3 1 3"/><path d="m28 1 4 20 13-10-10 13 20 4-20 4 10 13-13-10-4 20-4-20-13 10 10-13-20-4 20-4-10-13 13 10z"/><path d="m28 7 3 18 18 3-18 3-3 18-3-18-18-3 18-3z" fill="currentColor"/><circle cx="28" cy="28" r="3.5" fill="#261e18"/></svg>';
  Object.assign(paths, {
    heart: '<path d="M12 20S2 14 2 8.5C2 3 9 2 12 7c3-5 10-4 10 1.5C22 14 12 20 12 20Z"/>',
    chat: '<path d="M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 12h6"/>',
    scale: '<path d="M12 3v17M5 21h14M3 7l18-2M6 7l-4 8h8zm12-2-4 8h8z"/>',
    fire: '<path d="M13 2c2 7-4 7-2 11 2-1 4-3 4-6 7 6 7 14-3 15-9-1-11-8-4-15 0 5 1 5 2 5-1-4 4-6 3-10z"/>',
    bolt: '<path d="m14 2-11 12h8l-1 8L21 9h-8z"/>'
  });
  const $ = selector => document.querySelector(selector);
  const game = $("#game"), hud = $("#hud"), actor = $("#actor"), panel = $("#panel"), modal = $("#modal");
  const money = number => number.toLocaleString("zh-TW") + "G";
  const signed = number => (number >= 0 ? "+" : "−") + money(Math.abs(number));
  const saveKey = "starlight.ledger.v2", archiveKey = "starlight.archive.v1";
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }
  const phases = ["intro","morning","arrival","report","bargain","result","reveal","night","collection","ending"];
  const between = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
  function validSave(s) {
    if (!s || s.version !== 2 || !phases.includes(s.phase) || !between(s.day,1,7) ||
        !between(s.index,0,2) || !between(s.beat,0,1) || !Number.isSafeInteger(s.gold) ||
        !Number.isSafeInteger(s.fees) || !Array.isArray(s.bought) || s.bought.length > 3 ||
        !s.bought.every(b => b && between(b.index,0,2) && Number.isSafeInteger(b.price) && Number.isSafeInteger(b.sale))) return false;
    if (s.phase === "ending") return Object.hasOwn(endings,s.ending);
    if (["arrival","report","bargain","result","reveal"].includes(s.phase)) {
      const t = s.trade;
      return t && between(t.ask,1,5000) && between(t.round,0,3) && between(t.patience,0,100) && between(t.level,0,3);
    }
    return true;
  }
  let saved = read(saveKey), state = null, storageOK = true;
  if (!validSave(saved)) saved = null;
  const history = read(archiveKey);
  const archive = {
    best: Number.isSafeInteger(history?.best) ? history.best : 0,
    unlocked: Object.keys(endings).filter(id => Array.isArray(history?.unlocked) && history.unlocked.includes(id))
  };
  function save() {
    saved = JSON.parse(JSON.stringify(state));
    storageOK = write(saveKey,state);
  }
  function newRun() {
    state = { version:2, day:1, index:0, beat:0, phase:"intro", gold:1500, fees:0, bought:[], hasWatch:false, trade:null };
  }
  function lotAt(index, returning = false) { return returning ? watchReturn : encounters[state.day - 1][index]; }
  function lot() { return lotAt(state.index,state.trade.returning); }
  function beginTrade() {
    const returning = state.day === 6 && state.index === 1 && !state.hasWatch;
    state.trade = { returning, ask:lotAt(state.index,returning).ask, round:0, level:0, patience:100, used:false, accepted:false };
    state.phase = "arrival";
  }
  function resale(l) {
    const [tag,bonus] = news[state.day-1];
    return l.item === "watch" ? 0 : Math.round(l.value * (tag === l.tag ? 1 + bonus / 100 : 1));
  }
  function appraise(level) {
    const fee = [0,0,80,180][level];
    if ((fee > 0 && state.gold < fee) || state.trade.level >= level) return;
    state.gold -= fee;
    state.fees += fee;
    state.trade.level = level;
    state.phase = "report";
    PawnAudio.play(["","page","lens","arcane"][level]);
  }
  function appraisal() {
    const l = lot(), level = state.trade.level;
    if (l.item === "watch") return level === 1 ? l.hint : l.detail;
    if (level === 1) {
      const range = [.6,1.6].map(f => (Math.round(l.value * f / 10) * 10).toLocaleString("zh-TW")).join("～");
      return l.hint + "粗估 " + range + "G。";
    }
    const price = level === 2 ? "約值 " + money(Math.round(l.value / 50) * 50) : "市價 " + money(l.value);
    return l.detail.slice(0,-1) + "，" + price + "。";
  }
  function appraisalSlip() {
    const l = lot(), level = state.trade.level;
    if (l.item === "watch") return '<div class="appraisal-slip">'+icon("key")+'<small>留店保管</small><strong>不可轉賣</strong></div>';
    const [tag,bonus] = news[state.day-1];
    const rate = l.tag === tag ? 1 + bonus / 100 : 1;
    const exact = level === 3;
    const factors = level === 1 ? [.6,1.6] : [.9,1.12];
    const estimate = exact ? money(resale(l)) : factors.map(f => Math.round(l.value*f*rate/10)*10).map(n=>n.toLocaleString("zh-TW")).join("～")+"G";
    return `<div class="appraisal-slip">${icon("scale")}<div><small>${exact ? "今晚賣價" : "今晚預估賣價"}</small><strong>${estimate}</strong></div>${rate>1 ? `<span>${tag}行情 <b>+${bonus}%</b></span>` : ""}</div>`;
  }
  function specialReady() { return state.trade.level >= 2 && lot().flaw && !state.trade.used; }
  function offer(kind) {
    const ask = state.trade.ask;
    if (kind === "special") return Math.max(lot().floor, Math.round(ask * .69));
    return Math.round(ask * (kind === "gentle" ? .85 : .70));
  }
  function haggle(kind) {
    const t = state.trade, floor = lot().floor, bid = offer(kind);
    if (t.round >= 3 || (kind === "special" && !specialReady())) return;
    if (kind === "special") t.used = true;
    t.accepted = bid >= floor;
    t.round++;
    const loss = {gentle:16,hard:34,special:7}[kind];
    t.patience = Math.max(0,t.patience - loss - (t.accepted ? 0 : 12));
    if (t.patience === 0) return endTrade("angry");
    t.ask = t.accepted ? bid : Math.min(t.ask,Math.ceil(floor + (t.ask - floor) / 4));
    PawnAudio.play(t.accepted ? "coin" : "page");
  }
  function endTrade(outcome) {
    const t = state.trade;
    if (outcome === "bought") {
      if (state.gold < t.ask) return;
      state.gold -= t.ask;
      state.bought.push({ index:state.index, returning:t.returning, price:t.ask, sale:resale(lot()) });
      if (lot().item === "watch") state.hasWatch = true;
    }
    t.outcome = outcome;
    state.phase = "result";
    PawnAudio.play({bought:"deal",angry:"angry",declined:"decline"}[outcome]);
    PawnAudio.play("stamp");
  }
  function nextCustomer() {
    if (state.index < 2) { state.index++; beginTrade(); }
    else {
      state.gold += state.bought.reduce((sum,b) => sum + b.sale,0) - 150;
      state.phase = "night";
      PawnAudio.play("coin");
    }
  }
  function collect() {
    const id = state.gold < 10000 ? "lost" : state.hasWatch ? "heir" : state.gold >= 18000 ? "rich" : "safe";
    state.ending = id;
    state.phase = "ending";
    state.beat = 0;
    archive.best = Math.max(archive.best,state.gold);
    if (!archive.unlocked.includes(id)) archive.unlocked.push(id);
    write(archiveKey,archive);
    PawnAudio.play(id === "lost" ? "defeat" : "victory");
  }

  function button(action,label,symbol = "arrow",extra = "",cls = "",disabled = false) {
    return `<button type="button" class="choice ${cls}" data-act="${action}" ${disabled ? "disabled" : ""}>${icon(symbol)}<span>${label}</span><b>${extra || icon("chevron")}</b></button>`;
  }
  function tool(action,label,symbol) {
    return `<button class="tool" data-act="${action}" aria-label="${label}" title="${label}">${icon(symbol)}</button>`;
  }
  function sound() {
    return tool("sound",PawnAudio.muted ? "開啟聲音" : "靜音",PawnAudio.muted ? "mute" : "sound");
  }
  function header() {
    const night = game.classList.contains("night");
    hud.innerHTML = !state
      ? `<div class="title-place">${icon("shop")} 當鋪大廳</div><div class="tools">${sound()}${tool("guide","遊戲指南","book")}</div>`
      : `<div class="day">${icon(night ? "moon" : "sun")} 第 ${state.day}/7 天</div><div class="cash">${icon("coin")}<strong>${money(state.gold)}</strong><small> / 10,000G</small></div><button class="market" data-act="market">${news[state.day-1][0]}+${news[state.day-1][1]}%</button><div class="tools">${sound()}${tool("menu","營業選單","menu")}</div>`;
  }
  let timer = 0, line = "";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  function revealLine() {
    clearInterval(timer);
    timer = 0;
    const el = $("#line");
    if (el) {
      if (state?.phase === "report") {
        const end = line.indexOf("。") + 1;
        const clue = document.createElement("mark");
        clue.textContent = line.slice(0,end);
        el.replaceChildren(clue,line.slice(end));
      } else el.textContent = line;
    }
    panel.classList.remove("typing");
    const choices = panel.querySelector(".choices");
    if (choices) choices.inert = false;
  }
  function typeLine(text) {
    line = text;
    const el = $("#line");
    if (reduce.matches) { revealLine(); return; }
    const letters = Array.from(text);
    let i = 0;
    panel.classList.add("typing");
    panel.querySelector(".choices").inert = true;
    timer = setInterval(() => {
      el.textContent = letters.slice(0,++i).join("");
      if (i >= letters.length) revealLine();
    },24);
  }
  reduce.addEventListener("change",() => { if (reduce.matches && timer) revealLine(); });
  actor.addEventListener("load", () => {
    if (!reduce.matches) actor.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease" });
  });
  function portrait(who) {
    if (actor.dataset.who === who) return;
    actor.dataset.who = who;
    actor.src = characters[who].image;
    actor.alt = characters[who].name;
  }
  function title() {
    portrait("keeper");
    panel.innerHTML = `<div class="signature"><small>精靈助手</small><b>墨墨</b></div><div class="title-art">${compass}</div><div class="title-heading"><div class="wordmark"><i></i>STARLIGHT PAWNSHOP<i></i></div><h1>星塵當鋪</h1><p>七天，<b>10,000</b> 金幣。守住爺爺留下的店。</p></div><div class="title-actions">${saved ? button("continue","繼續營業","key","第 "+saved.day+" 天","gold") + button("start","開始營業","shop") : button("start","開始營業","key","","gold")}${button("gallery","結局圖鑑","gallery",archive.unlocked.length+" / 4")}</div><div class="best">${icon("trophy")}最高紀錄 <b>${money(archive.best)}</b></div>`;
  }
  function stageInfo(showPatience = true) {
    const t = state.trade, l = lot(), pct = t.patience;
    const patience = `<div class="patience">${icon("heart")}<span>耐心 <b>${pct}%</b></span><i><em style="width:${pct}%;background:${pct>65 ? "#accea1" : pct>30 ? "#e3b96b" : "#eb9391"}"></em></i></div>`;
    return (showPatience ? patience : "") + `<button class="relic" data-act="inspect" aria-label="放大查看${l.name}，開價 ${money(t.ask)}"><span class="relic-image"><img src="${items[l.item].image}" alt=""><span class="category">${l.tag}</span><i>${icon("lens")}</i></span><strong>${l.name}</strong><small>開價 <b>${money(t.ask)}</b></small></button>`;
  }
  function scene(who,context,text,buttons,body = "") {
    portrait(who);
    const c = characters[who];
    panel.innerHTML = `<div class="dialogue-body"><div class="speech" role="button" tabindex="0" aria-label="顯示整句"><div class="speaker"><strong>${c.name}</strong><span>${c.role}</span></div><span class="context">${context}</span><p id="line" aria-hidden="true"></p><span class="sr" role="status">${text}</span></div>${body}</div><div class="choices">${buttons}</div>`;
    typeLine(text);
  }
  const forward = (act,label = "下一句") => button(act,label,"chat","","gold");
  function settlement() {
    const rows = state.bought.map(b => {
      const l = lotAt(b.index,b.returning);
      return `<tr><th>${l.name}</th><td>${money(b.price)}</td><td>${l.item==="watch" ? "留店" : money(b.sale)}</td><td class="${b.sale>=b.price ? "gain" : "loss"}">${signed(b.sale-b.price)}</td></tr>`;
    }).join("");
    return `<div class="receipt"><table><thead><tr><th>今日收購</th><td>買入</td><td>賣出</td><td>賺賠</td></tr></thead><tbody>${rows || '<tr><th colspan="4">今天沒有收購</th></tr>'}</tbody></table><div class="totals"><span>鑑定 −${money(state.fees)}</span><span>店租 −150G</span><strong>結餘 <b>${money(state.gold)}</b></strong></div></div>`;
  }
  function encounterScene() {
    const t = state.trade, l = lot(), replies = characters[l.who].replies;
    const feeButton = (level, label, fee, symbol) => button("appraise-"+level,label,symbol,money(fee),level===1?"fav":"",fee>0 && state.gold<fee);
    const context = "來客 " + (state.index+1) + " / 3";
    if (state.phase === "arrival") {
      scene(l.who,context,l.speech + "開價 " + money(t.ask) + "。",
        feeButton(1,"免費瞄一眼",0,"lens")+feeButton(2,"叫墨墨細查",80,"book")+feeButton(3,"魔導驗真偽",180,"star")+button("negotiate","直接談價","chat","","quiet"));
    } else if (state.phase === "report") {
      scene("keeper","估價結果",appraisal(),forward("negotiate","開始談價")+
        (t.level===1 ? feeButton(3,"魔導驗真偽",180,"star") : ""),appraisalSlip());
    } else if (state.phase === "bargain") {
      const ask = money(t.ask);
      const text = t.round
        ? replies[t.accepted ? 0 : 1] + (t.round === 3 ? "最後出價 " : "就算 ") + ask + "。"
        : openingOffer[l.who](ask);
      const poor = state.gold < t.ask;
      let choices = button("buy",poor ? "金幣不足" : "收下", "coin",money(t.ask),"gold",poor);
      if (t.round < 3) {
        const special = specialReady();
        choices += button(special?"special":"gentle",special?"破綻壓價":"溫和砍價",special?"bolt":"scale",money(offer(special?"special":"gentle")));
        choices += button("hard","狠狠殺價","fire",money(offer("hard")));
      }
      scene(l.who,"談價 "+t.round+" / 3",text,choices+button("decline","婉拒收購","close","","quiet"));
    } else {
      const bought = t.outcome === "bought";
      if (bought) $("#stage-ui").insertAdjacentHTML("beforeend",'<div class="seal">成交！</div>');
      scene(l.who,context,replies[bought ? 3 : t.outcome === "angry" ? 2 : 4],forward("next-customer",bought && l.item === "watch" ? "打開懷錶" : state.index===2 ? "打烊算帳" : "下一位客人"));
    }
  }
  function render() {
    clearInterval(timer);
    timer = 0;
    panel.classList.remove("typing","deal-glow");
    const phase = state?.phase || "title";
    game.dataset.scene = phase;
    game.classList.toggle("night",["night","collection","ending"].includes(phase));
    header();
    const encounter = ["arrival","report","bargain","result"].includes(phase);
    $("#stage-ui").innerHTML = encounter ? stageInfo() : "";
    if (!state) return title();
    if (encounter) return encounterScene();
    switch (phase) {
      case "intro":
        scene(state.beat ? "guild" : "keeper","開店第一天",story.intro[state.beat],forward("advance"));
        break;
      case "morning": scene("keeper","今日行情",news[state.day-1][2],forward("open-shop","開門迎客！")); break;
      case "reveal":
        $("#stage-ui").innerHTML = stageInfo(false);
        scene(state.beat ? "keeper" : "shadow","星辰懷錶",story.reveal[state.beat],forward("advance",state.beat ? "把懷錶收好" : "下一句"));
        break;
      case "night":
        scene("keeper","打烊算帳",story.night[state.bought.length ? 0 : 1],forward("tomorrow",state.day===7 ? "見維多利亞" : "進入第 "+(state.day+1)+" 天"),settlement());
        break;
      case "collection":
        scene("guild","第七夜・收帳",story.collection[state.gold>=10000 ? 0 : 1],forward("collect"));
        break;
      case "ending": {
        const [type,name,who,lines] = endings[state.ending];
        $("#stage-ui").innerHTML = `<div class="ending-name"><small>${type}</small><h1>〈${name}〉</h1></div>`;
        scene(who,type,lines[state.beat],state.beat ? button("gallery","結局圖鑑","gallery","","gold")+button("title","回到大廳","shop") : forward("advance"));
        break;
      }
    }
  }

  function openModal(title,html) {
    modal.classList.remove("showcase");
    modal.innerHTML = `<div class="modal-head"><h2 id="modal-title">${title}</h2>${tool("close","關閉","close")}</div>${html}`;
    if (!modal.open) modal.showModal();
    modal.querySelector("button").focus({preventScroll:true});
  }
  function gallery() {
    openModal("結局圖鑑",`<p class="gallery-summary">已解鎖 ${archive.unlocked.length} / 4 <span>最高紀錄 ${money(archive.best)}</span></p>`+
      Object.entries(endings).map(([id,[type,name,who]]) => {
        const unlocked = archive.unlocked.includes(id);
        return `<button class="ending-card" data-act="ending-${id}" ${unlocked ? "" : "disabled"}><img src="${characters[who].image}" alt=""><span><small>${type}</small><strong>${name}</strong></span>${icon(unlocked ? "chevron" : "lock")}</button>`;
      }).join(""));
  }
  function utility(action) {
    switch (action) {
      case "sound": PawnAudio.toggle(); header(); hud.querySelector('[data-act="sound"]').focus({preventScroll:true}); break;
      case "close": modal.close(); break;
      case "market": openModal("今日行情",`<p>${news[state.day-1][2]}</p>`); break;
      case "inspect": {
        const l = lot(), item = items[l.item];
        const level = state.trade.level;
        const clues = level ? [l.hint.split("。")[0]] : [];
        if (level >= 2) clues.push(l.detail.split("。")[0],l.grade);
        openModal(l.name,`<div class="exhibit"><img class="inspect" src="${item.image}" alt="${l.name}"><span class="category">${l.tag}</span></div><div class="inspect-tag"><span>來客開價</span><b>${money(state.trade.ask)}</b></div><p class="lore">${l.lore}</p><div class="findings"><strong>${icon("lens")} 鑑定線索</strong><p>${clues.length ? clues.join(" · ") : "尚未鑑定"}</p></div><small class="dismiss">輕點任一處收起</small>`);
        modal.classList.add("showcase");
        break;
      }
      case "guide":
        openModal("遊戲指南",`<dl><dt>七天湊齊 10,000G</dt><dd>從 1,500G 起家，每天招呼三位客人。點畫面，對話就會一次顯示。</dd><dt>先看貨，再談價</dt><dd>免費瞄一眼只能看個大概；花 80G 細查可以找瑕疵；花 180G 驗真偽，連市價都查得到。</dd><dt>每人最多砍三次</dt><dd>找到破綻就能壓價一次。出價太低，客人會還價；耐心歸零，客人就走人。</dd><dt>打烊自動賣出</dt><dd>當天熱門的古物賣得更貴，每晚扣 150G 店租。星辰懷錶要留店，不能轉賣。</dd></dl>`); break;
      case "menu": openModal("營業選單",`<p>第 ${state.day} 天 ・ ${storageOK ? "進度已儲存" : "目前只能在本頁繼續遊玩"}</p>`+button("close","繼續遊玩","chat","","gold")+button("guide","遊戲指南","book")+button("gallery","結局圖鑑","gallery")+button("title","回到大廳","shop")); break;
      case "gallery": gallery(); break;
      default:
        if (action.startsWith("ending-")) {
          const [type,name,,lines] = endings[action.slice(7)];
          openModal(name,`<small>${type}</small>`+lines.map(line=>`<p>${line}</p>`).join("")+button("gallery","回到圖鑑","gallery"));
        } else return false;
    }
    return true;
  }
  function handle(action) {
    if (utility(action)) return;
    const oldPatience = state?.trade?.patience;
    if (action==="start" && saved) {
      openModal("重新開始營業？","<p>這會換掉目前的進度。結局圖鑑和最高紀錄會保留。</p>"+button("new","從第一天開始","key","","gold")+button("close","保留進度","book"));
      return;
    }
    if (modal.open) modal.close();
    switch (action) {
      case "title": state = null; render(); return;
      case "continue": state = JSON.parse(JSON.stringify(saved)); render(); return;
      case "start": case "new": newRun(); break;
      case "advance":
        if (state.beat===0) state.beat++;
        else if (state.phase==="intro") { state.phase="morning"; state.beat=0; }
        else if (state.phase==="reveal") { state.beat=0; nextCustomer(); }
        break;
      case "open-shop": beginTrade(); break;
      case "negotiate": state.phase="bargain"; break;
      case "gentle": case "hard": case "special": haggle(action); break;
      case "buy": case "decline": endTrade(action==="buy" ? "bought" : "declined"); break;
      case "next-customer":
        if (state.trade.outcome==="bought" && lot().item==="watch") {
          state.phase="reveal"; state.beat=0; PawnAudio.play("arcane");
        } else nextCustomer();
        break;
      case "tomorrow":
        if (state.day===7) state.phase="collection";
        else { state.day++; state.index=0; state.fees=0; state.bought=[]; state.phase="morning"; }
        break;
      case "collect": collect(); break;
      default:
        if (action.startsWith("appraise-")) appraise(Number(action.slice(-1)));
        else return;
    }
    if (state.phase==="ending" && state.beat===1) {
      saved = null;
      try { localStorage.removeItem(saveKey); } catch {}
    } else save();
    render();
    if (action.startsWith("appraise-")) $(".relic")?.classList.add("scanning");
    if (["hard","gentle","special"].includes(action) && state.trade.patience < oldPatience) {
      $(".patience")?.classList.add("shaken");
    }
    if (action === "buy" && state.trade.outcome === "bought") panel.classList.add("deal-glow");
  }
  document.addEventListener("click",event => {
    const btn = event.target.closest("[data-act]");
    if (!btn) {
      if (timer && event.target.closest("#stage,#panel") && !modal.open) revealLine();
      return;
    }
    if (btn.disabled || btn.closest("[inert]")) return;
    const a = btn.dataset.act;
    if (!["sound","buy","decline","collect","hard","gentle","special"].includes(a) && !a.startsWith("appraise-")) PawnAudio.play("page");
    handle(a);
  });
  document.addEventListener("keydown",event => {
    if (event.target.closest(".speech") && ["Enter"," "].includes(event.key)) { event.preventDefault(); revealLine(); }
  });
  modal.addEventListener("click",event => {
    if (modal.classList.contains("showcase")) { event.stopPropagation(); modal.close(); return; }
    if (event.target === modal) {
      const r = modal.getBoundingClientRect();
      if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) modal.close();
    }
  });
  function syncViewportHeight() {
    const height = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    document.documentElement.style.setProperty("--app-h", Math.floor(height) + "px");
    if (window.scrollX !== 0 || window.scrollY !== 0) window.scrollTo(0, 0);
  }
  window.addEventListener("resize", syncViewportHeight);
  window.addEventListener("orientationchange", syncViewportHeight);
  window.addEventListener("scroll", syncViewportHeight, { passive: true });
  window.visualViewport?.addEventListener("resize", syncViewportHeight);
  window.visualViewport?.addEventListener("scroll", syncViewportHeight, { passive: true });
  syncViewportHeight();
  render();
})();
