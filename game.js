// ---------- state and saving ----------
const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const rnd = n => Math.floor(Math.random()*n);
const shuffle = a => { a = a.slice(); for (let i=a.length-1;i>0;i--) { const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } return a; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const KEY = 'spellcaster-quest-v1';
let heroes = [], H = null, view = 'title', B = null, db = null, uid = null, tts = null;
let prefs = {sfx:true, flash:false, voice:'buttery'}, draft = {name:'', robe:0, skin:1, grade:0, list:null, making:false}, sure = null;
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { heroes = s.heroes||[]; Object.assign(prefs, s.prefs); } } catch {}

const store = () => { try { localStorage.setItem(KEY, JSON.stringify({heroes, prefs})); } catch {} };
let writing = Promise.resolve();
const cloud = f => { if (db) writing = writing.then(f).catch(() => {}); };
function save() { H.t = Date.now(); store(); const h = JSON.parse(JSON.stringify(H)); cloud(() => db.doc(`data/users/${uid}/${h.id}`).set(h)); }
async function connect() {
  const c = window.claude; if (!c?.use) return;
  ttsReady = c.use('tts').then(t => { tts = t; voiceNote(); }).catch(() => {});
  try {
    const [d, u] = await Promise.all([c.use('db'), c.use('user')]); if (!d || !u) return;
    const id = await u.id(); if (!id) return;
    const snap = await d.collection('data/users/'+id).get();
    db = d; uid = id;
    for (const s of snap.docs) { const r = JSON.parse(JSON.stringify(s.data())); if (!r.id || !r.stars) continue;
      const i = heroes.findIndex(h => h.id===r.id);
      if (i<0) heroes.push(r); else if (r.t>heroes[i].t && heroes[i]!==H) heroes[i]=r; }
    store();
    for (const h of heroes) if (!snap.docs.some(s => s.data().id===h.id && s.data().t>=h.t)) { const k=JSON.parse(JSON.stringify(h)); cloud(() => d.doc(`data/users/${id}/${k.id}`).set(k)); }
    if (view==='title' && document.activeElement?.tagName!=='INPUT') draw();
  } catch {}
}

// ---------- sound and voice ----------
let ac;
function sfx(kind) {
  if (!prefs.sfx) return;
  try { ac = ac || new AudioContext(); ac.resume();
    const N = {tap:[[520,.05]], hit:[[300,.07],[180,.14]], good:[[523,.09],[659,.09],[784,.18]], bad:[[220,.14],[165,.22]], win:[[523,.12],[659,.12],[784,.12],[1047,.35]], buy:[[880,.07],[1175,.15]]}[kind];
    let t = ac.currentTime;
    for (const [f,d] of N) { const o=ac.createOscillator(), g=ac.createGain(); o.type=kind==='hit'||kind==='bad'?'sawtooth':'triangle'; o.frequency.value=f;
      g.gain.setValueAtTime(.11,t); g.gain.exponentialRampToValueAtTime(.001,t+d+.08); o.connect(g).connect(ac.destination); o.start(t); o.stop(t+d+.1); t+=d; }
  } catch {}
}
let ttsReady = Promise.resolve(), turnNo = 0, trouble = '';
// Best-sounding device voice first: the newer "natural" ones, then Google's and Apple's better ones.
const deviceVoice = () => { const score = v => (/natural|neural|premium|enhanced|siri/i.test(v.name)?8:0)+(/google|samantha|ava|allison|zoe|aria|jenny/i.test(v.name)?4:0)+(/en[-_]US/i.test(v.lang)?2:0)-(/espeak|compact|albert|fred|zarvox|bells|novelty/i.test(v.name)?9:0);
  return speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang)).sort((a,b) => score(b)-score(a))[0]; };
const browserSay = (parts) => new Promise((ok, no) => {
  const S = window.speechSynthesis; if (!S) return no();
  S.cancel(); let begun = false; const tm = setTimeout(() => { if (!begun) { S.cancel(); no(); } }, 2500);
  const v = deviceVoice();
  parts.forEach((p,i) => { const u = new SpeechSynthesisUtterance(p); u.lang='en-US'; if (v) u.voice=v; u.rate=.9;
    u.onstart = () => { begun=true; clearTimeout(tm); }; u.onerror = e => { clearTimeout(tm); /interrupted|canceled/.test(e.error)?ok():no(); };
    if (i===parts.length-1) u.onend=ok; S.speak(u); });
});
async function say(q, wordOnly) {
  if (prefs.flash) return flash(q);
  const W = q.w[0].toUpperCase()+q.w.slice(1);
  const text = wordOnly || !q.s ? W+'.' : `${W}. ${q.s.replace('~', q.w)} ${W}.`;
  try { await speak(text); } catch { if (B?.q===q && !q.done) flash(q, true); }
}
// Claude's voice when this page has it, else the device's own. Rejects only if neither can speak.
async function speak(text) {
  const me = ++turnNo;
  if (prefs.voice!=='device') {
    if (!tts) await Promise.race([ttsReady, wait(5000)]);
    if (me!==turnNo) return;
    if (tts) try { await tts.speak(text, {voice:prefs.voice, language:'en', rate:.95}); trouble=''; return; }
      catch (e) { if (me!==turnNo || e?.code==='viewer_stopped') return; trouble = e?.code==='not_granted' ? 'Claude’s voice is turned off for this page, so your device’s voice is reading.' : 'Claude’s voice is busy, so your device’s voice is reading for now.'; voiceNote(); }
  }
  await browserSay([text]);
}
function voiceNote() { const n=$('#vn'); if (n) n.textContent = prefs.voice==='device' ? '' : !tts ? 'Claude’s voices aren’t available here yet, so your device’s voice will read.' : trouble; }
const hush = () => { turnNo++; try { tts?.stop(); } catch {} try { speechSynthesis.cancel(); } catch {} };
let flashing = 0;
async function flash(q, noVoice, quick) { // show the word, then hide it
  const me = ++flashing, n = $('#clue'); if (!n) return;
  n.innerHTML = `<span class="bigword">${q.w}</span>`; note(noVoice ? 'No voice here, so look closely! The word will hide.' : 'Look closely! The word will hide.');
  await wait(quick ? 600 + q.w.length*70 : 1500 + q.w.length*180); // a peek is quick; a word nobody can hear stays longer
  if (me===flashing && B?.q===q && B.phase==='spell') { $('#clue').innerHTML = clue(q); note('Now spell it!'); }
}

// ---------- rules ----------
// w: word tier (3 = a word from the next grade up), cd: turns it rests, lv: level that unlocks it (the first three come from beating monsters)
const SPELLS = [{k:'spark',n:'Spark',p:2,w:0,t:'Easier word',cd:1},{k:'flame',n:'Fireball',p:3,w:1,t:'Medium word',cd:1},{k:'comet',n:'Comet',p:5,w:2,t:'Tricky word',cd:2},
 {k:'frost',n:'Frost',p:2,w:1,t:'Medium word',cd:3,lv:3,x:'next miss is safe'},{k:'heal',n:'Heal',p:1,w:1,t:'Medium word',cd:3,lv:5,x:'gives 1 heart'},{k:'thunder',n:'Thunder',p:7,w:2,t:'Tricky word',cd:3,lv:7},
 {k:'shower',n:'Star Shower',p:4,w:2,t:'Tricky word',cd:4,lv:9,x:'wakes resting spells'},{k:'dragon',n:'Dragon Fire',p:10,w:3,t:'Super tricky word',cd:4,lv:12}];
const has = i => i<3 ? i<known() : H.lv>=SPELLS[i].lv;
const mySpells = () => SPELLS.map((s,i) => has(i));
const lockText = i => i===1?'Beat 1 kind of monster':i===2?'Beat 3 kinds of monster':`Reach level ${SPELLS[i].lv}`;
const WARES = [
 {k:'oak',slot:'staff',n:'Oak staff',d:'Your first staff',c:0,v:0},{k:'crystal',slot:'staff',n:'Crystal staff',d:'+1 spell power',c:60,v:1},{k:'phoenix',slot:'staff',n:'Phoenix staff',d:'+2 spell power',c:180,v:2},{k:'star',slot:'staff',n:'Star staff',d:'+3 spell power',c:400,v:3},
 {k:'plain',slot:'hat',n:'Pointy hat',d:'A classic',c:0,v:0},{k:'crown',slot:'hat',n:'Crown hat',d:'+1 heart',c:80,v:1},{k:'moon',slot:'hat',n:'Moon hat',d:'+2 hearts',c:220,v:2},
 {k:'owl',slot:'pet',n:'Owl friend',d:'+1 hint in each battle',c:70,v:1},{k:'cat',slot:'pet',n:'Cat friend',d:'+2 hints in each battle',c:160,v:2},{k:'drake',slot:'pet',n:'Baby dragon',d:'+3 hints in each battle',c:350,v:3},
 // newer things go at the end: transfer codes store them by place in this list
 {k:'wyrm',slot:'staff',n:'Dragon staff',d:'+4 spell power',c:650,v:4},{k:'galaxy',slot:'staff',n:'Galaxy staff',d:'+5 spell power',c:1000,v:5},{k:'helm',slot:'hat',n:'Dragon hat',d:'+3 hearts',c:450,v:3},{k:'galaxy2',slot:'hat',n:'Galaxy hat',d:'+4 hearts',c:800,v:4},
 {k:'fox',slot:'pet',n:'Fox friend',d:'+4 hints in each battle',c:600,v:4},{k:'uni',slot:'pet',n:'Unicorn',d:'+5 hints in each battle',c:950,v:5}];
