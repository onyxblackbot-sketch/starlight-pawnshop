"use strict";
(() => {
  const { characters, items, news, stock, watch, endings, story } = PawnData;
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
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    chat: '<path d="M3 4h18v13H9l-5 4v-4H3zM7 9h10M7 12h6"/>',
    scale: '<path d="M12 3v17M5 21h14M3 7l18-2M6 7l-4 8h8zm12-2-4 8h8z"/>',
    fire: '<path d="M13 2c2 7-4 7-2 11 2-1 4-3 4-6 7 6 7 14-3 15-9-1-11-8-4-15 0 5 1 5 2 5-1-4 4-6 3-10z"/>',
    bolt: '<path d="m14 2-11 12h8l-1 8L21 9h-8z"/>'
  });
  const $ = selector => document.querySelector(selector);
  const game = $("#game"), hud = $("#hud"), panel = $("#panel"), modal = $("#modal");
  const money = number => number.toLocaleString("zh-TW") + "G";
  const signed = number => (number >= 0 ? "+" : "−") + money(Math.abs(number));
  const saveKey = "starlight.ledger.v4", archiveKey = "starlight.archive.v1";
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; }
  }
  const phases = ["intro","morning","arrival","report","bargain","result","reveal","night","collection","ending"];
  const between = (n, low, high) => Number.isInteger(n) && n >= low && n <= high;
  const sellerIds = Object.keys(stock);
  const DAYS = 5, DAILY = 2, RENT = 120, GOAL = 8000, RICH = 13500;
  const encounterPhases = ["arrival","report","bargain","result","reveal"];
  const randomInt = (lo,hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
  function validSave(s) {
    if (!s || s.version !== 4 || !phases.includes(s.phase) || !between(s.day,1,DAYS) ||
        !between(s.index,0,DAILY-1) || !between(s.beat,0,1) || !Number.isSafeInteger(s.gold) || s.gold < 0 ||
        !Number.isSafeInteger(s.fees) || !Number.isSafeInteger(s.arrears) || typeof s.hasWatch !== "boolean" ||
        !Array.isArray(s.bought) || s.bought.length > DAILY ||
        !s.bought.every(b => b && between(b.index,0,1) && Number.isSafeInteger(b.price) && Number.isSafeInteger(b.sale))) return false;
    if (!Array.isArray(s.schedule) || s.schedule.length !== DAYS * DAILY ||
        !s.schedule.every(e => e && sellerIds.includes(e.who) && between(e.pick,0,stock[e.who].length-1)) ||
        new Set(s.schedule.map(e => e.who)).size !== s.schedule.length ||
        s.schedule.findIndex(e => e.who === "shadow") < 6) return false;
    if (s.phase === "ending") return Object.hasOwn(endings,s.ending);
    if (encounterPhases.includes(s.phase)) {
      const t = s.trade;
      const voice = characters[s.schedule[(s.day-1)*DAILY+s.index].who].haggle;
      return t && between(t.ask,1,5000) && between(t.floor,1,5000) && between(t.insultLine,1,t.floor-1) &&
        between(t.maxMood,85,125) && between(t.mood,0,t.maxMood) && between(t.level,0,3) &&
        [t.companion,t.used,t.regressed].every(v => typeof v === "boolean") &&
        (t.prevOffer === null || between(t.prevOffer,1,5000)) &&
        (t.reply === null || (typeof t.reply === "string" && Object.hasOwn(voice,t.reply))) &&
        (!["result","reveal"].includes(s.phase) || ["bought","angry","declined"].includes(t.outcome));
    }
    return true;
  }
  const temperaments = {
    desperate: { floor:.59, red:.60, walk:.50, concede:.52, surprise:.32 },
    shrewd:    { floor:.77, red:.66, walk:.70, concede:.29, surprise:.12 },
    proud:     { floor:.83, red:.69, walk:.85, concede:.25, surprise:.10 },
    fiery:     { floor:.69, red:.68, walk:.85, concede:.44, surprise:.24 },
    enigmatic: { floor:.66, red:.64, walk:.70, concede:.38, surprise:.21 }
  };
  const uniform = (lo,hi) => lo + Math.random() * (hi-lo);
  const clamp = (n,lo,hi) => Math.min(hi,Math.max(lo,n));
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
    const deck = [...sellerIds];
    for (let i = deck.length-1; i > 0; i--) {
      const j = randomInt(0,i);
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    const late = randomInt(6,9), shadow = deck.indexOf("shadow");
    [deck[late],deck[shadow]] = [deck[shadow],deck[late]];
    const schedule = deck.slice(0,DAYS * DAILY).map(who => ({ who, pick:randomInt(0,stock[who].length-1) }));
    state = { version:4, day:1, index:0, beat:0, phase:"intro", gold:1800, fees:0, arrears:0,
      bought:[], hasWatch:false, trade:null, schedule };
    preloadRun();
  }
  function entry(index = state.index) { return state.schedule[(state.day-1)*DAILY + index]; }
  function lotAt(index, companion) {
    const { who, pick } = entry(index);
    return who === "shadow" && !companion ? watch : stock[who][pick];
  }
  function lot() { return lotAt(state.index,state.trade.companion); }
  function personality() { return characters[entry().who].personality; }
  function setLot(companion) {
    const l = lotAt(state.index,companion), traits = temperaments[personality()];
    // The watch buys back a family keepsake. Its zero resale value is intentional.
    const valueCap = l.item === "watch" ? l.ask : l.value * uniform(.85,1.05);
    const floor = Math.round(Math.min(l.ask-1,l.ask * traits.floor * uniform(.9,1.1),valueCap));
    const maxMood = randomInt(85,125);
    state.trade = { companion, ask:l.ask, floor, insultLine:Math.round(floor * clamp(traits.red + uniform(-.05,.05),.55,.72)),
      maxMood, mood:maxMood, prevOffer:null, level:0, used:false, regressed:false, reply:null };
  }
  function beginTrade() {
    setLot(false);
    state.phase = "arrival";
    preloadUpcoming(1);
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
    if (level === 1) return l.hint;
    return level === 3 ? l.grade + "。" + l.detail : l.detail;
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
  function haggle(amount, flaw) {
    const t = state.trade;
    if (state.phase !== "bargain" || !Number.isFinite(amount) || state.gold < 1 || (flaw && !specialReady())) return;
    const bid = clamp(Math.round(amount),1,Math.min(t.ask,state.gold));
    if (flaw) {
      t.used = true;
      t.floor = Math.round(t.floor * .92);
      t.insultLine = Math.round(t.insultLine * .92);
    }
    const previous = t.prevOffer;
    t.prevOffer = bid;
    t.regressed = false;
    if (bid === t.ask) {
      t.reply = "accept";
      return endTrade("bought");
    }

    const traits = temperaments[personality()];
    const spend = loss => { t.mood = Math.max(0,t.mood - Math.ceil(loss * (flaw ? .5 : 1))); };
    const leave = reply => {
      t.mood = 0;
      t.reply = reply;
      endTrade("angry");
    };
    t.regressed = previous !== null && bid <= previous;
    if (t.regressed) {
      spend(randomInt(25,45));
      if (!t.mood) return leave("walkout");
    }

    const insult = bid < t.insultLine, near = bid >= .86 * t.floor;
    const above = bid >= t.floor;
    if (insult && Math.random() < traits.walk) return leave("insult");
    const distance = (bid - t.floor) / Math.max(1,t.ask - t.floor);
    const chance = above ? clamp(.72 + .28 * distance + uniform(-.12,.12) + (flaw ? .15 : 0),.55,.98)
      : near ? Math.min(.35,traits.surprise + (flaw ? .15 : 0)) : 0;
    if (Math.random() < chance) {
      t.reply = above ? "accept" : "surpriseAccept";
      t.ask = bid;
      return endTrade("bought");
    }

    spend(insult ? randomInt(35,60) : near ? randomInt(12,26) : randomInt(26,58));
    if (!t.mood) return leave("walkout");
    const remaining = t.mood / t.maxMood;
    if (above) {
      t.ask = Math.min(t.ask-1,bid + Math.round((t.ask-bid) * uniform(.04,.16)));
      t.reply = "finalNear";
    } else {
      const gap = t.ask - Math.max(bid,t.floor * .95);
      const rate = (insult ? .05 : traits.concede) * (1.15 - .3 * remaining) * (flaw ? 1.5 : 1);
      const cut = Math.max(1,Math.round(gap * rate * uniform(.75,1.25)));
      t.ask = Math.max(t.floor,t.ask-cut);
      t.reply = insult ? "warning" : remaining > .65 ? "counterCalm" : remaining >= .35 ? "counterWavering" : "counterTense";
    }
    // Each remaining round costs at least six mood. Reserve a coin per possible
    // round so a later counter can still drop without breaking the floor.
    t.ask = Math.max(t.ask,t.floor + Math.ceil(t.mood/6));
    PawnAudio.play("coin");
  }
  function sellerLine(c,t) {
    const line = t.reply ? c.haggle[t.reply] : c.opening;
    return ((t.regressed ? c.haggle.regress : "") + line)
      .replaceAll("{ask}",bidMoney(t.ask)).replaceAll("{offer}",bidMoney(t.prevOffer ?? t.ask));
  }
  const bidMoney = amount => amount.toLocaleString("zh-TW") + " G";
  function endTrade(outcome) {
    const t = state.trade;
    if (outcome === "bought") {
      if (state.gold < t.ask) return;
      state.gold -= t.ask;
      state.bought.push({ index:state.index, companion:t.companion, price:t.ask, sale:resale(lot()) });
      if (lot().item === "watch") state.hasWatch = true;
    }
    t.outcome = outcome;
    state.phase = "result";
    PawnAudio.play({bought:"deal",angry:"angry",declined:"decline"}[outcome]);
    PawnAudio.play("stamp");
  }
  function nextCustomer() {
    if (state.index < DAILY-1) { state.index++; beginTrade(); }
    else {
      const balance = state.gold + state.bought.reduce((sum,b) => sum + b.sale,0) - RENT - state.arrears;
      state.gold = Math.max(0,balance);
      state.arrears = Math.max(0,-balance);
      state.phase = "night";
      PawnAudio.play("coin");
    }
  }
  function collect() {
    const id = state.gold < GOAL ? "lost" : state.hasWatch ? "heir" : state.gold >= RICH ? "rich" : "safe";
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
      ? `<div class="title-place">${icon("shop")} 當鋪大廳</div><div class="tools">${tool("admire","欣賞立繪","eye")}${sound()}${tool("guide","遊戲指南","book")}</div>`
      : `<div class="day">${icon(night ? "moon" : "sun")} 第 ${state.day}/${DAYS} 天</div><div class="cash">${icon("coin")}<strong>${money(state.gold)}</strong><small> / 8,000G</small></div><button class="market" data-act="market">${news[state.day-1][0]}+${news[state.day-1][1]}%</button><div class="tools">${tool("admire","欣賞立繪","eye")}${sound()}${tool("menu","營業選單","menu")}</div>`;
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
      if (game.classList.contains("admiring")) return;
      el.textContent = letters.slice(0,++i).join("");
      if (i >= letters.length) revealLine();
    },24);
  }
  reduce.addEventListener("change",() => { if (reduce.matches && timer) revealLine(); });
  const stage = $(".actor-stage");
  const frontKeeper = $(".actor.visible");
  let front = frontKeeper, displayed = null, revision = 0, panelPending = false, fadingUntil = 0;
  const portraits = new Map();
  const wait = ms => new Promise(resolve => setTimeout(resolve,ms));

  function preload(who) {
    if (!portraits.has(who)) {
      const img = who === "keeper" ? frontKeeper : new Image();
      const ready = new Promise(resolve => {
        const loaded = () => {
          img.onload = img.onerror = null;
          if (!img.naturalWidth) { resolve(null); return; }
          // Some WebKit versions reject decode() even for a loaded, usable image.
          if (img.decode) img.decode().catch(() => {}).then(() => resolve(img));
          else resolve(img);
        };
        img.onload = img.onerror = loaded;
        if (!img.hasAttribute("src")) img.src = characters[who].image;
        if (img.complete) loaded();
      });
      portraits.set(who,ready);
    }
    return portraits.get(who);
  }
  function preloadUpcoming(offset) {
    const first = (state.day-1)*DAILY + state.index + offset;
    for (const e of state.schedule.slice(first,first+2)) preload(e.who);
  }
  async function preloadRun() {
    const schedule = state.schedule;
    const start = (state.day-1)*DAILY + state.index;
    for (let i=0; i<schedule.length; i++) {
      const e = schedule[(start+i) % schedule.length];
      if (state?.schedule !== schedule) return;
      await Promise.race([preload(e.who), wait(400)]);
    }
  }
  function portrait(who,paint) {
    const ticket = revision;
    const commit = () => {
      game.dataset.scene = state?.phase || "title";
      panelPending = false;
      panel.inert = game.classList.contains("admiring");
      panel.classList.remove("typing");
      paint();
    };
    if (displayed === who) {
      commit();
      return;
    }
    // Wait for the outgoing slot and decode concurrently under one deadline.
    const ready = Promise.all([preload(who),wait(Math.max(0,fadingUntil-performance.now()))]);
    Promise.race([ready,wait(400)]).then(result => {
      if (ticket !== revision) return;
      const next = result?.[0];
      if (front !== next) {
        fadingUntil = performance.now() + (reduce.matches ? 0 : 300);
        front.classList.remove("visible");
        front.setAttribute("aria-hidden","true");
      }
      if (next) {
        if (!stage.contains(next)) {
          next.className = "actor";
          [...stage.children].find(img => img !== front).replaceWith(next);
          // Establish opacity zero before starting the incoming transition.
          next.getBoundingClientRect();
        }
        next.alt = characters[who].name;
        next.removeAttribute("aria-hidden");
        next.classList.add("visible");
        front = next;
      }
      displayed = who;
      commit();
    });
  }
  function title() {
    portrait("keeper",() => {
      panel.innerHTML = `<div class="signature"><small>精靈助手</small><b>墨墨</b></div><div class="title-art">${compass}</div><div class="title-heading"><div class="wordmark"><i></i>STARLIGHT PAWNSHOP<i></i></div><h1>星塵當鋪</h1><p>五天，<b>8,000</b> 金幣。守住爺爺留下的店。</p></div><div class="title-actions">${saved ? button("continue","繼續營業","key","第 "+saved.day+"/5 天","gold") + button("start","開始營業","shop") : button("start","開始營業","key","","gold")}${button("gallery","結局圖鑑","gallery",archive.unlocked.length+" / 4")}</div><div class="best">${icon("trophy")}最高紀錄 <b>${money(archive.best)}</b></div>`;
    });
  }
  function stageInfo() {
    const t = state.trade, l = lot();
    return `<button class="relic" data-act="inspect" aria-label="放大查看${l.name}，開價 ${money(t.ask)}"><span class="relic-image"><img src="${items[l.item].image}" alt=""><span class="category">${l.tag}</span><i>${icon("lens")}</i></span><strong>${l.name}</strong><small>開價 <b>${money(t.ask)}</b></small>${shadowChoice() ? '<small class="companion">查看另一件藏品 ›</small>' : ""}</button>`;
  }
  function scene(who,context,text,buttons,body = "") {
    portrait(who,() => {
      const c = characters[who];
      panel.innerHTML = `<div class="dialogue-body"><div class="speech" role="button" tabindex="0" aria-label="顯示整句"><div class="speaker"><strong>${c.name}</strong><span>${c.role}</span></div><span class="context">${context}</span><p id="line" aria-hidden="true"></p><span class="sr" role="status">${text}</span></div>${body}</div><div class="choices">${buttons}</div>`;
      typeLine(text);
    });
  }
  const forward = (act,label = "下一句") => button(act,label,"chat","","gold");
  function settlement() {
    const rows = state.bought.map(b => {
      const l = lotAt(b.index,b.companion);
      return `<tr><th>${l.name}</th><td>${money(b.price)}</td><td>${l.item==="watch" ? "留店" : money(b.sale)}</td><td class="${b.sale>=b.price ? "gain" : "loss"}">${signed(b.sale-b.price)}</td></tr>`;
    }).join("");
    return `<div class="receipt"><table><thead><tr><th>今日收購</th><td>買入</td><td>賣出</td><td>賺賠</td></tr></thead><tbody>${rows || '<tr><th colspan="4">今天沒有收購</th></tr>'}</tbody></table><div class="totals"><span>鑑定 −${money(state.fees)}</span><span>店租 −${money(RENT)}</span>${state.arrears ? `<span>待補店租 ${money(state.arrears)}</span>` : ""}<strong>結餘 <b>${money(state.gold)}</b></strong></div></div>`;
  }
  function shadowChoice() { return state.phase === "arrival" && entry().who === "shadow"; }
  function encounterScene() {
    const t = state.trade, l = lot(), who = entry().who, c = characters[who];
    const feeButton = (level, label, fee, symbol) => button("appraise-"+level,label,symbol,money(fee),level===1?"fav":"",fee>0 && state.gold<fee);
    const context = "來客 " + (state.index+1) + " / 2";
    if (state.phase === "arrival") {
      scene(who,context,l.speech,
        feeButton(1,"免費瞄一眼",0,"lens")+feeButton(2,"叫墨墨細查",80,"book")+feeButton(3,"魔導驗真偽",180,"star")+button("negotiate","直接談價","chat","","quiet"));
    } else if (state.phase === "report") {
      scene("keeper",context,appraisal(),forward("negotiate","開始談價")+
        (t.level===1 ? feeButton(2,"叫墨墨細查",80,"book") : "") + (t.level<3 ? feeButton(3,"魔導驗真偽",180,"star") : ""),appraisalSlip());
    } else if (state.phase === "bargain") {
      const max = Math.min(t.ask,state.gold);
      const bid = clamp(Math.round(t.ask * .7),1,max);
      const controls = max ? `<div class="bid-controls"><label for="bid-number">你的出價</label><div class="bid-field"><input id="bid-number" type="number" inputmode="numeric" autocomplete="off" min="1" max="${max}" value="${bid}"><span>G</span></div><input id="bid-range" type="range" aria-label="調整出價" min="1" max="${max}" value="${bid}"></div>` : '<p class="no-bid">身上沒有金幣，無法出價。</p>';
      const amount = `<em class="bid-amount">${bidMoney(bid)}</em>`;
      let choices = max ? button("offer","出價 "+amount,"coin","","gold") : "";
      if (max && specialReady()) choices += button("flaw-offer","亮破綻壓價 "+amount,"bolt");
      choices += button("buy","照價成交 "+bidMoney(t.ask),"scale",state.gold < t.ask ? "金幣不足" : "","",state.gold < t.ask)
        + button("decline","拒收送客","close","","quiet");
      scene(who,"對方開價 "+bidMoney(t.ask),sellerLine(c,t),choices,controls);
    } else {
      const bought = t.outcome === "bought";
      if (bought) $("#stage-ui").insertAdjacentHTML("beforeend",'<div class="seal">成交！</div>');
      scene(who,context,sellerLine(c,t),forward("next-customer",bought && l.item === "watch" ? "打開懷錶" : state.index===DAILY-1 ? "打烊算帳" : "下一位客人"));
    }
  }
  function render() {
    revision++;
    panelPending = panel.inert = true;
    clearInterval(timer);
    timer = 0;
    panel.classList.remove("deal-glow");
    const phase = state?.phase || "title";
    game.classList.toggle("night",["night","collection","ending"].includes(phase));
    header();
    const encounter = encounterPhases.includes(phase) && phase !== "reveal";
    $("#stage-ui").innerHTML = encounter ? stageInfo() : "";
    if (!state) return title();
    if (encounter) return encounterScene();
    switch (phase) {
      case "intro":
        scene(state.beat ? "guild" : "keeper","開店第一天",story.intro[state.beat],forward("advance"));
        break;
      case "morning": scene("keeper","今日行情",news[state.day-1][2],forward("open-shop","開門迎客！")); break;
      case "reveal":
        $("#stage-ui").innerHTML = stageInfo();
        scene(state.beat ? "keeper" : "shadow","星辰懷錶",story.reveal[state.beat],forward("advance",state.beat ? "把懷錶收好" : "下一句"));
        break;
      case "night":
        scene("keeper","打烊算帳",story.night[state.bought.length ? 0 : 1],forward("tomorrow",state.day===DAYS ? "見維多利亞" : "進入第 "+(state.day+1)+" 天"),settlement());
        break;
      case "collection":
        scene("guild","第五夜・收帳",story.collection[state.gold>=GOAL ? 0 : 1],forward("collect"));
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
        return `<button class="ending-card" data-act="ending-${id}" ${unlocked ? "" : "disabled"}><img src="${characters[who].image}" alt=""><span><small>${type}</small><strong>${name}</strong><small>${endings[id][4]}</small></span>${icon(unlocked ? "chevron" : "lock")}</button>`;
      }).join(""));
  }
  function utility(action) {
    switch (action) {
      case "admire": setAdmiring(true); break;
      case "sound": PawnAudio.toggle(); header(); hud.querySelector('[data-act="sound"]').focus({preventScroll:true}); break;
      case "close": modal.close(); break;
      case "market": openModal("今日行情",`<p>${news[state.day-1][2]}</p>`); break;
      case "inspect": {
        const l = lot(), item = items[l.item];
        const level = state.trade.level;
        const clues = level ? [l.hint.split("。")[0]] : [];
        if (level >= 2) clues.push(l.detail.split("。")[0],l.grade);
        openModal(l.name,`<div class="exhibit"><img class="inspect" src="${item.image}" alt="${l.name}"><span class="category">${l.tag}</span></div><div class="inspect-tag"><span>來客開價</span><b>${money(state.trade.ask)}</b></div><p class="lore">${l.lore}</p><div class="findings"><strong>${icon("lens")} 鑑定線索</strong><p>${clues.length ? clues.join(" · ") : "尚未鑑定"}</p></div><small class="dismiss">輕點任一處收起</small>`);
        if (shadowChoice()) {
          const other = lotAt(state.index,!state.trade.companion);
          modal.insertAdjacentHTML("beforeend",button("swap-lot","改看" + other.name,"gem",money(other.ask)));
        }
        modal.classList.add("showcase");
        break;
      }
      case "guide":
        openModal("遊戲指南",`<dl><dt>五天湊齊 8,000G</dt><dd>從 1,800G 起家，每天兩單。第五晚打烊，維多利亞會來收帳。</dd><dt>先看貨，再談價</dt><dd>免費瞄一眼看大概，80G 細查看瑕疵，180G 驗真偽看準價。點古物卡可放大。灰鴉帶來兩件，只能選一件談。</dd><dt>聽口氣出價</dt><dd>輸入金額或拖曳滑桿出價。客人可能點頭，也可能還價。喊得太低、重複喊價或越喊越少，都可能把人氣走。細查出破綻可壓價一次。聽到收尾價，你還能再談，也可以照價成交。</dd><dt>打烊自動賣出</dt><dd>熱門古物有行情加成，每晚店租 120G。不足的店租會記帳。星辰懷錶留店，不能轉賣。點對話可顯示整句。</dd></dl>`); break;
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
    if (action==="start" && saved) {
      openModal("重新開始營業？","<p>這會換掉目前的進度。結局圖鑑和最高紀錄會保留。</p>"+button("new","從第一天開始","key","","gold")+button("close","保留進度","book"));
      return;
    }
    if (modal.open) modal.close();
    switch (action) {
      case "title": state = null; render(); return;
      case "continue":
        state = JSON.parse(JSON.stringify(saved));
        preloadRun();
        preloadUpcoming(1);
        render();
        return;
      case "start": case "new": newRun(); break;
      case "advance":
        if (state.beat===0) state.beat++;
        else if (state.phase==="intro") { state.phase="morning"; state.beat=0; }
        else if (state.phase==="reveal") { state.beat=0; nextCustomer(); }
        break;
      case "open-shop": beginTrade(); break;
      case "swap-lot": if (shadowChoice()) setLot(!state.trade.companion); break;
      case "negotiate": state.phase="bargain"; break;
      case "offer": case "flaw-offer":
        haggle($("#bid-number").valueAsNumber,action === "flaw-offer"); break;
      case "buy": case "decline":
        state.trade.reply = action === "buy" ? "accept" : "decline";
        state.trade.regressed = false;
        endTrade(action==="buy" ? "bought" : "declined"); break;
      case "next-customer":
        if (state.trade.outcome==="bought" && lot().item==="watch") {
          state.phase="reveal"; state.beat=0; PawnAudio.play("arcane");
        } else nextCustomer();
        break;
      case "tomorrow":
        if (state.day===DAYS) state.phase="collection";
        else { state.day++; state.index=0; state.fees=0; state.bought=[]; state.phase="morning"; preloadUpcoming(0); }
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
    if (["buy","offer","flaw-offer"].includes(action) && state.trade.outcome === "bought") panel.classList.add("deal-glow");
  }
  const restore = $("#restore");
  restore.innerHTML = icon("eye");
  function setAdmiring(on) {
    game.classList.toggle("admiring",on);
    for (const el of [panel,hud,$("#stage-ui")]) el.inert = on;
    panel.inert = on || panelPending;
    restore.hidden = !on;
    (on ? restore : hud.querySelector('[data-act="admire"]')).focus({preventScroll:true});
  }
  function syncBid(control,finish) {
    const field = $("#bid-number"), range = $("#bid-range");
    const empty = !finish && !Number.isFinite(control.valueAsNumber);
    const value = clamp(Math.round(control.valueAsNumber || 1),1,Number(field.max));
    if (!empty) field.value = value;
    range.value = value;
    for (const label of panel.querySelectorAll(".bid-amount")) {
      label.textContent = empty ? "—" : bidMoney(value);
      label.closest("button").disabled = empty;
    }
  }
  panel.addEventListener("input",event => {
    if (event.target.matches(".bid-controls input")) syncBid(event.target,false);
  });
  panel.addEventListener("change",event => {
    if (event.target.id === "bid-number") syncBid(event.target,true);
  });
  document.addEventListener("click",event => {
    if (!restore.hidden) {
      event.preventDefault();
      event.stopImmediatePropagation();
      setAdmiring(false);
    }
  },true);
  document.addEventListener("click",event => {
    const btn = event.target.closest("[data-act]");
    if (!btn) {
      if (timer && event.target.closest("#stage,#panel") && !event.target.closest(".bid-controls") && !modal.open) revealLine();
      return;
    }
    if (btn.disabled || btn.closest("[inert]")) return;
    const a = btn.dataset.act;
    if (!["sound","buy","decline","collect","offer","flaw-offer"].includes(a) && !a.startsWith("appraise-")) PawnAudio.play("page");
    handle(a);
  });
  document.addEventListener("keydown",event => {
    if (event.target.closest(".speech") && ["Enter"," "].includes(event.key)) { event.preventDefault(); revealLine(); }
  });
  modal.addEventListener("click",event => {
    if (modal.classList.contains("showcase") && !event.target.closest('[data-act="swap-lot"]')) { event.stopPropagation(); modal.close(); return; }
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
  Object.defineProperty(window,"__pawnDebug",{ value:Object.freeze({
    get state() { return state && JSON.parse(JSON.stringify(state)); },
    get trade() { return state?.trade && { ...state.trade }; },
    get personality() { return state && personality(); },
    get sellers() { return [...sellerIds]; }
  }) });
  preload("keeper");
  preload("guild");
  syncViewportHeight();
  render();
})();
