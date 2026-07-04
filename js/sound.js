/* ============================================================
   AI CREATIVE MISSION — audio engine
   Primary: Howler.js playing real files from assets/audio/*.mp3
   Fallback: synthesized WebAudio tones, used automatically when
   a file is missing (404) so the kit still has SFX with no assets.
   Drop in real files (click.mp3, tick.mp3, success.mp3, levelup.mp3,
   boot.mp3, whoosh.mp3, complete.mp3, bgm.mp3) to upgrade instantly —
   no code changes needed.
   ============================================================ */
const ACMSound = (function(){
  const AUDIO_BASE = 'assets/audio/';
  const useHowler = typeof Howler !== 'undefined';

  // ---- WebAudio synth fallback ----
  let ctx = null;
  function ac(){
    if(!ctx){
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return null;
      ctx = new AC();
    }
    if(ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, opts){
    const c = ac(); if(!c) return;
    opts = opts || {};
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = opts.type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime + start);
    if(opts.slideTo) osc.frequency.linearRampToValueAtTime(opts.slideTo, c.currentTime + start + dur);
    const peak = opts.gain || 0.12;
    gain.gain.setValueAtTime(0.0001, c.currentTime + start);
    gain.gain.linearRampToValueAtTime(peak, c.currentTime + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(c.currentTime + start);
    osc.stop(c.currentTime + start + dur + 0.05);
  }
  const synth = {
    click: ()=> tone(720,0,.06,{type:'square',gain:.05}),
    tick: ()=> tone(1100,0,.03,{type:'square',gain:.03}),
    success: ()=>{ tone(520,0,.12); tone(780,.1,.14); tone(1040,.2,.22,{slideTo:1200}); },
    levelup: ()=> [440,554,659,880,1108].forEach((f,i)=> tone(f, i*.09, .28, {type:'triangle', gain:.09, slideTo:f*1.02})),
    boot: ()=> [300,300,300].forEach((f,i)=> tone(f, i*.16, .07, {type:'square', gain:.06})),
    whoosh: ()=> tone(180,0,.5,{type:'sawtooth',gain:.05,slideTo:900}),
    complete: ()=> [523,659,784,1046].forEach((f,i)=> tone(f, i*.12, .3, {type:'triangle', gain:.1}))
  };

  // ---- Howler-backed players, one Howl per sound, fallback wired per-instance ----
  const howls = {};
  function make(name){
    return ()=>{
      if(!useHowler || howls[name] === null){ synth[name](); return; }
      if(howls[name] === undefined){
        howls[name] = new Howl({
          src:[AUDIO_BASE+name+'.mp3'],
          volume: 0.7,
          onloaderror: ()=>{ howls[name] = null; synth[name](); }
        });
      }
      howls[name].play();
    };
  }

  let bgmHowl;
  function bgmPlay(){
    if(!useHowler) return;
    if(bgmHowl === undefined){
      bgmHowl = new Howl({ src:[AUDIO_BASE+'bgm.mp3'], loop:true, volume:0.22, onloaderror: ()=>{ bgmHowl = null; } });
    }
    if(bgmHowl) bgmHowl.play();
  }
  function bgmStop(){ if(bgmHowl) bgmHowl.stop(); }
  function bgmToggle(){
    if(bgmHowl === undefined){ bgmPlay(); return; }
    if(!bgmHowl) return;
    if(bgmHowl.playing()) bgmHowl.pause(); else bgmHowl.play();
  }
  function bgmIsOn(){ return !!(bgmHowl && bgmHowl.playing()); }

  function unlock(){
    ac();
    if(useHowler && Howler.ctx && Howler.ctx.state === 'suspended') Howler.ctx.resume();
  }

  return {
    click: make('click'), tick: make('tick'), success: make('success'), levelup: make('levelup'),
    boot: make('boot'), whoosh: make('whoosh'), complete: make('complete'),
    bgmPlay, bgmStop, bgmToggle, bgmIsOn,
    unlock
  };
})();