const RANKS = ['Apprentice','Spark Mage','Rune Reader','Spellwright','Storm Mage','High Wizard','Archmage','Grand Archmage'];
const rank = h => RANKS[Math.min(7, Math.floor((h.lv-1)/2))];
const bonus = s => WARES.find(w => w.k===H[s])?.v || 0;
const need = lv => 20+lv*12;
const wins = () => Object.keys(H.stars).length;
const beaten = g => !!H.stars[g+'-4'];
const realmOpen = g => g==='t' ? REALMS.some((r,i)=>beaten(i)) : g>4 ? g-5<H.start || beaten(g-5) : g<=H.start || beaten(g-1);
const nextRealm = g => { const i=PLAY.indexOf(g), o=PLAY.slice(i+1).concat(PLAY.slice(0,i)).filter(x=>gradeOf(x)>=H.start); return o.find(x=>realmOpen(x)&&!beaten(x)) ?? 't'; };
const known = () => H.start>0 || wins()>=3 ? 3 : wins()>=1 ? 2 : 1;
const tricky = () => Object.keys(H.w).filter(w => H.w[w].m && H.w[w].run<2);
const ALL = {}; WORDS.forEach((g,i) => g.forEach((t,j) => t.forEach(x => ALL[x.w]={...x,g:i,r:j})));
const topGrade = () => { let g=H.start; while (g<4 && H.stars[g+'-4']) g++; return g; };


const hmax = () => 5+bonus('hat')+Math.floor(H.lv/4);
const now = () => performance.now();

// ---------- the world ----------
let W = null, S = null;            // the built map, and this child's saved progress in it
let me = {x:0,y:0,fx:0,fy:0,dir:'down',flip:false,go:null}, path = [], goalEnt = null, held = [], D = null;
let fx = [], cam = {x:0,y:0,lift:0}, T = 48, toastT = 0;
const canvas = document.createElement('canvas'); canvas.id='world'; const cx = canvas.getContext('2d');

function enter(g, fresh) {
  hush(); B=null; D=null; H.realm=g; H.world=H.world||{}; const tw=g==='t', floor=tw?(H.tower=H.tower||1):0;
  if (tw && H.world.t?.floor!==floor) delete H.world.t;
  S=H.world[g]=H.world[g]||{met:tw,side:0,page:false,guard:false,gates:{},got:{},...(tw?{floor}:{})};
  H.hp = Math.min(H.hp||hmax(), hmax()); W = tw ? buildWorld(TOWER_LOOK[(floor-1)%10],floor) : buildWorld(g); W.grade = tw ? Math.min(4,H.start+Math.floor((floor-1)/3)) : gradeOf(g);
  W.ents = W.ents.filter(e => !(e.k==='coin'&&S.got[e.id]) && !(e.k==='item'&&S.side>=2) && !(e.id==='guard'&&S.guard) && !(e.id==='dragon'&&won()));
  W.ents.forEach(e => { e.fx=e.x; e.fy=e.y; e.next=now()+hash(e.x,e.y)*2000; e.calm=0; });
  if (won()) addPortal();
  const p = !fresh && S.pos && W.isF(...S.pos) && !entAt(...S.pos) ? S.pos : W.start; put_(p[0],p[1]); cam.x=me.fx; cam.y=me.fy;
  path=[]; held=[]; fx=[]; view='world'; draw(); save(); toast(tw?`Tower floor ${floor}`:REALMS[g].name);
  if (!H.news) { H.news=2; save(); if (wins()>4) talk('Your owl', svgWrap(PETS.owl,'-4 -4 58 58'), [`Whoo! Big news, ${H.name}! Five new worlds have appeared.`, 'There is also an endless tower to climb. Open the Map to visit them!']); }
}
const won = () => W.floor ? !!S.won : beaten(W.g);
const lit = () => ['s0','s1','s2'].filter(k=>S.got[k]).length;
const put_ = (x,y) => Object.assign(me,{x,y,fx:x,fy:y,go:null});
const addPortal = () => { const n=W.N[6]; W.ents.push({k:'portal',x:n.x,y:n.y,fx:n.x,fy:n.y}); };
const pages = () => W.floor ? lit() : (S.side===3)+S.page+S.guard+(W.need>3&&lit()===3);
const stoneGoal = () => [`Light the rune stones: ${lit()} of 3`, find(e=>e.k==='stone'&&!S.got[e.id])];
const shut = id => !S.gates[id];
function entAt(x,y) { return W.ents.find(e => e.k==='gate' ? shut(e.id)&&e.cells.some(c=>c[0]===x&&c[1]===y) : e.k==='coin' ? false : e.y===y&&(e.x===x||(e.wide&&e.x+1===x))); }
const find = f => W.ents.find(f);

// What to do next, and where: drives the quest line and the arrow.
function quest() {
  const t=TALE[W.g], npc=w=>find(e=>e.who===w), portal=()=>['Step into the portal', find(e=>e.k==='portal')];
  if (W.floor) { const [s,e]=stoneGoal(); if (lit()<3) return e.n===3&&shut('a') ? ['Fix the broken bridge', W.gates.a] : [s,e];
    return shut('d') ? ['Open the tower gate', W.gates.d] : !won() ? [`Beat ${REALMS[W.g].foes[find(e=>e.id==='dragon').s][1]}!`, find(e=>e.id==='dragon')] : portal(); }
  if (!S.met) return [`Talk to ${t.elder}`, npc('elder')];
  if (S.side===0) return [`${t.side} needs help`, npc('side')];
  if (S.side===1) return [`Find the ${t.it}`, find(e=>e.k==='item')];
  if (S.side===2) return [`Take the ${t.it} to ${t.side}`, npc('side')];
  if (!S.page) return shut('a') ? ['Fix the broken bridge', W.gates.a] : ['Open the chest with a lost page', find(e=>e.id==='page')];
  if (W.need>3 && lit()<3) return stoneGoal();
  if (!S.guard) return [`Win the page from ${REALMS[W.g].foes[3][1]}`, find(e=>e.id==='guard')];
  if (shut('d')) return ['Open the dragon’s gate', W.gates.d];
  if (!won()) return [`Face ${t.dragon}!`, find(e=>e.id==='dragon')];
  return portal();
}

function interact(e) {
  path=[]; goalEnt=null; held=[]; const t=TALE[W.g], art=w=>folk(W.g,w);
  if (e.k==='npc' && e.who==='elder') {
    if (!S.met) return talk(t.elder, art('elder'), [`Welcome to ${t.place}, ${H.name}!`, ...(W.set?[`The dragon ${t.dragon} tore up the Lost Storybook! Four of its pages are missing.`, 'Find all four pages. One will appear when you light the 3 rune stones.']:[`The dragon ${t.dragon} gobbled up our words. Three pages of the Great Spellbook are lost.`, 'Find all three pages. They will open the dragon’s gate.']), `Start with ${t.side}, here in the village. Follow the gold arrow!`], () => { S.met=true; save(); });
    return talk(t.elder, art('elder'), [won() ? 'You beat the dragon! You are a hero to us all.' : `You have ${pages()} of ${W.need} pages. Next: ${quest()[0]}.`, 'If you get hurt, drink from the fountain.']);
  }
  if (e.k==='npc' && e.who==='shop') return go('shop');
  if (e.k==='npc') {
    if (S.side===0) return talk(t.side, art('side'), [t.ask], () => { S.side=1; S.met=true; save(); });
    if (S.side===1) return talk(t.side, art('side'), [`Have you seen my ${t.it}? Follow the gold arrow.`]);
    if (S.side===2) return talk(t.side, art('side'), [t.ty], () => { S.side=3; sfx('win'); save(); gotPage(); });
    return talk(t.side, art('side'), ['Thank you again, wizard! Good luck out there.']);
  }
  if (e.k==='fountain') { H.hp=hmax(); sfx('buy'); save(); hud(); return toast('Splash! Your hearts are full.'); }
  if (e.k==='item') { W.ents.splice(W.ents.indexOf(e),1); S.side=2; sfx('win'); save(); hud(); return toast(`You found the ${t.it}!`); }
  if (e.k==='portal') { if (W.floor) { H.tower=W.floor+1; return enter('t'); } return enter(nextRealm(W.g), true); }
  if (e.k==='stone') { if (S.got[e.id]) return toast('This stone is glowing.');
    return startLock(e, e.i, 2, 'Spell the word to light the rune stone!', () => { S.got[e.id]=1; if (lit()<3) toast(`The stone glows! ${lit()} of 3`); else if (W.floor) toast('All 3 stones glow! Go to the tower gate.'); else gotPage(); }); }
  if (e.k==='gate') {
    if (e.id==='d' && pages()<W.need) return talk(W.floor?'The tower gate':'The dragon’s gate', svgWrap(W_SVG.gate), [`The gate is sealed. It needs ${W.need} ${W.floor?'glowing rune stones':'lost pages'}. You have ${pages()}.`]);
    const how = {a:'Spell the word to mend the bridge!',b:'Spell the word to melt the thorns!',d:'The gate shimmers! Spell the word to open it.'}[e.id];
    return startLock(e, e.id==='b'?2:1, e.id==='a'?1:2, how, () => { S.gates[e.id]=1; toast({a:'The bridge is fixed!',b:'The thorns are gone!',d:'The gate is open!'}[e.id]); });
  }
  if (e.k==='chest') { if (S.got[e.id]) return toast('This chest is empty.');
    return startLock(e, e.id==='secret'?2:e.id==='page'?1:0, 1, 'Spell the word to open the chest!', () => { S.got[e.id]=1;
      if (e.id==='page') { S.page=true; gotPage(); } else { const c=(e.id==='secret'?40:15)+W.grade*5; H.coins+=c; const p=e.id==='secret'&&H.potions<5; if (p) H.potions++; toast(`You found ${c} coins${p?' and a potion':''}!`); } }); }
  if (e.k==='foe') return startFoe(e);
}
const gotPage = () => { hud(); toast(pages()===W.need ? `That is all ${W.need} pages! Go to the dragon’s gate.` : `You got a lost page! ${pages()} of ${W.need}`); };

