"use strict";
const PawnAudio = (() => {
  let context, muted = false;
  try { muted = localStorage.getItem("starlight.sound") === "off"; } catch {}
  function init() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio && !context && !muted) context = new Audio();
      if (context?.state === "suspended") context.resume().catch(() => {});
    } catch {}
  }
  // Frequency, onset, duration, waveform, ending frequency.
  const sounds = {
    coin: [[1568,0,.09],[2093,.07,.16]],
    stamp: [[130,0,.18,"triangle",38],[66,.02,.2,"sine",32]],
    arcane: [[554,0,.35],[831,.1,.4],[1109,.19,.55],[1661,.28,.5]],
    lens: [[1150,0,.035,"triangle",470],[720,.045,.04]],
    page: [[370,0,.085,"triangle",85]],
    angry: [[138,0,.2,"sawtooth",98],[104,.22,.16,"triangle",75]],
    deal: [[523,0,.15],[659,.09,.16],[784,.18,.18],[1047,.28,.4]],
    decline: [[490,0,.18,"triangle",100]],
    victory: [[392,0,.4],[494,.1,.4],[587,.2,.45],[784,.3,.7]],
    defeat: [[349,0,.48],[311,.15,.5],[233,.28,.7]]
  };
  function play(key) {
    if (muted) return;
    init();
    if (!context) return;
    try {
      for (const [freq,delay,duration,wave="sine",end=freq] of sounds[key] || []) {
        const osc=context.createOscillator(), gain=context.createGain(), t=context.currentTime+delay;
        osc.type=wave; osc.frequency.setValueAtTime(freq,t); osc.frequency.exponentialRampToValueAtTime(end,t+duration);
        gain.gain.setValueAtTime(.0001,t); gain.gain.exponentialRampToValueAtTime(.065,t+.009);
        gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
        osc.connect(gain); gain.connect(context.destination); osc.start(t); osc.stop(t+duration+.01);
        osc.onended=()=>{osc.disconnect();gain.disconnect();};
      }
    } catch {}
  }
  function toggle() {
    muted=!muted;
    try { localStorage.setItem("starlight.sound",muted?"off":"on"); } catch {}
    if (muted) { try { context?.suspend().catch(()=>{}); } catch {} }
    else play("coin");
  }
  document.addEventListener("pointerdown",init,{once:true});
  document.addEventListener("keydown",init,{once:true});
  return { play,toggle,get muted(){return muted;} };
})();
