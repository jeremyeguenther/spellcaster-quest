// Builds each realm's top-down map: clearings joined by paths, with everything that stands in them.
// Clearings: 0 village, 1 meadow, 2 crossroads, 3 page chest, 4 lost item, 5 guardian, 6 dragon lair, 7 secret. Paths: [from, to, gate]
const L = [
 {n:[[8,28,5],[21,25,4],[22,14,4],[36,15,3],[35,27,3.5],[8,14,4],[22,5,3.5],[8,5,2.5]], p:[[0,1],[1,2],[2,3,'a'],[1,4],[2,5],[2,6,'d'],[5,7,'b']]},
 {n:[[22,29,5],[22,17,4],[34,15,4],[36,26,3],[8,26,3.5],[8,13,4],[34,5,3.5],[21,5,2.5]], p:[[0,1],[1,2],[2,3,'a'],[1,4],[1,5],[2,6,'d'],[1,7,'b']]},
 {n:[[8,8,5],[21,9,4],[35,9,4],[22,20,3],[35,21,3.5],[8,22,4],[22,30,3.5],[36,31,2.5]], p:[[0,1],[1,2],[1,3,'a'],[2,4],[0,5],[3,6,'d'],[4,7,'b']]},
 // bigger maps for the second worlds; clearing 8 is one more place to explore
 {w:52,h:44,n:[[9,35,5],[25,33,4.5],[25,20,4.5],[41,20,3.5],[42,34,4],[9,20,4.5],[25,6,3.5],[9,7,3],[41,8,3.5]], p:[[0,1],[1,2],[2,3,'a'],[1,4],[2,5],[2,6,'d'],[5,7,'b'],[3,8]]},
 {w:52,h:44,n:[[26,37,5],[26,23,4.5],[41,23,4.5],[42,37,3.5],[9,36,4],[9,22,4.5],[41,7,3.5],[9,7,3],[25,8,4]], p:[[0,1],[1,2],[2,3,'a'],[0,4],[1,5],[2,6,'d'],[5,7,'b'],[1,8]]}
];
const PLAN = [[0,0,0],[1,0,0],[2,0,0],[0,1,0],[1,1,1],[3,0,0],[4,0,0],[3,1,0],[4,1,0],[3,1,1]]; // layout, flip x, flip y
const hash = (x,y,k=0) => { let n = Math.imul(x+31,374761393)^Math.imul(y+17,668265263)^Math.imul(k+7,974634777); n = Math.imul(n^n>>>13,1274126177); return ((n^n>>>16)>>>0)/4294967296; };
const TALE = [
 {elder:'Elder Oakly', side:'Baker Bo', item:'kitten', it:'lost kitten', place:'the Whispering Woods', dragon:'Gobbleleaf',
  ask:'My kitten ran off and I miss her so much! Will you look for her?', ty:'You found my kitten! I found this page in my flour. You can have it!'},
 {elder:'Miner Flint', side:'Tilly Torch', item:'lantern', it:'glowing lantern', place:'the Crystal Caves', dragon:'Shardfang',
  ask:'I dropped my lantern and it is so dark in here! Can you find it?', ty:'Now I can see again! Look what was in the dark. A page for you!'},
 {elder:'Captain Shelly', side:'Finn Fisher', item:'pearl', it:'giant pearl', place:'the Lost Lagoon', dragon:'Tidemaw',
  ask:'The waves carried away my giant pearl. Could you search the beach for it?', ty:'My pearl, safe and sound! This soggy page washed up in my net. It is yours!'},
 {elder:'Smith Cinda', side:'Cook Pepper', item:'kettle', it:'copper kettle', place:'Ember Peak', dragon:'Scorchscale',
  ask:'A rumble shook the mountain and my copper kettle rolled away. Would you fetch it?', ty:'Wonderful, soup is back on the menu! I was about to light the fire with this page. Take it!'},
 {elder:'Sage Nova', side:'Stargazer Sol', item:'comet', it:'fallen star', place:'the Star Citadel', dragon:'Muddle the Great',
  ask:'A star has fallen from its constellation. Without it, the sky is incomplete. Can you recover it?', ty:'The constellation is complete again! The star was guarding this page. It belongs with you.'},
 {elder:'Granny Sprinkle', side:'Kid Toffee', item:'puppy', it:'lost puppy', place:'the Candy Meadow', dragon:'Sweetfang',
  ask:'My puppy ran away to look for treats. Can you help me find him?', ty:'You found my puppy! He dug up this page. Good dog! It is for you.'},
 {elder:'Papa Icicle', side:'Little Holly', item:'mittens', it:'red mittens', place:'the Frosty Fields', dragon:'Frostbite',
  ask:'Brrr! I lost my red mittens and my hands are so cold. Can you look for them?', ty:'My hands are warm again! This page was frozen in the ice. Take it!'},
 {elder:'Queen Saffron', side:'Trader Zane', item:'jug', it:'blue water jug', place:'the Sunny Sands', dragon:'Sandstorm',
  ask:'My blue water jug fell off my camel. Everyone is thirsty! Can you find it?', ty:'Fresh water for everyone! I found this page buried in the sand. It is yours.'},
 {elder:'Old Fernwick', side:'Marsh Molly', item:'frog', it:'frog prince', place:'the Murky Marsh', dragon:'Mirejaw',
  ask:'The frog prince hopped away in the mist, and he is terribly afraid of snakes. Will you rescue him?', ty:'Your highness, you are safe! He was sitting on this page like a throne. Please take it.'},
 {elder:'Mayor Copperton', side:'Tinker Penny', item:'gear', it:'golden gear', place:'the Clockwork City', dragon:'Cogscale',
  ask:'The great clock has stopped because its golden gear is missing. Could you retrieve it?', ty:'Listen, the clock is ticking again! This page was jammed in the machinery. You have earned it.'}
];
const TOWER_LOOK = [0,6,2,8,4,5,1,7,3,9];

