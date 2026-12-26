// Transfer codes: one wizard packed into letters and digits, with no server involved.
// A code holds the wizard, gear, stars, quests and which words are known. Words are stored by their place in words.js,
// so if words are removed or reordered there, raise CODE_V: old codes are then refused instead of misread.
// Version 1 (five worlds, 14 words in a tier, 10 things in the shop) can still be read.
const CODE_V = 2, B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', N64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 -';
const checksum = bits => { let c=0xffff; for (const b of bits) { const x=((c>>15)&1)^b; c=(c<<1)&0xffff; if (x) c^=0x1021; } return c; };

function heroToCode(h) {
  const bits=[], w=(v,n)=>{ v=Math.max(0,Math.min(2**n-1,Math.floor(v)||0)); for (let i=n-1;i>=0;i--) bits.push(Math.floor(v/2**i)%2); };
  w(CODE_V,3); w(h.tid,24);
  const plain=[...h.name].every(c=>N64.includes(c)), nm=plain?[...h.name].map(c=>N64.indexOf(c)):[...new TextEncoder().encode(h.name)];
  w(plain,1); w(nm.length,6); nm.forEach(c=>w(c,plain?6:8));
  w(h.robe,3); w(h.skin,2); w(h.start,3); w(h.realm==='t'?10:h.realm??h.start,4); w(h.lv,8); w(h.xp,12); w(h.coins,16); w(h.potions,3); w(h.adapt+3,3); w(h.good,2);
  WARES.forEach(x=>w(h.own.includes(x.k),1)); for (const s of ['staff','hat','pet']) w(WARES.findIndex(x=>x.k===h[s])+1,5);
  w(h.tower||0,12);
  for (let g=0;g<10;g++) { const s=h.world?.[g], any=s||[0,1,2,3,4].some(i=>h.stars[g+'-'+i]); w(!!any,1); if (!any) continue;
    for (let i=0;i<5;i++) w(h.stars[g+'-'+i],2);
    const q=s||{gates:{},got:{}}; [q.met].forEach(b=>w(!!b,1)); w(q.side,2); [q.page,q.guard,q.gates.a,q.gates.b,q.gates.d,q.got.meadow,q.got.secret,q.got.s0,q.got.s1,q.got.s2].forEach(b=>w(!!b,1)); }
  WORDS.forEach(g=>{ const st=g.flat().map(x=>{ const r=h.w[x.w]; return !r?0:r.run>=2?3:r.m?2:1; }), any=st.some(Boolean); w(any,1); if (any) st.forEach(v=>w(v,2)); });
  const list=h.list||[]; w(list.length,6); list.forEach(x=>{ w(x.length,4); [...x].forEach(c=>w(c.charCodeAt(0)-97,5)); });
  w(checksum(bits),16); while (bits.length%5) bits.push(0);
  let s=''; for (let i=0;i<bits.length;i+=5) s+=B32[parseInt(bits.slice(i,i+5).join(''),2)];
  return s.match(/.{1,4}/g).join('-');
}

// Returns a wizard, or null if the code is mistyped or incomplete.
function codeToHero(text) {
  const s=text.toUpperCase().replace(/O/g,'0').replace(/[IL]/g,'1').replace(/[^0-9A-Z]/g,''); if (s.length<20||s.length>1200||[...s].some(c=>!B32.includes(c))) return null;
  const bits=[...s].flatMap(c=>[4,3,2,1,0].map(i=>B32.indexOf(c)>>i&1)); let p=0;
  const r=n=>{ if (p+n>bits.length) throw Error('short'); let v=0; while (n--) v=v*2+bits[p++]; return v; };
  try {
    const v=r(3), old=v===1; if (v!==CODE_V && !old) return null; const wares=old?WARES.slice(0,10):WARES;
    const h={tid:r(24)}, plain=r(1), len=r(6), nm=Array.from({length:len},()=>r(plain?6:8)); h.name=plain?nm.map(c=>N64[c]).join(''):new TextDecoder().decode(new Uint8Array(nm));
    h.robe=r(3); h.skin=r(2); h.start=r(3); h.realm=r(old?3:4); if (h.realm===10) h.realm='t'; h.lv=r(8); h.xp=r(12); h.coins=r(16); h.potions=r(3); h.adapt=r(3)-3; h.good=r(2);
    h.own=wares.filter(()=>r(1)).map(x=>x.k); for (const k of ['staff','hat','pet']) h[k]=WARES[r(old?4:5)-1]?.k||null;
    if (!old) h.tower=r(12)||undefined; if (!old) h.news=2;
    h.stars={}; h.world={}; h.w={};
    for (let g=0;g<(old?5:10);g++) if (r(1)) { for (let i=0;i<5;i++) { const n=r(2); if (n) h.stars[g+'-'+i]=n; }
      const q=h.world[g]={met:!!r(1),side:r(2),page:!!r(1),guard:!!r(1),gates:{},got:{}}; for (const k of 'abd') if (r(1)) q.gates[k]=1; if (r(1)) q.got.meadow=1; if (r(1)) q.got.secret=1; if (!old) for (const k of ['s0','s1','s2']) if (r(1)) q.got[k]=1; if (q.page) q.got.page=1; }
    WORDS.forEach(g=>{ if (r(1)) g.flatMap(t=>old?t.slice(0,14):t).forEach(x=>{ const v=r(2); if (v) h.w[x.w]=[0,{c:1,m:0,run:1},{c:0,m:1,run:0},{c:2,m:0,run:2}][v]; }); });
    h.list=Array.from({length:r(6)},()=>Array.from({length:r(4)},()=>String.fromCharCode(97+r(5))).join(''));
    const end=p; if (r(16)!==checksum(bits.slice(0,end)) || bits.length-p>4) return null;
    if (h.robe>4||h.start>4||(h.realm!=='t'&&!(h.realm<10))||!h.lv||!h.name||!h.staff||!h.hat) return null;
    return h;
  } catch { return null; }
}