// ---------- moving ----------
const DIRS = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const busy = () => view!=='world' || B || D || document.querySelector('dialog[open]');
function route(tx,ty) { // breadth-first; the last cell may be something to bump into
  const from=me.go||[me.x,me.y], MW=W.w, key=(x,y)=>y*MW+x, prev=new Map([[key(...from),-1]]), q=[from];
  while (q.length) { const [x,y]=q.shift(); if (x===tx&&y===ty) { const out=[]; let k=key(x,y); while (prev.get(k)!==-1) { out.unshift([k%MW,Math.floor(k/MW)]); k=prev.get(k); } return out; }
    for (const [dx,dy] of Object.values(DIRS)) { const X=x+dx,Y=y+dy,k=key(X,Y); if (prev.has(k)||!W.isF(X,Y)||(entAt(X,Y)&&!(X===tx&&Y===ty))) continue; prev.set(k,key(x,y)); q.push([X,Y]); } }
  return null;
}
function walkTo(px,py) {
  const X=Math.floor(px),Y=Math.floor(py), e=entAt(X,Y)||entAt(X,Y+1)||find(e=>e.k==='foe'&&Math.hypot(e.fx+.5-px,e.fy+.2-py)<(e.s===4?1.7:.8));
  let to = e ? [e.k==='gate'?e.cells[0]:[e.x,e.y]].flat() : [X,Y]; goalEnt=e||null;
  if (e?.k==='gate') { let b=null; for (const c of e.cells) { const r=route(...c); if (r&&(!b||r.length<b.length)) b=r; } path=b||[]; return; }
  let r = route(...to); if (!r) for (const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0],[1,1],[-1,1],[1,-1],[-1,-1]]) { r=route(to[0]+dx,to[1]+dy); if (r) break; }
  path = r||[];
}
function tryStep(x,y) {
  const dx=x-me.x, dy=y-me.y; me.dir = dy<0?'up':dy>0?'down':dx<0?'left':'right'; if (dx) me.flip=dx<0;
  if (!W.isF(x,y)) { path=[]; return; }
  const e=entAt(x,y); if (e) return interact(e); me.go=[x,y];
}
function update(dt) {
  if (me.go) { const [tx,ty]=me.go, s=dt*5.2, dx=tx-me.fx, dy=ty-me.fy, d=Math.hypot(dx,dy);
    if (d<=s) { me.x=me.fx=tx; me.y=me.fy=ty; me.go=null; arrive(); } else { me.fx+=dx/d*s; me.fy+=dy/d*s; } }
  if (busy()) return;
  if (!me.go) { if (held.length) { path=[]; const [dx,dy]=DIRS[held[held.length-1]]; tryStep(me.x+dx,me.y+dy); }
    else if (path.length) { const p=path.shift(); if (Math.abs(p[0]-me.x)+Math.abs(p[1]-me.y)===1) tryStep(...p); else path=[]; } }
  const n=now();
  for (const e of W.ents) if (e.k==='foe') {
    if (e.go) { const [tx,ty]=e.go, s=dt*(e.see?2.3:1.5), dx=tx-e.fx, dy=ty-e.fy, d=Math.hypot(dx,dy); if (d<=s) { e.fx=tx; e.fy=ty; e.go=null; } else { e.fx+=dx/d*s; e.fy+=dy/d*s; } }
    if (e.still || n<e.calm) { e.see=false; continue; }
    const gap=Math.abs(e.x-me.x)+Math.abs(e.y-me.y); e.see = gap<=4;
    if (gap<=1 && !e.go && !busy()) { interact(e); return; }
    if (e.go || (!e.see && n<e.next)) continue;
    e.next=n+900+Math.random()*1500; const home=W.N[e.n];
    const o=Object.values(DIRS).map(([dx,dy])=>[e.x+dx,e.y+dy]).filter(([x,y])=>W.isF(x,y)&&!entAt(x,y)&&!(x===me.x&&y===me.y)&&!(me.go&&x===me.go[0]&&y===me.go[1])&&Math.hypot(x-home.x,y-home.y)<home.r+1);
    if (!o.length) continue; const c = e.see ? o.sort((a,b)=>Math.hypot(a[0]-me.x,a[1]-me.y)-Math.hypot(b[0]-me.x,b[1]-me.y))[0] : o[rnd(o.length)]; [e.x,e.y]=c; e.go=c;
  }
}
function arrive() { S.pos=[me.x,me.y]; const i=W.ents.findIndex(e=>e.k==='coin'&&e.x===me.x&&e.y===me.y);
  if (i>=0) { S.got[W.ents[i].id]=1; W.ents.splice(i,1); H.coins+=2; sfx('buy'); fx.push({t:'pop',s:'+2',x:me.x,y:me.y,at:now(),c:'#ffd23f'}); store(); hud(); } }

