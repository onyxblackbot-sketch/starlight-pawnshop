"use strict";
(() => {
  const {characters,items,news,encounters,watchReturn,endings}=PawnData;
  const main=document.querySelector("#app"), header=document.querySelector("#header"), modal=document.querySelector("#modal");
  const gold=n=>n.toLocaleString("zh-TW");
  const signed=n=>(n>=0?"+":"")+gold(n);
  const digit=n=>String(n).padStart(2,"0");
  const cn=["零","一","二","三","四","五","六","七"];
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
  const corners=["tl","tr","bl","br"].map(c=>'<span aria-hidden="true" class="corner '+c+'">✧</span>').join("");
  const btn=(act,label,style="",symbol="",disabled=false)=>`<button class="btn ${style}" data-act="${act}" ${disabled?"disabled":""}>${symbol?icon(symbol):""}${label}</button>`;
  const portrait=(id,cls="")=>`<img class="portrait ${cls}" src="${characters[id].image}" alt="${characters[id].name}">`;
  const keys=Object.keys(items), saveKey="starlight.ledger.v1", recordKey="starlight.archive.v1";
  function read(key){try{return JSON.parse(localStorage.getItem(key));}catch{return null;}}
  function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
  let state=null, memorySave=read(saveKey), storageOK=true;
  if (!memorySave || !Number.isInteger(memorySave.day) || memorySave.day<1 || memorySave.day>7 || !["intro","morning","trade","result","reveal","night","collection"].includes(memorySave.phase)) memorySave=null;
  const history=read(recordKey)||{};
  const archive={best:Number(history.best)||0,unlocked:Array.isArray(history.unlocked)?history.unlocked:[]};
  function save(){memorySave=structuredCopy(state);storageOK=write(saveKey,state);}
  function structuredCopy(obj){return JSON.parse(JSON.stringify(obj));}
  function clearSave(){memorySave=null;try{localStorage.removeItem(saveKey);}catch{}}
  function current(){
    if(state.trade?.returnWatch)return watchReturn;
    return encounters[state.day-1][state.index];
  }
  function resale(lot){return lot.item==="watch"?0:Math.round(lot.value*(lot.tag===news[state.day-1][2]?1+news[state.day-1][3]/100:1));}
  function newRun(){
    state={day:1,index:0,phase:"intro",intro:0,gold:1500,opening:1500,fees:0,bought:[],deals:0,fakes:0,hasPocketwatch:false};
    save();render();
  }
  function beginTrade(){
    state.phase="trade";
    const returnWatch=state.day===6 && state.index===1 && !state.hasPocketwatch;
    const lot=returnWatch?watchReturn:encounters[state.day-1][state.index];
    state.trade={returnWatch,ask:lot.ask,patience:100,round:0,level:0,used:false,reply:lot.speech,custom:false,offer:Math.round(lot.ask*.8)};
    save();render();
  }
  function openModal(title,body,cls=""){
    modal.className=cls;modal.innerHTML=`<div class="modal-head"><h2 id="modal-title">${title}</h2><button class="tool" data-act="close" aria-label="關閉">${icon("close")}</button></div>${body}`;
    if(!modal.open)modal.showModal();
    modal.querySelector("[data-act=close]").focus({preventScroll:true});
  }
  function askRestart(){
    openModal("重新開張",'<p>重新開張會以第一天的帳本取代目前進度。已解鎖的結局與最高紀錄會保留。</p><div class="actions">'+btn("new","重新開張","primary","key")+btn("close","保留進度")+'</div>');
  }
  function soundButton(){
    return `<button class="sound" data-act="sound" aria-label="${PawnAudio.muted?"開啟音效":"關閉音效"}" aria-pressed="${!PawnAudio.muted}" title="${PawnAudio.muted?"開啟音效":"關閉音效"}">${icon(PawnAudio.muted?"mute":"sound")}</button>`;
  }
  function headerView(){
    const brand='<div class="brand">'+compass+'<span>星塵當鋪</span></div>';
    header.classList.toggle('saved-title', !state && Boolean(memorySave));
    if(!state)header.innerHTML=`<div class="topbar">${brand}<nav aria-label="主要導覽"><button class="navbtn active" data-act="home">${icon("shop")}當鋪大廳</button><button class="navbtn" data-act="gallery">${icon("gallery")}結局圖鑑</button><button class="navbtn" data-act="help">${icon("book")}遊戲指南</button></nav>${soundButton()}</div>`;
    else{
      const n=news[state.day-1],pct=Math.max(0,Math.min(100,state.gold/100));
      header.innerHTML=`<div class="topbar playbar">${brand}<div class="hud"><b>${icon("sun")} 第 ${state.day}/7 天</b><span>${icon("coin")} 金幣 <b>${gold(state.gold)}</b></span><div class="goal">還債目標　10,000 金幣<div class="track"><i style="width:${pct}%"></i></div></div><button class="rumor" data-act="rumor">${icon("star")}${n[2]} +${n[3]}%</button></div><div class="tools">${soundButton()}<button class="tool" data-act="menu" aria-label="營業選單" title="營業選單">${icon("menu")}</button></div></div>`;
    }
  }
  function title(){
    main.innerHTML=`<section class="hero"><div class="hero-inner frame"><div class="hero-copy"><div class="ribbon">${icon("star")}奇幻鑑寶經營譚</div><h1>星塵當鋪</h1><div class="title-rule" aria-hidden="true"><span>◇ ✦ ◇</span></div><p class="lead">七日之約，一間當鋪，萬般命運。</p><p class="description"><span>鑑識奇珍、周旋議價，</span><span>在星光熄滅前守住祖父的當鋪。</span></p><div class="actions">${memorySave?btn("continue","繼續營業","primary","book")+btn("start","重新開張","","key"):btn("start","開始營業","primary","key")+btn("gallery","結局圖鑑","","gallery")}</div><div class="record">${icon("trophy")}最高資產紀錄 <b>${gold(archive.best)}</b> 金幣</div></div><div class="showpiece"><div class="cardback" aria-hidden="true">${compass}</div><div class="portrait-card"><div class="portrait-inner">${portrait("keeper")}${corners}<div class="card-caption"><small>✧　當鋪助手　✧</small><strong>墨墨</strong></div></div></div></div></div></section>
    <section class="exhibit"><div class="frame"><div class="section-heading">${icon("gem")}<h2>珍品陳列櫃</h2><span class="hairline"></span><button class="catalog-btn" data-act="catalog">藏品一覽 ${icon("chevron")}</button></div><div class="relic-grid">${keys.map((k,i)=>`<button class="relic" data-act="item-${k}" aria-label="鑑賞${items[k][0]}"><span class="relic-art"><img src="${items[k][2]}" alt=""><span class="index-no">${digit(i+1)}</span></span><span class="relic-info"><strong>${items[k][0]}</strong><small>${items[k][1]}</small></span></button>`).join("")}</div></div></section><footer class="footer"><span>七日經營</span><i></i><span>二十一場交易</span><i></i><span>四種命運</span></footer>`;
  }
  function shell(body,night=false){main.innerHTML=`<div class="playground ${night?"night":""}"><div class="frame play-content">${body}</div></div>`;}
  function scene(who,kicker,title,text,actions){
    return `<section class="scene glass enter"><div class="scene-portrait">${portrait(who)}<div class="person-name"><small>${characters[who].role}</small><h2>${characters[who].name}</h2></div></div><div class="scene-text"><div class="eyebrow">${icon("star")}${kicker}</div><h1>${title}</h1><p>${text}</p><div class="actions">${actions}</div></div></section>`;
  }
  function newsBody(){
    const n=news[state.day-1];return `<div class="market-rate">${icon("gem")} ${n[2]}藏品 <b>+${n[3]}%</b></div><p>${n[1]}</p>`;
  }
  function intro(){
    const later=state.intro===1;
    shell(scene(later?"guild":"keeper","第一天 · 開店序章",later?"七日之約":"櫃檯後的鑰匙",later?"「維多利亞，公會收債執事。這是你祖父的借據，一萬枚金幣。第七天打烊，我會再來。到時候，我帶走的會是金幣，或是這間店的鑰匙。」":"「終於等到妳啦！我是墨墨。祖父失去音訊前，把鑰匙和這副放大鏡交給了我。抽屜裡有一千五百枚金幣。噓，先聽門鈴——這個敲門聲可不像來送禮的。」",btn("intro-next",later?"接下借據":"望向店門","primary","arrow")));
  }
  function morning(){
    shell(`<section class="morning glass enter"><div class="sun-crest">${compass}</div><div class="eyebrow">第${cn[state.day]}天 · 晨間市報</div><h1>${news[state.day-1][0]}</h1>${newsBody()}<div class="mini-advisor">${portrait("keeper")}<span><b>墨墨</b>　今晚的落槌價會跟著這張市報走。留些現金，下一位客人可不一定願意等！</span></div>${btn("open-shop","開門迎客","primary","key")}</section>`);
  }
  function appraisalText(l,t){
    if(t.level===0)return "先讓我瞧瞧？目測不花錢，錯過細節可就貴啦。";
    if(t.level===3)return `【${l.grade}】${l.note} 鑑定市值 ${gold(l.value)} 金幣。`;
    const factors=t.level===1?[.60,1.60]:[.90,1.12], range=factors.map(x=>gold(Math.max(10,Math.round(l.value*x/10)*10)));
    return `${t.level===1?l.hint:l.hallmark} 估值約 ${range.join("～")} 金幣。`;
  }
  function trade(){
    const l=current(),t=state.trade,c=characters[l.who], exhausted=t.round>=3,poor=state.gold<t.ask;
    const priceAction=(level,label,cost,sym)=>btn("appraise-"+level,`${label}<small>${t.level>=level?"已查驗":cost>state.gold?"金幣不足":gold(cost)+" 金幣"}</small>`,"appraise-btn",sym,t.level>=level||cost>state.gold);
    const expertReady=t.level===3 || (t.level===2 && l.flaw);
    const mood=t.patience>70?"從容":t.patience>35?"遲疑":"不悅";
    shell(`<div class="play-title"><h1>典當櫃檯</h1><span class="eyebrow">營業中</span><span class="tag">來客　${digit(state.index+1)} / 03</span></div>
    <div class="trade-grid"><aside class="left-stack"><div class="customer glass enter"><div class="customer-art">${portrait(l.who)}<div class="person-name"><small>${c.role}</small><h2>${c.name}</h2></div></div><div class="patience"><div><span>耐心 · ${mood}</span><b>${t.patience}%</b></div><div class="track"><i style="width:${t.patience}%;background:${t.patience>70?"#96ad81":t.patience>35?"#d5ac63":"#c9766a"}"></i></div></div></div><div class="advisor glass"><div>${portrait("keeper")}<b>墨墨手記</b></div><p aria-live="polite">${appraisalText(l,t)}</p></div></aside>
    <div class="desk glass"><div class="lot"><img class="lot-art" src="${items[l.item][2]}" alt="${l.name}"><div><div class="eyebrow">${l.tag} · 本次典物</div><h2>${l.name}</h2><p class="quote" aria-live="polite">「${t.reply}」</p><div class="ask">目前開價 <strong>${gold(t.ask)}</strong> 金幣</div></div></div>${l.item==="watch"?'<p class="watch-label">主線珍藏・留作線索　收購後不列入轉售。</p>':""}
    <div class="desk-section"><h3>${icon("lens")} 典物鑑定</h3><div class="appraisals">${priceAction(1,"免費目測",0,"sun")}${priceAction(2,"精密放大鏡",80,"lens")}${priceAction(3,"魔導真偽鑑定",180,"star")}</div></div>
    <div class="desk-section"><div class="between"><h3>${icon("coin")} 心理議價</h3><small>已議價 ${t.round} / 3 回合</small></div><div class="bargains">${btn("gentle","溫和砍價 <small>−15%</small>","","",exhausted)}${btn("hard","狠心殺價 <small>−30%</small>","","",exhausted)}${btn("special",(t.level>=3&&!l.flaw?"行家估價壓價":"亮出破綻壓價")+" <small>"+(t.used?"已使用":!expertReady?"須先鑑定":"限用一次")+"</small>","","",exhausted||!expertReady||t.used)}${btn("custom","自訂出價","","",exhausted||state.gold<1)}</div>
    ${t.custom&&!exhausted?customOffer(t):""}</div><div class="deal-actions">${btn("buy",poor?"爽快成交 · 金幣不足":"爽快成交","primary","coin",poor)}${btn("decline","直接拒收","","close")}</div></div></div>`);
  }
  function customOffer(t){
    const max=Math.min(t.ask,state.gold),val=Math.max(1,Math.min(t.offer,max));
    return `<div class="custom-offer"><label for="bid">出價 <output id="offer-output">${gold(val)}</output> 金幣</label><input type="range" id="bid" min="1" max="${max}" value="${val}">${btn("propose","確認出價")}</div>`;
  }
  function appraise(level){
    const t=state.trade,l=current(),fee=[0,0,80,180][level];
    if(t.level>=level||state.gold<fee)return;
    t.level=level;state.gold-=fee;state.fees+=fee;
    if(level===3&&l.grade==="贗品")state.fakes++;
    PawnAudio.play(level===3?"arcane":level===2?"lens":"page");save();render();
  }
  function bargain(action){
    const t=state.trade,l=current();
    const expertReady=t.level===3 || (t.level===2 && l.flaw);
    if(t.round>=3 || (action==="special"&&(!expertReady||t.used)))return;
    let offer,loss;
    if(action==="propose"){const input=document.querySelector("#bid");if(!input)return;offer=Number(input.value);if(!Number.isInteger(offer)||offer<1||offer>state.gold||offer>t.ask)return;loss=offer>=t.ask*.85?14:offer>=t.ask*.7?29:42;}
    else if(action==="special"){offer=Math.max(l.floor,Math.round(t.ask*(l.flaw ? 0.69 : 0.78)));loss=7;t.used=true;}
    else {offer=Math.round(t.ask*(action==="gentle" ? 0.85 : 0.70));loss=action==="gentle"?16:34;}
    const accepted=offer>=l.floor;
    t.patience=Math.max(0,t.patience-loss-(accepted?0:12));t.round++;t.custom=false;
    if(t.patience===0){finishTrade("angry");return;}
    if(accepted)t.ask=offer;
    else t.ask=Math.min(t.ask,Math.ceil(l.floor+(t.ask-l.floor)*.25));
    t.reply=characters[l.who].replies[accepted?0:1]+" "+(accepted?"我現在要":"這次開價")+gold(t.ask)+" 枚。";
    if(t.round===3)t.reply+="這是最後的價錢。";
    t.offer=Math.round(t.ask*.8);PawnAudio.play(accepted?"coin":"page");save();render();
  }
  function finishTrade(outcome){
    const l=current(),t=state.trade;
    if(outcome==="bought"){
      if(state.gold<t.ask)return;
      state.gold-=t.ask;state.deals++;
      state.bought.push({item:l.item,name:l.name,grade:l.grade,price:t.ask,sale:resale(l),base:l.value,bonus:l.item!=="watch"&&l.tag===news[state.day-1][2]?news[state.day-1][3]:0});
      if(l.item==="watch")state.hasPocketwatch=true;
    }
    state.outcome=outcome;state.phase="result";
    PawnAudio.play(outcome==="bought"?"deal":outcome==="angry"?"angry":"decline");PawnAudio.play("stamp");save();render();
  }
  function result(){
    const l=current(),bought=state.outcome==="bought",angry=state.outcome==="angry";
    shell(`<section class="result glass enter"><img class="relic-medallion" src="${items[l.item][2]}" alt="${l.name}"><div class="seal ${bought?"red":""}">${bought?"成交":"拒收"}</div><div class="eyebrow">第${cn[state.day]}天 · 典當紀錄</div><h1>${l.name}</h1><p>${bought?"以 "+gold(state.trade.ask)+" 金幣收購。":angry?characters[l.who].replies[2]:characters[l.who].name+"收回典物，告別了櫃檯。"}</p><div class="actions">${btn("next-customer",bought&&l.item==="watch"?"檢視星辰懷錶":state.index===2?"打烊結算":"迎接下一位","primary","arrow")}</div></section>`);
  }
  function reveal(){
    shell(`<section class="morning glass"><img class="relic-medallion" src="${items.watch[2]}" alt="星辰懷錶"><h1>逆行的第七星</h1><p>主線珍藏・留作線索</p>${btn("read-watch","檢視星辰懷錶","primary","lens")}</section>`);
    if(!modal.open)showWatch();
  }
  function showWatch(){
    openModal("逆行的第七星",`<img class="inspect-img" src="${items.watch[2]}" alt="星辰懷錶"><div class="eyebrow">主線珍藏・留作線索</div><p>墨墨挑開錶蓋。第七顆星倒轉時，祖父的字跡從黃銅背板浮現：「別追著指針走，循它投下的影子來找我。」</p><p>原來逆時咒會吞去持有者的行跡。祖父自願藏進鐘塔的夾層，把錶交給灰鴉帶回家。只要守住當鋪，櫃檯的星盤便能指引歸途。</p><div class="actions">${btn("keep-watch","收進珍藏匣","primary","key")}</div>`,"inspection");
  }
  function next(){
    if(state.phase==="result"&&state.outcome==="bought"&&current().item==="watch"){
      state.phase="reveal";save();render();PawnAudio.play("arcane");return;
    }
    if(state.index<2){state.index++;beginTrade();}
    else {
      state.gold+=state.bought.reduce((sum,b)=>sum+b.sale,0)-150;
      state.phase="night";save();render();PawnAudio.play("coin");
    }
  }
  function night(){
    const net=state.gold-state.opening;
    shell(`<section class="ledger glass enter"><div class="eyebrow">${icon("moon")} 第${cn[state.day]}天 · 打烊時分</div><h1>夜間結算</h1><p class="muted">${news[state.day-1][0]}　·　${news[state.day-1][2]}藏品 +${news[state.day-1][3]}%</p><div class="ledger-items">${state.bought.length?state.bought.map(b=>`<div class="ledger-lot"><img src="${items[b.item][2]}" alt=""><div><span class="tag grade">${b.grade}</span><h3>${b.name}</h3><small>收購 ${gold(b.price)}　·　${b.item==="watch"?"主線珍藏・留作線索":"轉售 "+gold(b.sale)}${b.bonus?"（市價 "+gold(b.base)+" 加成 "+b.bonus+"%）":""}</small></div><b class="${b.sale>=b.price?"gain":"loss"}">${signed(b.sale-b.price)}</b></div>`).join(""):'<div class="mini-advisor">'+portrait("keeper")+'<span><b>墨墨</b>　今天的櫃子空空。拒絕一樁壞買賣也是本事，只是房租可不會跟著放假。</span></div>'}</div>
    <div class="totals"><span>晨間金幣 <b>${gold(state.opening)}</b></span><span>鑑定支出 <b>−${gold(state.fees)}</b></span><span>每日店租 <b>−150</b></span><span>本日淨收支 <b class="${net>=0?"gain":"loss"}">${signed(net)}</b></span></div><div class="ledger-foot"><div><small>結餘金幣</small><h2>${gold(state.gold)}</h2></div>${btn("tomorrow",state.day===7?"迎接維多利亞":"迎接第"+cn[state.day+1]+"天","primary","arrow")}</div><small class="muted">${storageOK?"帳本已自動儲存":"瀏覽器無法儲存，請在本頁繼續營業"}</small></section>`,true);
  }
  function tomorrow(){
    if(state.day===7)state.phase="collection";
    else {state.day++;state.index=0;state.bought=[];state.opening=state.gold;state.fees=0;state.phase="morning";}
    save();render();
  }
  function finish(){
    const id=state.gold<10000?"lost":state.hasPocketwatch?"heir":state.gold>=18000?"rich":"safe";
    state.phase="ending";state.ending=id;
    archive.best=Math.max(archive.best,state.gold);if(!archive.unlocked.includes(id))archive.unlocked.push(id);
    storageOK=write(recordKey,archive);clearSave();PawnAudio.play(id==="lost"?"defeat":"victory");render();
  }
  function ending(){
    const e=endings[state.ending];
    const stats=[["最終金幣",gold(state.gold)],["淨利",signed(state.gold-1500)],["成交件數",state.deals],["拆穿贗品數",state.fakes],["最高紀錄",gold(archive.best)]];
    shell(`<div class="ending">${scene(e[2],"第七夜 · "+e[0],e[1],e[3],btn("new","再次開張","primary","key")+btn("title","返回大廳"))}<div class="stats glass">${stats.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join("")}</div>${storageOK?"":"<p>瀏覽器無法永久儲存本次紀錄。</p>"}</div>`,true);
  }
  function render(){
    headerView();
    if(!state){title();return;}
    switch(state.phase){
      case "intro":intro();break;
      case "morning":morning();break;
      case "trade":trade();break;
      case "result":result();break;
      case "reveal":reveal();break;
      case "night":night();break;
      case "collection":shell(scene("guild","第七夜 · 公會收帳","借據到期","「七天前，我在這裡留下一張借據。現在，讓我們翻到最後一頁。」維多利亞合上懷中的卷宗，等你把結餘推到燭光下。",btn("finish","結清總帳","primary","book")),true);break;
      case "ending":ending();break;
    }
  }
  function gallery(){
    openModal("結局圖鑑",`<p class="muted">已解鎖 ${archive.unlocked.length} / 4 個結局</p><div class="gallery-grid">${Object.entries(endings).map(([id,e])=>{
      const unlocked=archive.unlocked.includes(id);
      return `<button class="ending-card ${unlocked?"unlocked":""}" data-act="ending-${id}" ${unlocked?"":"disabled"}>${portrait(e[2])}<span>${icon(unlocked?"star":"lock")} ${unlocked?e[0]:"尚未解鎖"}<strong>${e[1]}</strong></span></button>`;
    }).join("")}</div>`);
  }
  function itemInfo(key){
    const item=items[key],i=keys.indexOf(key);
    openModal(item[0],`<img class="inspect-img" src="${item[2]}" alt="${item[0]}"><div class="eyebrow">藏品 ${digit(i+1)} / 07 · ${item[1]}</div><p>${item[3]}</p><div class="actions">${btn("item-"+keys[(i+6)%7],"上一件")}${btn("item-"+keys[(i+1)%7],"下一件","","arrow")}</div>`);
  }
  function handle(a){
    if(a==="sound"){PawnAudio.toggle();headerView();header.querySelector(".sound").focus({preventScroll:true});return;}
    if(a==="close"){modal.close();return;}
    if(a==="home"){window.scrollTo({top:0,behavior:"smooth"});return;}
    if(a==="menu"){openModal("營業選單",`<p>第${cn[state.day]}天　·　持有 ${gold(state.gold)} 金幣</p><div class="menu-actions">${btn("close","繼續營業","primary")}${btn("help","遊戲指南","","book")}${btn("gallery","結局圖鑑","","gallery")}${btn("start","重新開張")}${btn("title","返回大廳")}</div>`);return;}
    if(a==="help"){openModal("遊戲指南",`<div class="guide"><h3>七天，守住一間當鋪</h3><p>以 1,500 金幣起步，每天接待三位客人。第七夜結帳前，備妥 10,000 金幣還清借據。</p><h3>先讀市報，再看典物</h3><p>免費目測可看估值範圍。放大鏡花費 80 金幣，揭示工藝與瑕疵，找到破綻即可據此壓價。魔導鑑定花費 180 金幣，查明品級、市值並解鎖專業壓價。可直接選用任何一種鑑定。</p><h3>留意耐心與現金</h3><p>每位客人最多議價三回合。過低的出價會換來反價，耐心耗盡便會離席。談妥後選擇「爽快成交」，也可隨時拒收。</p><h3>打烊算帳</h3><p>典物在夜間自動轉售，符合當日行情者享有加成。每天扣除店租 150 金幣。星辰懷錶留作線索，無法轉售。進度隨交易自動儲存。</p></div>`);return;}
    if(a==="gallery"){gallery();return;}
    if(a.startsWith("ending-")){const id=a.slice(7),e=endings[id];if(archive.unlocked.includes(id))openModal(e[1],`<div class="eyebrow">${e[0]}</div><p>${e[3]}</p><div class="actions">${btn("gallery","返回圖鑑")}</div>`);return;}
    if(a==="catalog"){itemInfo(keys[0]);return;}
    if(a.startsWith("item-")){itemInfo(a.slice(5));return;}
    if(a==="rumor"){openModal(news[state.day-1][0],newsBody());return;}
    if(a==="start"&&memorySave){askRestart();return;}
    if(modal.open)modal.close();
    if(a==="title"){state=null;render();}
    else if(a==="new"||a==="start")newRun();
    else if(a==="continue"&&memorySave){state=structuredCopy(memorySave);render();}
    else if(a==="intro-next"&&state.phase==="intro"){if(state.intro===0)state.intro++;else state.phase="morning";save();render();}
    else if(a==="open-shop"&&state.phase==="morning")beginTrade();
    else if(state?.phase==="trade"){
      if(a.startsWith("appraise-"))appraise(Number(a.slice(-1)));
      else if(["gentle","hard","special","propose"].includes(a))bargain(a);
      else if(a==="custom"){state.trade.custom=!state.trade.custom;save();render();}
      else if(a==="buy"||a==="decline")finishTrade(a==="buy"?"bought":"declined");
    }
    else if(a==="next-customer"&&state.phase==="result")next();
    else if(a==="keep-watch"&&state.phase==="reveal")next();
    else if(a==="read-watch"&&state.phase==="reveal")showWatch();
    else if(a==="tomorrow"&&state.phase==="night")tomorrow();
    else if(a==="finish"&&state.phase==="collection")finish();
  }
  document.addEventListener("click",event=>{
    const button=event.target.closest("button[data-act]");
    if(!button||button.disabled)return;
    const action=button.dataset.act,oldPhase=state?.phase;
    if(!["sound","buy","decline","finish","hard","gentle","special","propose"].includes(action)&&!action.startsWith("appraise-"))PawnAudio.play("page");
    handle(action);
    if(oldPhase!==state?.phase)window.scrollTo(0,0);
  });
  document.addEventListener("input",event=>{
    if(event.target.id==="bid"){state.trade.offer=Number(event.target.value);document.querySelector("#offer-output").textContent=gold(state.trade.offer);}
  });
  modal.addEventListener("click",e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();}});
  const dust=document.querySelector("#dust");
  for(let i=0;i<23;i++){const mote=document.createElement("i");mote.style.cssText=`left:${(i*43.7)%100}%;top:${6+(i*13.7)%87}%;animation-delay:-${i*.93}s`;dust.appendChild(mote);}
  render();
})();
