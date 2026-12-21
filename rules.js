"use strict";
// One rules instance per run. Passing a seeded random source replays the same deals in Node.
function createPawnRules(data, random = Math.random) {
  const { characters, stock, watch, news, economy } = data;
  const DAYS = economy.rents.length, DAILY = 2;
  const uniform = (lo, hi) => lo + random() * (hi - lo);
  const integer = (lo, hi) => Math.floor(uniform(lo, hi + 1));
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
  const roundPrice = n => Math.round(n / 10) * 10;
  const sellers = Object.keys(stock);
  const traits = {
    desperate: { floor:.55, walk:.90, concede:.75, surprise:.30 },
    shrewd:    { floor:.72, walk:.93, concede:.58, surprise:.09 },
    proud:     { floor:.78, walk:.94, concede:.36, surprise:.06 },
    fiery:     { floor:.65, walk:.94, concede:.42, surprise:.15 },
    enigmatic: { floor:.68, walk:.92, concede:.50, surprise:.13 }
  };
  function newRun() {
    const deck = [...sellers];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = integer(0,i);
      [deck[i],deck[j]] = [deck[j],deck[i]];
    }
    const late = integer(6,9), shadow = deck.indexOf("shadow");
    [deck[late],deck[shadow]] = [deck[shadow],deck[late]];
    const schedule = deck.slice(0,DAYS * DAILY).map(who => ({ who, pick:integer(0,stock[who].length-1) }));
    return { version:5, day:1, index:0, beat:0, phase:"intro", gold:economy.start, fees:0, arrears:0,
      detailedLeft:economy.detailedPerDay, magicLeft:economy.magicPerRun, midtermPaid:false, bought:[], hasWatch:false, trade:null, schedule };
  }
  const entry = (s,index=s.index) => s.schedule[(s.day-1)*DAILY+index];
  function lotAt(s,index,companion) {
    const { who,pick } = entry(s,index);
    return who === "shadow" && !companion ? watch : stock[who][pick];
  }
  const lot = s => lotAt(s,s.index,s.trade.companion);
  const openingInsultLine = l => Math.floor(l.ask*.25);
  const magicVerdict = l => l.grade === "假貨" ? "疑似贗品" : "傾向真品";
  function beginTrade(s,companion=false) {
    const l = lotAt(s,s.index,companion), type = traits[characters[entry(s).who].personality];
    const floor = roundPrice(l.ask * type.floor * uniform(.91,1.05));
    const maxMood = integer(85,125);
    s.trade = { companion, ask:l.ask, floor, insultLine:Math.min(floor-1,openingInsultLine(l)),
      maxMood, mood:maxMood, prevOffer:null, level:0, verdict:null, detailed:false, used:false, reaction:null,
      regressed:false, reply:null };
    s.phase = "arrival";
  }
  function swapLot(s) {
    if (s.phase === "arrival" && entry(s).who === "shadow") beginTrade(s,!s.trade.companion);
  }
  function negotiate(s) {
    if (s.phase === "arrival" || s.phase === "report") s.phase = "bargain";
  }
  function fee(s,level) {
    const ask = s.trade.ask;
    if (level === 2) return Math.max(50,Math.round(ask*.04/10)*10);
    return level === 3 ? Math.round(ask*.08/10)*10 : 0;
  }
  function canAppraise(s,level) {
    return ["arrival","report"].includes(s.phase) && [1,2,3].includes(level) &&
      s.gold >= fee(s,level) && (level !== 2 || (s.detailedLeft > 0 && !s.trade.detailed)) && (level !== 3 || (s.magicLeft > 0 && !s.trade.verdict));
  }
  function appraise(s,level) {
    if (!canAppraise(s,level)) return false;
    const t = s.trade, l = lot(s), cost = fee(s,level);
    s.gold -= cost;
    s.fees += cost;
    if (level === 2) { s.detailedLeft--; t.detailed = true; }
    if (level === 3) {
      s.magicLeft--;
      t.verdict = magicVerdict(l);
    }
    t.level = level;
    s.phase = "report";
    return true;
  }
  const specialReady = s => (s.trade.detailed || s.trade.verdict !== null) && lot(s).item !== "watch" && !s.trade.used;
  function finish(s,outcome,reply) {
    const t = s.trade;
    if (outcome === "bought") {
      s.gold -= t.ask;
      s.bought.push({ index:s.index, companion:t.companion, price:t.ask });
      if (lot(s).item === "watch") s.hasWatch = true;
    }
    t.reply = reply;
    t.outcome = outcome;
    s.phase = "result";
  }
  function decline(s) {
    if (s.phase !== "bargain") return;
    s.trade.regressed = false;
    s.trade.reaction = null;
    finish(s,"declined","decline");
  }
  function counterPrice(t,price) {
    const ceiling = Math.floor((t.ask - 10) / 10) * 10;
    return Math.max(t.floor, Math.min(roundPrice(price), ceiling));
  }
  function haggle(s,amount,doubt=false) {
    const t = s.trade;
    if (s.phase !== "bargain" || !Number.isFinite(amount) || amount < 1 || s.gold < 1 || (doubt && !specialReady(s))) return;
    const bid = clamp(Math.round(amount),1,Math.min(t.ask,s.gold));
    const persona = characters[entry(s).who].personality, type = traits[persona];
    // Legacy v5 trades can have odd prices. Honour the standing ask, including locked deals.
    t.floor = Math.min(t.ask, Math.ceil(t.floor / 10) * 10);
    const opening = t.ask;
    const safeOpening = t.prevOffer === null && bid >= opening*.30;
    const probing = safeOpening && bid >= Math.round(opening*.40) && bid <= Math.round(opening*.55);
    const spendMood = n => { t.mood = Math.max(safeOpening ? 1 : 0,t.mood-n); };
    t.regressed = t.prevOffer !== null && bid <= t.prevOffer;
    t.prevOffer = bid;
    t.reaction = null;
    if (doubt) {
      t.used = true;
      const l = lot(s), receptive = ["desperate","shrewd"].includes(persona) || l.grade === "假貨";
      if (!receptive && random() < (l.flaw ? .38 : .78)) {
        t.reaction = "offended";
        spendMood(60);
        if (!t.mood || (!safeOpening && bid < t.insultLine && random() < type.walk)) return finish(s,"angry","walkout");
        if (probing) t.ask = counterPrice(t,t.ask - (t.ask-t.floor)*.10);
        t.floor = t.ask;
        if (bid === t.ask) finish(s,"bought","accept");
        else t.reply = "locked";
        return;
      }
      t.reaction = "yielded";
      t.floor = roundPrice(t.floor*.82);
      t.insultLine = clamp(Math.round(t.insultLine*.82),1,t.floor-1);
    }
    if (bid === t.ask) return finish(s,"bought","accept");
    const spend = n => spendMood(doubt ? Math.ceil(n/2) : n);
    if (t.regressed) spend(integer(25,45));
    if (!safeOpening && t.mood === 0) return finish(s,"angry","walkout");
    const insult = bid < t.insultLine, near = bid >= t.floor*.92, above = bid >= t.floor;
    if (!safeOpening && insult && random() < type.walk) return finish(s,"angry","insult");
    const distance = (bid-t.floor)/Math.max(1,t.ask-t.floor);
    const chance = above ? clamp(.70+.27*distance+uniform(-.1,.1)+(doubt ? .18 : 0),.55,.98)
      : near && t.floor < t.ask ? type.surprise+(doubt ? .16 : 0) : 0;
    if (!probing && random() < chance) {
      t.ask = bid;
      return finish(s,"bought",above ? "accept" : "surpriseAccept");
    }
    spend(insult ? integer(45,70) : near ? integer(9,15) : integer(14,22));
    if (!t.mood) return finish(s,"angry","walkout");
    if (t.floor === t.ask) { t.reply = "locked"; return; }
    const gap = t.ask-bid;
    let counter;
    if (above && !probing) {
      counter = bid+gap*uniform(.04,.16);
    } else {
      let cut = (t.ask-t.floor)*(insult ? .07 : type.concede)*uniform(.8,1.2);
      // A probing opener meets the player one sixth to halfway across the gap.
      if (probing) cut = clamp(cut,gap/6,gap/2);
      counter = t.ask-cut*(doubt ? 1.65 : 1);
    }
    const nextAsk = counterPrice(t,counter);
    if (!probing && nextAsk <= bid) {
      t.ask = bid;
      return finish(s,"bought","accept");
    }
    t.ask = nextAsk;
    if (probing && ["proud","fiery"].includes(persona)) t.reply = "warning";
    else if (t.mood <= 30) t.reply = "counterTense";
    else if (insult) t.reply = "warning";
    else t.reply = above ? "finalNear" : near ? "counterWavering" : "counterCalm";
  }
  function nextCustomer(s) {
    if (!["result","reveal"].includes(s.phase)) return;
    if (s.index < DAILY-1) { s.index++; beginTrade(s); return; }
    const [tag,bonus] = news[s.day-1];
    for (const b of s.bought) {
      const l = lotAt(s,b.index,b.companion);
      b.sale = l.item === "watch" ? 0 : Math.round(l.value*(tag===l.tag ? 1+bonus/100 : 1)*uniform(.90,1.10));
      s.gold += b.sale;
    }
    const balance = s.gold - economy.rents[s.day-1] - s.arrears;
    s.gold = Math.max(0,balance);
    s.arrears = Math.max(0,-balance);
    s.phase = "night";
  }
  function nextDay(s) {
    s.day++;
    Object.assign(s,{ index:0, fees:0, bought:[], trade:null, detailedLeft:economy.detailedPerDay, phase:"morning" });
  }
  function tomorrow(s) {
    if (s.phase !== "night") return;
    if (s.day === 3) s.phase = "midterm";
    else if (s.day === DAYS) s.phase = "collection";
    else nextDay(s);
  }
  function collect(s) {
    if (!["midterm","collection"].includes(s.phase)) return;
    const mid = s.phase === "midterm", due = mid ? economy.midterm : economy.goal;
    const balance = s.gold;
    if (balance >= due) {
      s.gold -= due;
      if (mid) { s.midtermPaid = true; nextDay(s); return; }
    }
    s.score = balance;
    s.ending = balance < due ? "lost" : s.hasWatch ? "heir" : balance >= economy.rich ? "rich" : "safe";
    if (s.ending === "lost") s.shortfall = due - balance;
    s.phase = "ending";
    s.beat = 0;
  }
  return { DAYS, DAILY, sellers, clamp, newRun, entry, lotAt, lot, beginTrade, swapLot, negotiate, fee, canAppraise,
    openingInsultLine, magicVerdict, appraise, specialReady, haggle, decline, nextCustomer, tomorrow, collect };
}
if (typeof module !== "undefined") module.exports = createPawnRules;