// ---------- spelling moments ----------
const blank = o => ({g:W.grade,set:W.set,s:0,pool:null,cool:SPELLS.map(()=>0),used:[],again:[],turn:0,miss:0,streak:0,hints:1+bonus('pet'),phase:'pick',q:null,msg:'',...o});
function startFoe(e, pool) {
  const mmax = pool ? Math.min(8,pool.length)*3 : [4,6,7,10,18][e.s]+W.grade*2+(W.set===1?3:0)+Math.min(24,W.floor); me.flip=e.fx<me.fx; me.dir='down';
  B = blank({kind:'foe',ent:e,s:e.s,pool:pool||null,mhp:mmax,mmax,name:pool?'Practice Golem':REALMS[W.g].foes[e.s][1]}); sfx('hit'); panel();
}
function startLock(e, r, s, how, win) { B = blank({kind:'lock',ent:e,s,r,how,win}); ask(r); }
function ask(r, sp=0) { B.turn++; const w=chooseWord(r); B.used.push(w); B.q=makeQ(w,r); B.q.sp=sp; B.phase='spell'; B.msg=''; sfx('tap'); panel(); say(B.q); }
function chooseWord(r) {
  const due = B.again.find(a => a.at<=B.turn && (B.pool || a.r===r));
  if (due) { B.again.splice(B.again.indexOf(due),1); return due.w; }
  let list = B.pool || (r===3 ? WORDS[Math.min(4,B.g+1)][B.g<4?1:2] : B.set===2 ? WORDS[B.g][r] : B.set ? WORDS[B.g][r].slice(14) : WORDS[B.g][r].slice(0,14)).map(x => x.w);
  let fresh = list.filter(w => !B.used.includes(w)); if (!fresh.length) { B.used = B.used.filter(w => !list.includes(w)); fresh = list; }
  const tr = tricky().filter(w => fresh.includes(w)); if (tr.length && Math.random()<.5) return tr[rnd(tr.length)];
  const seen = w => { const x=H.w[w]; return x ? x.c+x.m : 0; }, low = Math.min(...fresh.map(seen));
  const c = fresh.filter(w => seen(w)<=low); return c[rnd(c.length)];
}
// Difficulty d climbs with realm, stage and spell, and drifts with how the child is doing.
function makeQ(w, r) {
  const d = (B.pool ? topGrade()*5+1 : B.g*5+B.s+(B.set?2:0)) + (r>=2?1:0) + H.adapt, L = w.length;
  const q = {w, s:ALL[w]?.s||'', r, tries:0, peek:false, peeks:3, keys:d>=12, open:d>=22, slots:[], bank:[], done:false};
  let give = [];
  if (d<=1) { const order = [...w].map((c,i)=>i).sort((a,b) => ('aeiou'.includes(w[b])?1:0)-('aeiou'.includes(w[a])?1:0) || a-b); give = order.slice(d<=0?Math.max(1,Math.floor(L/3)):Math.ceil(L/2)); }
  else if (d===2 || (d>=12 && d<=14)) give=[0];
  q.slots = q.open ? [] : [...w].map((c,i) => give.includes(i) ? {c,b:-1,lock:true} : {c:'',b:-1,lock:false});
  if (!q.keys) { const n = d<=1?1 : d<=3?0 : d===4?1 : d<=7?2 : d<=9?3 : 4;
    const extra = shuffle([...'aeioustrnlchmp'].filter(c => !w.includes(c))).slice(0,n);
    let t=0; do q.bank = shuffle([...w].filter((c,i)=>!give.includes(i)).concat(extra)).map(c=>({c,used:false})); while (q.bank.map(b=>b.c).join('')===w && t++<9); }
  return q;
}
function pick(r) {
  if (B.phase!=='pick' || !has(r) || B.cool[r]>0) return;
  B.cool = B.cool.map(c => Math.max(0,c-1)); if (known()>1 || r>2) B.cool[r]=SPELLS[r].cd; ask(SPELLS[r].w, r);
}
const free = s => { if (s.b>=0) B.q.bank[s.b].used=false; s.c=''; s.b=-1; s.bad=false; };
function put(c, bi=-1) {
  const q=B.q; if (B.phase!=='spell') return;
  if (!q.keys && bi<0) { bi=q.bank.findIndex(b => b.c===c && !b.used); if (bi<0) return; }
  if (q.open && !q.slots.some(s=>!s.c)) { if (q.slots.length>=16) return; q.slots.push({c:'',b:-1,lock:false}); }
  const s=q.slots.find(s=>!s.c); if (!s) return;
  s.c=c; s.b=bi; if (bi>=0) q.bank[bi].used=true; sfx('tap'); panel();
}
function back() { const q=B.q; for (let i=q.slots.length-1;i>=0;i--) if (q.slots[i].c && !q.slots[i].lock) { unput(i); return; } }
function unput(i) { const q=B.q, s=q.slots[i]; if (!s || s.lock || !s.c) return; free(s); if (q.open) q.slots.splice(i,1); panel(); }
function hint() {
  const q=B.q; if (!B.hints || B.phase!=='spell') return;
  if (q.open) { q.open=false; const old=q.slots; q.slots=[...q.w].map((c,i)=>old[i]?.c===c?old[i]:{c:'',b:-1,lock:false}); }
  const i=q.slots.findIndex((s,i)=>s.c!==q.w[i]); if (i<0) return note('Your letters all look right. Cast it!','ok');
  const s=q.slots[i], c=q.w[i]; free(s);
  if (!q.keys) { let b=q.bank.findIndex(b=>b.c===c&&!b.used); if (b<0) { const o=q.slots.find((x,j)=>j!==i&&!x.lock&&x.c===c&&x.c!==q.w[j]); if (o) { b=o.b; free(o); } } if (b>=0) { q.bank[b].used=true; s.b=b; } }
  s.c=c; s.lock=true; B.hints--; sfx('buy'); panel();
}
async function cast() {
  const q=B.q, b=B; if (B.phase!=='spell' || !q.slots.length || q.slots.some(s=>!s.c)) return;
  flashing++;
  const right = q.slots.map(s=>s.c).join('')===q.w, rec = H.w[q.w] = H.w[q.w] || {c:0,m:0,run:0};
  if (right) {
    q.done=true; hush(); const clean = q.tries===0 && !q.peek;
    if (clean) { B.streak++; rec.c++; rec.run++; H.good=(H.good||0)+1; if (H.good>=4) { H.good=0; H.adapt=Math.min(3,H.adapt+1); } } else B.streak=0;
    const sp=SPELLS[q.sp]; let p = sp.p+bonus('staff'); if (!clean) p=Math.ceil(p/2); const combo=B.streak>=3&&B.kind==='foe'; if (combo) p++;
    H.xp += 3+(B.pool?H.start:B.g)*2+q.r*2; B.phase='wait'; B.msg = combo?`${B.streak} in a row! Extra power!`:clean?'Perfect spelling!':'You got it!';
    sfx('good'); panel(); save();
    const e=B.ent, k=B.kind==='foe'?sp.k:'spark', z={t:'zap',k,x0:me.fx,y0:me.fy-.7,x1:e.fx,y1:e.fy-.6,at:now(),d:620,z:k==='dragon'?2:k==='thunder'?1.6:1};
    if (k==='thunder') { z.x0=e.fx; z.y0=e.fy-4; } fx.push(z); if (k==='shower') for (const i of [1,2,3]) fx.push({...z,x0:e.fx-3+i*1.5,y0:e.fy-4,x1:e.fx+(i-2)*.5,at:now()+i*90,d:530});
    await wait(620); if (B!==b) return;
    sfx('hit'); fx.push({t:'burst',x:e.fx,y:e.fy-.5,at:now()});
    if (B.kind==='foe') { e.hit=now(); B.mhp=Math.max(0,B.mhp-p); fx.push({t:'pop',s:'-'+p,x:e.fx,y:e.fy-1,at:now(),c:'#fff'});
      if (sp.k==='frost') B.frozen=true; if (sp.k==='shower') B.cool=B.cool.map((c,i)=>i===q.sp?c:0);
      if (sp.k==='heal' && H.hp<hmax()) { H.hp++; fx.push({t:'pop',s:'+1',x:me.fx,y:me.fy-1,at:now(),c:'#8ff0b0'}); hud(); } }
    await wait(750); if (B!==b) return;
    if (B.kind==='lock') { const w=B.win; B=null; levelUp(); w(); save(); panel(); hud(); return; }
    if (B.mhp<=0) return beat(); B.phase='pick'; B.msg=''; panel(); return;
  }
  q.tries++; sfx('bad');
  if (q.tries===1) {
    q.open=false; const old=q.slots; old.forEach((s,i)=>{ if (i>=q.w.length || s.c!==q.w[i]) free(s); });
    q.slots=[...q.w].map((c,i)=>old[i]?.c ? {...old[i],lock:true} : {c:'',b:-1,lock:false});
    B.msg='So close! The green letters are right. Fix the rest.'; panel('bad'); say(q,true); return;
  }
  q.done=true; rec.m++; rec.run=0; B.miss++; B.streak=0; H.good=0; H.adapt=Math.max(-3,H.adapt-1);
  B.again.push({w:q.w,r:q.r,at:B.turn+3}); B.phase='learn';
  B.safe=B.kind==='foe'&&!!B.frozen; if (B.safe) B.frozen=false; else if (B.kind==='foe') { H.hp--; B.ent.lunge=now(); fx.push({t:'pop',s:'-1',x:me.fx,y:me.fy-1,at:now(),c:'#ff8f9c'}); }
  save(); panel(); hud(); say(q,true);
}
function next() { if (B.phase!=='learn') return; hush();
  if (B.kind==='lock') return ask(B.r);
  if (H.hp<=0) { H.hp=hmax(); B=null; W.ents=W.ents.filter(e=>!e.temp); put_(...W.start); S.pos=W.start; save(); return talk('Your owl', svgWrap(PETS.owl,'-4 -4 58 58'), ['Whoo! That was close. I flew you back to safety.', 'Your hearts are full again. You learned new words, so you will be stronger now!']); }
  B.phase='pick'; B.msg=''; panel(); }
function leave() { hush(); const e=B.ent; e.calm=now()+7000; W.ents=W.ents.filter(e=>!e.temp); B=null; panel(); hud(); }
function drink() { if (!H.potions || H.hp>=hmax()) return; H.potions--; H.hp=Math.min(hmax(),H.hp+2); sfx('buy'); save(); hud(); if (B) panel(); }
function levelUp(before=mySpells()) { let up=false; while (H.xp>=need(H.lv)) { H.xp-=need(H.lv); H.lv++; up=true; } const n=[]; if (up) { H.hp=hmax(); n.push(`Level ${H.lv}! You are a ${rank(H)}. Your hearts are full.`); } SPELLS.forEach((s,i) => { if (has(i) && !before[i]) n.push(`You learned a new spell: ${s.n}!`); }); n.forEach(toast); return n; }
function beat() {
  const e=B.ent, g=W.g, gr=W.grade, name=B.name, st=B.miss===0?3:B.miss<=2?2:1, before=mySpells(), pool=B.pool, c=pool?8:4+gr*2+e.s*3+(e.s===4?30:0)+(W.floor&&e.id?10:0);
  W.ents.splice(W.ents.indexOf(e),1); fx.push({t:'burst',x:e.fx,y:e.fy-.5,at:now(),big:1}); H.coins+=c; B=null; sfx('win');
  if (!pool && !W.floor) { const k=g+'-'+e.s; H.stars[k]=Math.max(H.stars[k]||0,st); }
  toast(`${name} is beaten! You got ${c} coins.`); levelUp(before);
  if (e.id==='guard') { S.guard=true; gotPage(); }
  if (W.floor && e.id==='dragon') { S.won=true; addPortal(); toast(`Floor ${W.floor} is clear! The portal goes up.`); }
  else if (e.id==='dragon') { const nx=nextRealm(g); addPortal(); save(); panel(); hud(); return talk(TALE[g].dragon, foe(g,4), [g>4?'Oh, bother! You can have the pages. I only wanted someone to read me a story.':'Ouch! Fine, take your words back. They tickled my tummy anyway.', ...(REALMS.every((r,i)=>gradeOf(i)<H.start||beaten(i))?[`You did it, ${H.name}! Every book is whole again, and you are the greatest wizard of all!`]:[]), nx==='t'?'A portal to the Endless Tower is open. How high can you climb?':`A portal to ${REALMS[nx].name} is open!`]); }
  save(); panel(); hud();
}