// floor: a tower floor, built from its number so it is always the same map
function buildWorld(look, floor=0) {
  const g = floor ? 100+floor : look, [li,fx,fy] = floor ? [Math.floor(hash(floor,1)*5),hash(floor,2)<.5,hash(floor,3)<.5] : PLAN[look];
  const base = L[li], MW = base.w||44, MH = base.h||36, set2 = !floor && look>4, grid = new Uint8Array(MW*MH), at = (x,y) => y*MW+x;
  const N = base.n.map(([x,y,r]) => ({x:fx?MW-1-x:x, y:fy?MH-1-y:y, r}));
  const disc = (cx,cy,r,v,k=0) => { for (let y=2;y<MH-2;y++) for (let x=2;x<MW-2;x++) if (Math.hypot(x-cx,y-cy) < r+(k?(hash(x,y,g)-.5)*k:0)) grid[at(x,y)] = v; };
  N.forEach(n => disc(n.x,n.y,n.r,1,.8));
  const gates = [];
  base.p.forEach(([a,b,id],i) => { const A=N[a], B=N[b], len=Math.hypot(B.x-A.x,B.y-A.y), nx=-(B.y-A.y)/len, ny=(B.x-A.x)/len, amp=(id?.4:1.5)*(i%2?1:-1);
    const pt = t => { const w=Math.sin(t*Math.PI)*amp*Math.sin(t*5+1); return [A.x+(B.x-A.x)*t+nx*w, A.y+(B.y-A.y)*t+ny*w]; };
    for (let t=0;t<=1;t+=.5/len) { const [x,y]=pt(t); disc(x,y,1.15,2); }
    if (id) gates.push({id, c:pt((A.r+(len-A.r-B.r)/2)/len)}); });
  for (let y=0;y<MH;y++) for (let x=0;x<MW;x++) if (!grid[at(x,y)] && Math.sin(x*.42+g*2)*Math.cos(y*.37+g)+.35*Math.sin(x*.9+y*.7) > .62) grid[at(x,y)] = 3;
  const W = {g:look, floor, set:floor?2:set2?1:0, need:set2?4:3, w:MW, h:MH, grid, N, ents:[], gates:{}, start:null}, used = new Set();
  const isF = (x,y) => x>=0&&y>=0&&x<MW&&y<MH&&(grid[at(x,y)]===1||grid[at(x,y)]===2);
  gates.forEach(({id,c}) => { const cells=[]; for (let y=0;y<MH;y++) for (let x=0;x<MW;x++) if (isF(x,y) && Math.hypot(x-c[0],y-c[1])<1.75) { cells.push([x,y]); used.add(at(x,y)); }
    const e = {k:'gate', id, x:Math.round(c[0]), y:Math.round(c[1]), cells}; W.gates[id]=e; W.ents.push(e); });
  // nearest free cell to a wish, off the path so nothing ever plugs a route
  const spot = (n,dx,dy,wide,path) => { let best=null, bd=1e9; for (let y=0;y<MH;y++) for (let x=0;x<MW;x++) { const ok = (X)=>isF(X,y)&&(path||grid[at(X,y)]===1)&&!used.has(at(X,y));
      if (!ok(x)||(wide&&!ok(x+1))||Math.hypot(x-N[n].x,y-N[n].y)>N[n].r+.5) continue; const d=Math.hypot(x-N[n].x-dx,y-N[n].y-dy); if (d<bd) { bd=d; best=[x,y]; } }
    if (!best) throw Error('no spot '+g+' '+n); used.add(at(...best)); if (wide) used.add(at(best[0]+1,best[1])); return best; };
  const add = (k,n,dx,dy,o={}) => { const [x,y]=spot(n,dx,dy,o.wide,o.path); const e={k,x,y,n,...o}; W.ents.push(e); return e; };
  if (!floor) { add('house',0,-3,-3,{wide:1,v:0}); add('house',0,2,-3,{wide:1,v:1}); }
  add('fountain',0,-1.5,-.5); add('npc',0,2,-1.5,{who:'shop'}); if (!floor) { add('npc',0,-3,1,{who:'elder'}); add('npc',0,3,2,{who:'side'}); }
  W.start = spot(0,0,1.5,0,1);
  const foe = (n,dx,dy,s,o={}) => add('foe',n,dx,dy,{s,path:1,...o});
  foe(1,2,-1.5,0); foe(1,-2,2,1); foe(2,-2,1.5,1); foe(2,2,-1.5,2); foe(3,1,1,0); foe(4,-1.5,1,2); 
  if (floor) { foe(5,1.5,1,1); foe(4,1.5,-1,0); foe(6,0,0,floor%5?3:4,{still:1,id:'dragon'}); } else { foe(5,0,0,3,{still:1,id:'guard'}); foe(6,0,0,4,{still:1,id:'dragon'}); }
  if (set2) { foe(8,1.5,1.5,2); foe(8,-1.5,-1.5,1); foe(4,1.5,1.5,1); foe(5,-2.5,2,0); foe(1,0,3,2); }
  if (floor || set2) (floor ? [4,5,3] : [1,4,8]).forEach((n,i) => add('stone',n,-1.5,-1.5,{id:'s'+i,i}));
  if (!floor) add('chest',3,1.5,-1,{id:'page'}); add('chest',7,0,0,{id:'secret'}); add('chest',1,2.5,2,{id:'meadow'}); if (!floor) add('item',4,1.5,-1.5,{id:'item'});
  let c=0; for (let y=0;y<MH;y++) for (let x=0;x<MW;x++) if (grid[at(x,y)]===2 && !used.has(at(x,y)) && hash(x,y,g+50)<.075) W.ents.push({k:'coin',x,y,id:'c'+c++});
  W.isF = isF; W.cell = (x,y) => x<0||y<0||x>=MW||y>=MH ? 0 : grid[at(x,y)];
  return W;
}