// ---------- drawing the world ----------
const cache = new Map();
function spr(key, make, w, h) { // SVG string to a sharp bitmap, made once per size
  const dpr=Math.min(2,devicePixelRatio||1), k=key+'|'+Math.round(w); if (cache.has(k)) return cache.get(k);
  cache.set(k,null); const im=new Image(), pw=Math.round(w*dpr), ph=Math.round(h*dpr);
  im.onload=()=>{ const c=document.createElement('canvas'); c.width=pw; c.height=ph; c.getContext('2d').drawImage(im,0,0,pw,ph); cache.set(k,c); };
  im.src='data:image/svg+xml,'+encodeURIComponent(make().replace('<svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${pw}" height="${ph}"`)); return null;
}
let last=0, VW=0, VH=0;
function size() { const r=canvas.parentElement?.getBoundingClientRect(); if (!r?.width) return; const dpr=Math.min(2,devicePixelRatio||1); if (VW===r.width&&VH===r.height&&canvas.width===Math.round(r.width*dpr)) return;
  VW=r.width; VH=r.height; canvas.width=Math.round(VW*dpr); canvas.height=Math.round(VH*dpr); T=Math.round(Math.max(42,Math.min(66,VW/17))); }
function frame(t) {
  requestAnimationFrame(frame); const dt=Math.min(.05,(t-last)/1000); last=t; if (view!=='world'||!W||!canvas.isConnected) return;
  size(); update(dt); if (view==='world') paint(t);
}
function paint(t) {
  const dpr=Math.min(2,devicePixelRatio||1), g=W.g, r=REALMS[g], land=LAND[g], still=calm(), P=$('#panel'), ph=P&&!P.hidden?P.offsetHeight:0;
  const fight=B?.ent, wx=fight?(me.fx+fight.fx)/2:me.fx, wy=fight?(me.fy+fight.fy)/2-.5:me.fy; cam.x+=(wx-cam.x)*.12; cam.y+=(wy-cam.y)*.12; cam.lift+=((ph/2)-cam.lift)*.15;
  const top=$('.hud')?.offsetHeight||0, ox=VW/2-(cam.x+.5)*T, oy=(VH+top)/2-cam.lift-(cam.y+.5)*T, X=x=>x*T+ox, Y=y=>y*T+oy;
  cx.setTransform(dpr,0,0,dpr,0,0); cx.fillStyle=r.dark; cx.fillRect(0,0,VW,VH);
  const x0=Math.floor(-ox/T)-1, x1=x0+Math.ceil(VW/T)+3, y0=Math.floor(-oy/T)-1, y1=y0+Math.ceil(VH/T)+4, list=[];
  const blobs=(col,rad,test)=>{ cx.fillStyle=col; cx.beginPath(); for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) if (test(x,y)) { cx.moveTo(X(x+.5)+rad*T,Y(y+.5)); cx.arc(X(x+.5),Y(y+.5),rad*T,0,7); } cx.fill(); };
  const river=(x,y)=>W.gates.a.cells.some(c=>c[0]===x&&c[1]===y);
  blobs(r.ground,.82,W.isF); blobs(land.path,.73,(x,y)=>W.cell(x,y)===2);
  blobs(land.shore,.86,(x,y)=>W.cell(x,y)===3||river(x,y)); blobs(land.water,.73,(x,y)=>W.cell(x,y)===3||river(x,y));
  cx.strokeStyle=land.shore; cx.lineWidth=3; cx.lineCap='round';
  for (let y=y0;y<=y1;y++) for (let x=x0;x<=x1;x++) { const c=W.cell(x,y), h=hash(x,y,3);
    if (c===3 && h<.3) { const s=still?0:Math.sin(t/700+h*40)*4; cx.beginPath(); cx.moveTo(X(x+.25)+s,Y(y+.5)); cx.quadraticCurveTo(X(x+.4)+s,Y(y+.38),X(x+.6)+s,Y(y+.5)); cx.stroke(); }
    if (c===1 && h<.34 && !river(x,y)) { const px=X(x+.2+h*1.7),py=Y(y+.3+hash(x,y,4)*.4); if (h<.12) { cx.fillStyle=['#fff','#ffd9ec','#ff8f6b','#ffb03a','#fff3b0','#fff','#a9d4ee','#ff8f6b','#d9c4ff','#ff8a5c'][g]; for (let i=0;i<4;i++) { cx.beginPath(); cx.arc(px+Math.cos(i*1.57)*T*.06,py+Math.sin(i*1.57)*T*.06,T*.05,0,7); cx.fill(); } cx.fillStyle='#ffd23f'; cx.beginPath(); cx.arc(px,py,T*.04,0,7); cx.fill(); }
      else { cx.fillStyle=r.dark; cx.beginPath(); cx.moveTo(px-T*.1,py+T*.08); cx.lineTo(px-T*.05,py-T*.08); cx.lineTo(px,py+T*.04); cx.lineTo(px+T*.06,py-T*.1); cx.lineTo(px+T*.1,py+T*.08); cx.fill(); } }
    if (c===0 && !river(x,y)) { const edge=W.isF(x-1,y)||W.isF(x+1,y)||W.isF(x,y-1)||W.isF(x,y+1); if (edge||hash(x,y,8)<.62) { const v=hash(x,y,5)<.68?0:1, k=1.3+hash(x,y,6)*.3; list.push([y+.4,()=>img('p'+g+v,()=>svgWrap(sh+PROPS[g][v]),x+(hash(x,y,7)-.5)*.25,y,k,k*1.26)]); } } }
  if (!shut('a')) { cx.fillStyle='#8a5a34'; for (const [x,y] of W.gates.a.cells) cx.fillRect(X(x)-1,Y(y)-1,T+2,T+2); cx.fillStyle='#c48a4e'; for (const [x,y] of W.gates.a.cells) for (let i=0;i<3;i++) cx.fillRect(X(x)-1,Y(y+i/3)+1,T+2,T/3-3); }
  else for (const [x,y] of W.gates.a.cells) if (hash(x,y,9)<.55) { cx.save(); cx.translate(X(x+.5),Y(y+.5)); cx.rotate(hash(x,y,10)*1.6-.8); cx.fillStyle='#8a5a34'; cx.fillRect(-T*.42,-T*.08,T*.84,T*.24); cx.fillStyle='#c48a4e'; cx.fillRect(-T*.42,-T*.12,T*.84,T*.2); cx.restore(); } // floating broken planks
  // draws a picture w tiles wide, standing on cell x,y
  function img(key,make,x,y,w,h,o={}) { const s=spr(key,make,w*T,h*T); if (!s) return; const px=X(x+.5),py=Y(y+.96); cx.save(); cx.translate(px+(o.dx||0),py-(o.up||0)); if (o.flip) cx.scale(-1,1); if (o.rot) cx.rotate(o.rot); if (o.sq) cx.scale(1/o.sq,o.sq); cx.drawImage(s,-w*T/2,-h*T,w*T,h*T); cx.restore(); }
  const tag=(s,x,y,c='#fff')=>{ cx.font=`700 ${Math.max(13,T*.28)}px Andika,sans-serif`; cx.textAlign='center'; const w=cx.measureText(s).width+14,h=Math.max(20,T*.4),px=Math.max(w/2+4,Math.min(VW-w/2-4,X(x+.5))),py=Y(y); cx.fillStyle='#073b40'; cx.beginPath(); cx.roundRect(px-w/2,py-h,w,h,7); cx.fill(); cx.fillStyle=c; cx.textBaseline='middle'; cx.fillText(s,px,py-h/2+1); };
  const part=B?.kind==='foe'?Math.sign(fight.fx-me.fx)*T*(fight.s>2?.6:.32):0;
  const [,aim]=quest(), tags=[], near=e=>Math.abs(e.fx-me.fx)+Math.abs(e.fy-me.fy)<3.2;
  for (const e of W.ents) { const bob=still?0:Math.sin(t/320+e.x*2); let f=null, z=e.fy+.5;
    if (e.k==='house') f=()=>img('h'+g+e.v,()=>house(g,e.v),e.x+.5,e.y,2.7,2.56);
    else if (e.k==='fountain') f=()=>img('fo',()=>svgWrap(W_SVG.fountain),e.x,e.y,1.5,1.89);
    else if (e.k==='npc') { f=()=>img('n'+g+e.who,()=>folk(g,e.who),e.x,e.y,1.15,1.5,{sq:1+bob*.012}); if (near(e)) tags.push([e.who==='shop'?'Shop':TALE[g][e.who],e.fx,e.fy-.65]); }
    else if (e.k==='chest') f=()=>img(S.got[e.id]?'co':'cc',()=>svgWrap(W_SVG[S.got[e.id]?'chestopen':'chest']),e.x,e.y,1,1.26);
    else if (e.k==='item') f=()=>img('i'+g,()=>svgWrap(W_SVG[TALE[g].item]),e.x,e.y,.95,1.2,{up:3+bob*3});
    else if (e.k==='stone') f=()=>img(S.got[e.id]?'sl':'st',()=>svgWrap(W_SVG[S.got[e.id]?'stonelit':'stone']),e.x,e.y,1.05,1.32);
    else if (e.k==='portal') f=()=>img('po',()=>svgWrap(W_SVG.portal),e.x,e.y,1.7,2.14,{sq:1+bob*.02});
    else if (e.k==='coin') { z=e.fy; f=()=>img('coin',()=>IC.coin,e.x,e.y,.42,.42,{up:T*.22+bob*3}); }
    else if (e.k==='gate') { if (!shut(e.id)) { if (e.id==='a') continue; continue; } if (e.id==='a') continue;
      for (const [x,y] of e.cells) list.push([y+.45,()=>e.id==='b'?img('th',()=>svgWrap(W_SVG.thorn),x,y,1.25,1.57):img('wa',()=>svgWrap(W_SVG.wall),x,y,1.08,1.36)]); if (e.id==='d') { z=Math.max(...e.cells.map(c=>c[1]))+.6; f=()=>img('dg',()=>svgWrap(W_SVG.gate),e.x,z-.6,2.3,2.9); } }
    else if (e.k==='foe') { const w=e.s===4?3.4:e.s===3?1.9:1.4, dh=now()-(e.hit||-1e4), dl=now()-(e.lunge||-1e4), dx=dh<350?Math.sin(dh/25)*7:dl<450?Math.sin(dl/450*Math.PI)*(me.fx-e.fx)*T*.6:0;
      f=()=>img('f'+g+e.s,()=>foe(g,e.s),e.fx,e.fy,w,w,{dx:dx+(e===fight?part:0),up:e.go?Math.abs(Math.sin(t/110))*T*.09:0,sq:1+bob*.02,flip:me.fx>e.fx}); if (e===fight&&B.frozen) list.push([z+.01,()=>img('ice',()=>svgWrap(W_SVG.ice),e.fx,e.fy,w*.95,w*.95,{dx:part})]); if (e.see&&!B) tags.push(['!',e.fx,e.fy-w+.95,'#ffd23f']); }
    if (f) list.push([z,f]); }
  const look=[H.robe,H.skin,H.staff,H.hat,H.pet].join(), up=me.dir==='up'&&!B, step=me.go?Math.sin(t/75):0;
  list.push([me.fy+.52,()=>img((up?'hb':'hf')+look,()=>up?heroBack(H):hero(H),me.fx,me.fy,1.5,1.82,{dx:-part,flip:me.flip,rot:step*.05,up:me.go?Math.abs(step)*T*.06:0})]);
  list.sort((a,b)=>a[0]-b[0]).forEach(l=>l[1]());
  if (aim) { const by=aim.k==='foe'&&aim.s===4?2.6:aim.k==='foe'?1.2:aim.k==='npc'&&near(aim)?1.15:.75, b=still?0:Math.sin(t/250)*5, sx=X(aim.x+.5), sy=Y(aim.y-by)+b, lo=top+34, hi=VH-ph-30, off=sx<24||sx>VW-24||sy<lo||sy>hi;
    if (!B&&!D) { cx.save(); if (off) { const a=Math.atan2(Y(aim.y+.5)-Y(me.fy),sx-X(me.fx+.5)); cx.translate(X(me.fx+.5)+Math.cos(a)*T*1.7,Y(me.fy)+Math.sin(a)*T*1.7); cx.rotate(a-Math.PI/2); } else cx.translate(sx,sy-10);
      cx.beginPath(); cx.moveTo(0,20); cx.lineTo(17,-1); cx.lineTo(7,-1); cx.lineTo(7,-17); cx.lineTo(-7,-17); cx.lineTo(-7,-1); cx.lineTo(-17,-1); cx.closePath(); cx.lineJoin='round'; cx.lineWidth=6; cx.strokeStyle='#073b40'; cx.stroke(); cx.fillStyle='#ffd23f'; cx.fill(); cx.restore(); } }
  if (!B) tags.forEach(a=>tag(...a));
  if (B?.kind==='foe') { const e=B.ent, w=e.s===4?3.4:e.s===3?1.9:1.4, bw=Math.max(90,T*2), px=X(e.fx+.5)-bw/2, py=Math.max(top+72,Y(e.fy+.8-w)); tag(B.name,e.fx,(py-oy)/T-.06); cx.fillStyle='#02272b'; cx.beginPath(); cx.roundRect(px,py,bw,13,6); cx.fill(); cx.fillStyle='#ff6476'; cx.beginPath(); cx.roundRect(px+2,py+2,Math.max(0,(bw-4)*B.mhp/B.mmax),9,4); cx.fill(); }
  fx=fx.filter(f=>t-f.at<(f.d||900));
  for (const f of fx) { if (t<f.at) { if (f.t==='zap'&&f.at-t>20) continue; } const p=Math.max(0,(t-f.at)/(f.d||900));
    if (f.t==='zap') { const zs=T*.95*(f.z||1), s=spr('z'+f.k,()=>IC[f.k],zs,zs); if (s) { const x=X(f.x0+(f.x1-f.x0)*p+.5), y=Y(f.y0+(f.y1-f.y0)*p+.3)-Math.sin(p*Math.PI)*T*.7; cx.save(); cx.translate(x,y); cx.rotate(/spark|flame|frost/.test(f.k)?p*6:0); cx.drawImage(s,-zs/2,-zs/2,zs,zs); cx.restore(); } }
    if (f.t==='burst') for (let i=0;i<(f.big?16:9);i++) { const a=i*.7,d=p*T*(f.big?1.7:1); cx.globalAlpha=1-p; cx.fillStyle=['#ffd23f','#fff','#ff6a4d'][i%3]; cx.beginPath(); cx.arc(X(f.x+.5)+Math.cos(a)*d,Y(f.y+.5)+Math.sin(a)*d,T*.11*(1-p*.5),0,7); cx.fill(); cx.globalAlpha=1; }
    if (f.t==='pop') { cx.font=`400 ${T*.7}px "Berkshire Swash",serif`; cx.textAlign='center'; cx.textBaseline='middle'; cx.lineJoin='round'; cx.lineWidth=7; cx.strokeStyle='#10292c'; const y=Y(f.y)-p*T*.7; cx.globalAlpha=p>.6?(1-p)*2.5:1; cx.strokeText(f.s,X(f.x+.5),y); cx.fillStyle=f.c; cx.fillText(f.s,X(f.x+.5),y); cx.globalAlpha=1; } }
}

// ---------- screens ----------
const stars = n => `<span class="stars" role="img" aria-label="${n} of 3 stars">${[0,1,2].map(i=>IC.star.replace('class="ic"',`class="ic${i<n?'':' off'}"`)).join('')}</span>`;
const act = (a,v='') => `data-a="${a}" data-v="${v}"`;
const hearts = () => `<span class="hearts" role="img" aria-label="${H.hp} of ${hmax()} hearts">${Array.from({length:hmax()},(_,i)=>IC.heart.replace('class="ic"',`class="ic${i<H.hp?'':' off'}"`)).join('')}</span>`;
function top_() { return `<div class="top"><button class="btn" ${act('back2')}>Back to the quest</button><span class="stat" style="margin-left:auto" aria-label="${H.coins} coins">${IC.coin}${H.coins}</span></div>`; }
const SCREENS = {
 title() {
  const make = draft.making || !heroes.length;
  return `<main class="title">${scene(0)}<div class="show"><h1>Spellcaster Quest</h1><p>Dragons gobbled up the words from the Great Spellbook. Spell them right to win them back!</p><div class="duo"><div>${hero({robe:draft.robe,skin:draft.skin,staff:'crystal',hat:'plain',pet:'owl'})}</div><div>${foe(0,4)}</div></div></div>
  <div class="card">${!make ? `<h2>Who is playing?</h2><div class="saved">${heroes.map(h=>`<div><button class="pick" ${act('load',esc(h.id))}>${hero(h)}<span><b>${esc(h.name)}</b><small>Level ${+h.lv}, ${Object.keys(h.stars).length} battles won</small></span></button><button class="quiet" ${act('del',esc(h.id))}>${sure===h.id?'Tap again to delete':'Delete'}</button></div>`).join('')}</div><div class="row"><button class="btn" ${act('making',1)}>New wizard</button><button class="btn alt" ${act('codeIn')}>I have a code</button></div>`
  : `<h2>Make your wizard</h2><label for="nm">Wizard name</label><input type="text" id="nm" maxlength="14" autocomplete="off" placeholder="A nickname is great" value="${esc(draft.name)}">
   <span class="lab">Robe</span><div class="row">${ROBES.map((c,i)=>`<button class="sw" style="background:${c}" aria-label="${['Red','Blue','Green','Orange','Purple'][i]} robe" aria-pressed="${draft.robe===i}" ${act('robe',i)}></button>`).join('')}</div>
   <span class="lab">Skin</span><div class="row">${SKINS.map((c,i)=>`<button class="sw" style="background:${c}" aria-label="Skin tone ${i+1}" aria-pressed="${draft.skin===i}" ${act('skin',i)}></button>`).join('')}</div>
   <span class="lab">Start at grade</span><div class="gr">${[0,1,2,3,4].map(i=>`<button aria-label="Grade ${i+1}" aria-pressed="${draft.grade===i}" ${act('grade',i)}>${i+1}</button>`).join('')}</div>
   <div class="row" style="margin-top:20px"><button class="btn go" ${act('create')}>Start the quest</button>${heroes.length?`<button class="quiet" ${act('making','')}>Go back</button>`:`<button class="btn alt" ${act('codeIn')}>I have a code</button>`}</div>`}</div></main>`; },
 map() { const band=(g,open,sc,name,sub,pic,line)=>`<section class="realm${open?'':' shut'}${open&&g!=='t'&&!beaten(g)?' todo':''}">${sc}<header><h2>${name}</h2><span>${sub}</span></header><div class="trip"><div class="who2">${pic}</div><span>${line}</span>${open?`<button class="btn" ${act('travel',g)}>${H.realm===g?'You are here':'Go here'}</button>`:`<span class="lk">${IC.lock}</span>`}</div></section>`;
  return top_()+`<main>${PLAY.map(g=>{ const r=REALMS[g], open=realmOpen(g), w=H.world?.[g], n=w?(w.side===3)+w.page+w.guard+(g>4&&['s0','s1','s2'].every(k=>w.got[k])):0; return band(g,open,scene(g),r.name,`Grade ${gradeOf(g)+1} words`,foe(g,4),!open?`Beat ${REALMS[g>4?g-5:g-1].foes[4][1]} to come here.`:beaten(g)?`${r.foes[4][1]} is beaten!`:!w?'A new place to explore!':`${n} of ${g>4?4:3} pages found`); }).join('')}
  ${band('t',realmOpen('t'),scene(4).replaceAll('sk4','skt'),'Endless Tower','A new map on every floor',svgWrap(W_SVG.tower),realmOpen('t')?`You are on floor ${H.tower||1}. It gets harder as you climb!`:'Beat any dragon to come here.')}</main>`; },
 shop() { return top_()+`<main class="page"><h1>Wizard shop</h1><p>Beat monsters and open chests to earn coins. You have ${H.coins}.</p><div class="wares">
  <div class="ware">${IC.potion.replace('class="ic"','')}<b>Healing potion</b><span>Fills 2 hearts. You have ${H.potions} of 5.</span><button class="btn" ${act('buy','potion')} ${H.coins<15||H.potions>=5?'disabled':''}>${H.potions>=5?'Bag is full':'Buy for 15 coins'}</button></div>
  ${['staff','hat','pet'].flatMap(s=>WARES.filter(w=>w.slot===s)).map(w=>{ const own=H.own.includes(w.k), on=H[w.slot]===w.k, pic = w.slot==='pet' ? `<svg viewBox="-6 -6 62 56" aria-hidden="true">${PETS[w.k]}</svg>` : hero({...H,pet:null,[w.slot]:w.k}); return `<div class="ware">${pic}<b>${w.n}</b><span>${w.d}</span><button class="btn${own?' alt':''}" ${act(own?'wear':'buy',w.k)} ${on||(!own&&H.coins<w.c)?'disabled':''}>${on?(w.slot==='pet'?'With you':'Wearing it'):own?'Use this':`Buy for ${w.c} coins`}</button></div>`; }).join('').replaceAll('Wearing it','In use')}</div></main>`; },
 book() { const tr=tricky(), list=draft.list ?? (H.list||[]).join(', ');
  return top_()+`<main class="page"><h1>Word book</h1><p>A word is mastered when it is spelled right on the first try two times in a row.</p>
  <h2>My spells</h2><div class="known">${SPELLS.map((s,i)=>`<div class="${has(i)?'':'no'}">${has(i)?IC[s.k]:IC.lock}<span><b>${s.n}</b><br>${has(i)?`${s.t}, ${s.p+bonus('staff')} power${s.x?', '+s.x:''}`:lockText(i)}</span></div>`).join('')}</div>
  <h2>Words mastered</h2><div class="prog">${WORDS.map((g,i)=>{ const a=g.flat(), n=a.filter(x=>H.w[x.w]?.run>=2).length; return `<div><span>Grade ${i+1}</span><div class="m"><i style="width:${n/a.length*100}%"></i></div><b>${n} of ${a.length}</b></div>`; }).join('')}</div>
  <h2>Tricky words</h2>${tr.length?`<div class="chips">${tr.map(w=>`<span>${esc(w)}</span>`).join('')}</div><p style="margin-top:14px"><button class="btn go" ${act('duel','tricky')}>Practice these</button></p>`:'<p>None right now. Words that get missed twice in one turn will wait here for practice.</p>'}
  <h2>My own spelling list</h2><p>Grown-ups: type this week’s words from school, with commas or spaces between them.</p><p style="margin-top:8px"><textarea id="ls" rows="3" aria-label="My own spelling list" autocapitalize="off" spellcheck="true">${esc(list)}</textarea></p><p class="note" id="lsn" role="status"></p><button class="btn go" ${act('duel','list')}>Save and practice</button></main>`; },
 world() { return `<main id="stage"><div class="hud" id="hud"></div><div id="toasts" role="status"></div><div class="pad" aria-hidden="true">${['up','left','right','down'].map(d=>`<button tabindex="-1" data-d="${d}" class="${d}"><svg viewBox="0 0 24 24"><path d="M12 4l9 14H3z" fill="currentColor"/></svg></button>`).join('')}</div><div id="panel" hidden></div></main>`; }
};
function hud() { const n=$('#hud'); if (!n) return; n.innerHTML = `<div class="hrow"><div class="me">${hero(H)}<div><b>${esc(H.name)}, level ${H.lv}</b>${hearts()}<div class="xp" role="img" aria-label="${H.xp} of ${need(H.lv)} XP"><i style="width:${Math.min(100,H.xp/need(H.lv)*100)}%"></i></div></div></div>
  <span class="stat" aria-label="${H.coins} coins">${IC.coin}${H.coins}</span><span class="stat" aria-label="${pages()} of ${W.need} ${W.floor?'rune stones':'pages'}">${svgWrap(W_SVG[W.floor?'stonelit':'page'],'10 4 80 112').replace('<svg','<svg class="ic"')}${pages()}/${W.need}</span>
  <button ${act('drink')} aria-label="Drink a potion, ${H.potions} left" ${!H.potions||H.hp>=hmax()?'disabled':''}>${IC.potion}${H.potions}</button><button ${act('go','map')}>Map</button><button ${act('go','book')}>Words</button><button ${act('settings')} aria-label="Settings">${IC.gear}</button></div><div class="goal">${esc(quest()[0])}</div>`; }
function toast(s) { const n=$('#toasts'); if (!n) return; const d=document.createElement('div'); d.textContent=s; n.append(d); while (n.children.length>4) n.firstChild.remove(); setTimeout(()=>d.remove(),4200); }
function talk(name, pic, lines, after) { D={name,pic,lines,i:0,after}; panel(); }
function nextLine() { hush(); if (++D.i<D.lines.length) return panel(); const f=D.after; D=null; panel(); f?.(); hud(); }
const clue = q => q.s ? esc(q.s).replace('~','<span class="gap" role="img" aria-label="blank"></span>') : 'Listen, then spell the word.';
function note(t, c='') { const n=$('#note'); if (n) { n.textContent=t; n.className='note '+c; } }
function panel(cls) {
  const P=$('#panel'); if (!P) return; $('#stage').classList.toggle('talking',!!(B||D)); P.hidden=!(B||D); if (P.hidden) { P.innerHTML=''; return; }
  if (D) { P.innerHTML=`<div class="chat"><div class="face">${D.pic}</div><div role="status"><h2>${esc(D.name)}</h2><p>${esc(D.lines[D.i])}</p></div><div class="tools"><button class="btn alt" ${act('read')}>${IC.hear}Read to me</button><button class="btn go" ${act('line')}>${D.i<D.lines.length-1?'Next':'OK!'}</button></div></div>`; return; }
  const q=B.q; let h='';
  if (B.phase==='pick') { const next=SPELLS.findIndex((s,i)=>i>2&&!has(i)), show=SPELLS.map((s,i)=>i).filter(i=>i<3||has(i)||i===next);
    h = `<h2>Pick a spell</h2><div class="spells${show.length>3?' many':''}">${show.map(i=>{ const s=SPELLS[i], no=!has(i), rest=B.cool[i]>0; return `<button ${act('spell',i)} ${no||rest?'disabled':''}>${IC[s.k]}<b>${s.n}</b><small>${no?lockText(i):rest?'Resting':`${B.pool?'':s.t+', '}${s.p+bonus('staff')} power${s.x?', '+s.x:''}`}</small></button>`; }).join('')}</div>
    <div class="tools"><button class="btn alt" ${act('drink')} ${!H.potions||H.hp>=hmax()?'disabled':''}>${IC.potion}Potion (${H.potions})</button><button class="btn alt" ${act('leave')}>Step away</button></div>`; }
  else if (B.phase==='spell') { const nx=q.slots.findIndex(s=>!s.c), full=q.slots.length&&nx<0;
    h = `<p class="clue" id="clue">${clue(q)}</p><div class="tools"><button class="btn alt" ${act('hear')}>${IC.hear}${prefs.flash?'See it':'Hear it'}</button>${prefs.flash?'':`<button class="btn alt" ${act('peek')} ${q.peeks?'':'disabled'} title="Shows the word for a moment. The spell gets half power.">${IC.peek}Peek (${q.peeks})</button>`}<button class="btn alt" ${act('hint')} ${B.hints?'':'disabled'}>${IC.hint}Hint (${B.hints})</button></div>
    <div class="slots">${q.slots.map((s,i)=>`<button class="slot${s.lock?' lock':''}${i===nx?' next':''}" ${act('slot',i)} aria-label="${s.c?'Letter '+s.c:'Empty space'}">${s.c}</button>`).join('')}${q.open&&nx<0?'<span class="slot next"></span>':''}</div><p class="note ${cls||''}" id="note" role="status">${B.msg||B.how||''}</p>
    ${q.keys?`<div class="keys">${['qwertyuiop','asdfghjkl','zxcvbnm'].map(r=>`<div>${[...r].map(c=>`<button ${act('key',c)}>${c}</button>`).join('')}</div>`).join('')}</div>`:`<div class="bank">${q.bank.map((b,i)=>`<button class="tile" ${act('tile',i)} ${b.used?'disabled':''}>${b.c}</button>`).join('')}</div>`}
    <div class="tools">${B.kind==='lock'?`<button class="btn alt" ${act('leave')}>Step away</button>`:''}<button class="btn alt" ${act('back')}>Erase</button><button class="btn go" ${act('cast')} ${full?'':'disabled'}>Cast the spell!</button></div>`; }
  else if (B.phase==='wait') h = `<p class="bigword">${q.w}</p><p class="note ok" role="status">${B.msg}</p>`;
  else h = `<p class="note bad" role="status">The spell fizzled. It is spelled like this:</p><p class="bigword">${q.w}</p><p>${B.safe?'The monster was frozen, so you lost no heart! ':''}Say each letter out loud. This word may come back!</p><div class="tools"><button class="btn alt" ${act('hear')}>${IC.hear}Hear it</button><button class="btn go" ${act('next')}>I’ve got it</button></div>`;
  P.innerHTML = `<div class="in">${h}</div>`;
}
function draw() { document.body.classList.toggle('play',view==='world'); app.innerHTML = SCREENS[view](); if (view==='world') { $('#stage').prepend(canvas); VW=0; size(); hud(); panel(); } }
function go(v) { hush(); held=[]; path=[]; view=v; draw(); scrollTo(0,0); if (v==='map') $('.realm.todo')?.scrollIntoView({block:'center'}); }

// ---------- moving a wizard to another device ----------
let coming = null;
function showCode() {
  $('#set').close(); if (!H.tid) { H.tid=1+rnd(2**24-1); } save(); const code=heroToCode(H), web=!window.claude && /^http/.test(location.protocol);
  $('#mv').innerHTML = `<h2>Move ${esc(H.name)}</h2><p>On the other device, open the game and choose <b>I have a code</b>. Then paste or type this in.</p><textarea id="mo" readonly rows="4" aria-label="Transfer code">${code}</textarea><p class="note" id="mn" role="status"></p>
    <div class="row"><button class="btn go" ${act('copy','code')}>Copy code</button>${web?`<button class="btn" ${act('copy','link')}>Copy link</button>`:''}<button class="btn alt" ${act('shutMove')}>Done</button></div><p class="fine">This is a copy of ${esc(H.name)} as of now. Make a new code after playing more.</p>`;
  $('#mv').showModal();
}
async function copy(v) { const code=$('#mo').value, s=v==='link'?location.origin+location.pathname+'#w-'+code:code;
  try { await navigator.clipboard.writeText(s); $('#mn').textContent = v==='link'?'Link copied! Open it on the other device.':'Code copied!'; }
  catch { if (v==='link') $('#mo').value=s; $('#mo').select(); $('#mn').textContent='Press and hold, or Ctrl+C, to copy this.'; } }
function codeIn(text) {
  coming=null; $('#mv').innerHTML = `<h2>Bring your wizard</h2><label for="mc" style="display:block">Transfer code</label><textarea id="mc" rows="4" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Paste or type it here"></textarea><div id="mp" role="status"></div><div class="row"><button class="btn go" id="mb" ${act('bring')} disabled>Bring them here</button><button class="btn alt" ${act('shutMove')}>Cancel</button></div>`;
  if (!$('#mv').open) $('#mv').showModal(); $('#mc').value=text||draft.code||''; checkCode();
}
function checkCode() {
  const s=draft.code=$('#mc').value, c=coming=codeToHero(s.replace(/^.*#w-/s,'')), same=c&&heroes.find(h=>h.tid===c.tid); $('#mb').disabled=!c; $('#mb').textContent=same?'Replace':'Bring them here';
  $('#mp').innerHTML = c ? `<div class="found">${hero(c)}<span><b>${esc(c.name)}</b>, level ${c.lv}<br>${c.coins} coins, ${Object.keys(c.w).length} words practiced</span></div>${same?`<p class="note bad">${esc(same.name)}, level ${same.lv}, is already on this device and will be replaced by this one.</p>`:''}` : s.trim().length>19 ? '<p class="note bad">That code isn’t quite right. Check for a missing or wrong letter.</p>' : '';
}
function bring() { if (!coming) return; const c=coming, i=heroes.findIndex(h=>h.tid===c.tid); coming=null; draft.code='';
  c.id = i>=0 ? heroes[i].id : 'h'+Date.now().toString(36)+rnd(1e6).toString(36); if (i>=0) heroes[i]=c; else heroes.push(c); H=c; draft.making=false; $('#mv').close(); sfx('win'); enter(H.realm,true); toast(`Welcome, ${H.name}!`); }
function linkIn() { const m=location.hash.match(/^#w-([0-9A-Za-z-]+)$/); if (!m) return; try { history.replaceState(null,'',location.pathname+location.search); } catch {} document.querySelector('dialog[open]')?.close(); codeIn(m[1]); }

// ---------- input ----------
const DO = {
 robe:v=>{draft.robe=+v;draw();}, skin:v=>{draft.skin=+v;draw();}, grade:v=>{draft.grade=+v;draw();}, making:v=>{draft.making=!!v;draw();},
 create() { const n=draft.name.trim()||'Wizard'; H={id:'h'+Date.now().toString(36)+rnd(1e6).toString(36),name:n,robe:draft.robe,skin:draft.skin,start:draft.grade,lv:1,xp:0,coins:20,potions:1,own:['oak','plain'],staff:'oak',hat:'plain',pet:null,stars:{},w:{},list:[],news:2,adapt:0,good:0,t:0}; heroes.push(H); draft.making=false; draft.name=''; save(); sfx('win'); enter(H.start); },
 load(v) { H=heroes.find(h=>h.id===v); enter(H.realm ?? topGrade()); },
 del(v) { if (sure!==v) { sure=v; return draw(); } sure=null; heroes=heroes.filter(h=>h.id!==v); store(); cloud(()=>db.doc(`data/users/${uid}/${v}`).delete()); draw(); },
 showCode, copy, codeIn:()=>codeIn(), bring, shutMove() { draft.code=''; $('#mv').close(); }, go, back2:()=>go('world'), travel(v) { const g=v==='t'?v:+v; if (g===H.realm) go('world'); else if (realmOpen(g)) enter(g,true); },
 spell:v=>pick(+v), tile:v=>put(B.q.bank[v].c,+v), key:v=>put(v), slot:v=>B.phase==='spell'&&unput(+v), back, cast, next, hint, drink, leave, line:nextLine, read:()=>speak(D.lines[D.i]).catch(()=>toast('No voice is available here.')),
 hear:()=>say(B.q), peek() { const q=B.q; if (B.phase!=='spell' || !q.peeks || $('#clue .bigword')) return; q.peek=true; q.peeks--; hush(); panel(); flash(q,false,true); },
 buy(v) { if (v==='potion') { if (H.coins<15||H.potions>=5) return; H.coins-=15; H.potions++; } else { const w=WARES.find(w=>w.k===v); if (H.coins<w.c||H.own.includes(v)) return; H.coins-=w.c; H.own.push(v); H[w.slot]=v; } sfx('buy'); save(); draw(); },
 wear(v) { H[WARES.find(w=>w.k===v).slot]=v; sfx('tap'); save(); draw(); },
 duel(v) { let p; if (v==='tricky') p=tricky(); else { p=[...new Set($('#ls').value.toLowerCase().split(/[^a-z]+/).filter(w=>w.length>1&&w.length<16))].slice(0,40); if (!p.length) { $('#lsn').textContent='Type a few words first.'; return; } H.list=p; draft.list=null; save(); }
  go('world'); const c=[[2,0],[-2,0],[0,2],[0,-2],[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>[me.x+a,me.y+b]).find(([x,y])=>W.isF(x,y)&&!entAt(x,y))||[me.x,me.y]; const e={k:'foe',s:3,x:c[0],y:c[1],fx:c[0],fy:c[1],still:1,temp:1,calm:0,n:0}; W.ents.push(e); startFoe(e,p); },
 settings() { $('#sx').checked=prefs.sfx; $('#fl').checked=prefs.flash; $('#sw').hidden=$('#mvb').hidden=!H; const v=$(`[name=voice][value=${prefs.voice}]`); if (v) v.checked=true; voiceNote(); $('#set').showModal(); },
 close() { hush(); $('#set').close(); }, swap() { $('#set').close(); H=null; W=null; B=null; D=null; go('title'); }
};
document.addEventListener('click', e => { const b=e.target.closest('[data-a]'); if (b && !b.disabled) DO[b.dataset.a](b.dataset.v); });
document.addEventListener('input', e => { if (e.target.id==='nm') draft.name=e.target.value; if (e.target.id==='ls') draft.list=e.target.value; if (e.target.id==='mc') checkCode();
  if (e.target.name==='voice') { hush(); prefs.voice=e.target.value; store(); voiceNote(); speak('Castle. The queen lives in a stone castle.').catch(() => $('#vn').textContent='This voice can’t play here.'); }
  if (e.target.id==='sx') { prefs.sfx=e.target.checked; store(); } if (e.target.id==='fl') { prefs.flash=e.target.checked; store(); if (B) panel(); } });
const KEYS = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
document.addEventListener('keydown', e => {
  if (e.target.id==='nm' && e.key==='Enter') return DO.create();
  if (view!=='world' || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
  const onBtn = e.target.closest?.('button');
  if (D) { if ((e.key==='Enter'||e.key===' ') && !onBtn && !e.repeat) { e.preventDefault(); nextLine(); } return; }
  if (B) {
    if (B.phase==='pick' && /^[1-8]$/.test(e.key)) return pick(+e.key-1);
    if (B.phase==='spell') { if (e.repeat && e.key!=='Backspace') return; if (/^[a-z]$/i.test(e.key)) { e.preventDefault(); put(e.key.toLowerCase()); } else if (e.key==='Backspace') { e.preventDefault(); back(); } else if (e.key==='Enter' && !onBtn) { e.preventDefault(); cast(); } }
    else if (B.phase==='learn' && e.key==='Enter' && !onBtn) { e.preventDefault(); next(); }
    return; }
  const k=KEYS[e.key]||KEYS[e.key.toLowerCase()]; if (k) { e.preventDefault(); if (!e.repeat && !held.includes(k)) held.push(k); }
});
document.addEventListener('keyup', e => { const k=KEYS[e.key]||KEYS[e.key.toLowerCase()]; if (k) held=held.filter(h=>h!==k); });
addEventListener('blur', () => held=[]);
// Tap or hold on the ground to walk there; the arrow pad works too.
let down=null; const cellAt = e => { const r=canvas.getBoundingClientRect(), top=$('.hud')?.offsetHeight||0; return [(e.clientX-r.left-VW/2)/T+cam.x+.5, (e.clientY-r.top-(VH+top)/2+cam.lift)/T+cam.y+.5]; };
canvas.addEventListener('pointerdown', e => { if (busy()) return; e.preventDefault(); document.activeElement?.blur?.(); down={t:now()}; walkTo(...cellAt(e)); });
canvas.addEventListener('pointermove', e => { if (!down || busy() || goalEnt || now()-down.t<160) return; down.t=now(); walkTo(...cellAt(e)); });
for (const n of ['pointerup','pointercancel']) addEventListener(n, () => { down=null; if (padded) { held=held.filter(h=>h!==padded); padded=null; } });
let padded=null; document.addEventListener('pointerdown', e => { const b=e.target.closest?.('[data-d]'); if (b) { e.preventDefault(); padded=b.dataset.d; held.push(padded); } });
document.addEventListener('contextmenu', e => { if (e.target===canvas||e.target.closest?.('.pad')) e.preventDefault(); });

// ---------- start (a republished page puts the child back where they were) ----------
function boot(d) {
  if (!window.claude) { prefs.voice='device'; $('#set fieldset').hidden=true; } // Claude's voices exist only on claude.ai
  if (d?.draft) Object.assign(draft, d.draft);
  H = heroes.find(h => h.id===d?.hid) || null;
  if (H) { enter(H.realm ?? topGrade()); if (['map','shop','book'].includes(d.view)) go(d.view); } else draw();
  connect(); requestAnimationFrame(frame); linkIn();
}
addEventListener('hashchange', linkIn);
const hot = window.claude?.hot;
hot?.snapshot?.(() => { if (H) store(); return {hid:H?.id||null, view, draft}; });
if (hot?.ready) hot.ready(boot); else boot(hot?.data ?? {});
