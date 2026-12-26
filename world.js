// Builds each realm's top-down map: clearings joined by paths, with everything that stands in them.
const MW = 44, MH = 36;
// Clearings: 0 village, 1 meadow, 2 crossroads, 3 page chest, 4 lost item, 5 guardian, 6 dragon lair, 7 secret. Paths: [from, to, gate]
const L = [
 {n:[[8,28,5],[21,25,4],[22,14,4],[36,15,3],[35,27,3.5],[8,14,4],[22,5,3.5],[8,5,2.5]], p:[[0,1],[1,2],[2,3,'a'],[1,4],[2,5],[2,6,'d'],[5,7,'b']]},
 {n:[[22,29,5],[22,17,4],[34,15,4],[36,26,3],[8,26,3.5],[8,13,4],[34,5,3.5],[21,5,2.5]], p:[[0,1],[1,2],[2,3,'a'],[1,4],[1,5],[2,6,'d'],[1,7,'b']]},
 {n:[[8,8,5],[21,9,4],[35,9,4],[22,20,3],[35,21,3.5],[8,22,4],[22,30,3.5],[36,31,2.5]], p:[[0,1],[1,2],[1,3,'a'],[2,4],[0,5],[3,6,'d'],[4,7,'b']]}
];
const PLAN = [[0,0,0],[1,0,0],[2,0,0],[0,1,0],[1,1,1]]; // layout, flip x, flip y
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
  ask:'A star has fallen from its constellation. Without it, the sky is incomplete. Can you recover it?', ty:'The constellation is complete again! The star was guarding this page. It belongs with you.'}
];

function buildWorld(g) {
  const [li,fx,fy] = PLAN[g], base = L[li], grid = new Uint8Array(MW*MH), at = (x,y) => y*MW+x;
  const N = base.n.map(([x,y,r]) => ({x:fx?MW-1-x:x, y:fy?MH-1-y:y, r}));
  const disc = (cx,cy,r,v,k=0) => { for (let y=2;y<MH-2;y++) for (let x=2;x<MW-2;x++) if (Math.hypot(x-cx,y-cy) < r+(k?(hash(x,y,g)-.5)*k:0)) grid[at(x,y)] = v; };
  N.forEach(n => disc(n.x,n.y,n.r,1,.8));
  const gates = [];
  base.p.forEach(([a,b,id],i) => { const A=N[a], B=N[b], len=Math.hypot(B.x-A.x,B.y-A.y), nx=-(B.y-A.y)/len, ny=(B.x-A.x)/len, amp=(id?.4:1.5)*(i%2?1:-1);
    const pt = t => { const w=Math.sin(t*Math.PI)*amp*Math.sin(t*5+1); return [A.x+(B.x-A.x)*t+nx*w, A.y+(B.y-A.y)*t+ny*w]; };
    for (let t=0;t<=1;t+=.5/len) { const [x,y]=pt(t); disc(x,y,1.15,2); }
    if (id) gates.push({id, c:pt((A.r+(len-A.r-B.r)/2)/len)}); });
  for (let y=0;y<MH;y++) for (let x=0;x<MW;x++) if (!grid[at(x,y)] && Math.sin(x*.42+g*2)*Math.cos(y*.37+g)+.35*Math.sin(x*.9+y*.7) > .62) grid[at(x,y)] = 3;
  const W = {g, grid, N, ents:[], gates:{}, start:null}, used = new Set();
  const isF = (x,y) => x>=0&&y>=0&&x<MW&&y<MH&&(grid[at(x,y)]===1||grid[at(x,y)]===2);
  gates.forEach(({id,c}) => { const cells=[]; for (let y=0;y<MH;y++) for (let x=0;x<MW;x++) if (isF(x,y) && Math.hypot(x-c[0],y-c[1])<1.75) { cells.push([x,y]); used.add(at(x,y)); }
    const e = {k:'gate', id, x:Math.round(c[0]), y:Math.round(c[1]), cells}; W.gates[id]=e; W.ents.push(e); });
  // nearest free cell to a wish, off the path so nothing ever plugs a route
  const spot = (n,dx,dy,wide,path) => { let best=null, bd=1e9; for (let y=0;y<MH;y++) for (let x=0;x<MW;x++) { const ok = (X)=>isF(X,y)&&(path||grid[at(X,y)]===1)&&!used.has(at(X,y));
      if (!ok(x)||(wide&&!ok(x+1))||Math.hypot(x-N[n].x,y-N[n].y)>N[n].r+.5) continue; const d=Math.hypot(x-N[n].x-dx,y-N[n].y-dy); if (d<bd) { bd=d; best=[x,y]; } }
    if (!best) throw Error('no spot '+g+' '+n); used.add(at(...best)); if (wide) used.add(at(best[0]+1,best[1])); return best; };
  const add = (k,n,dx,dy,o={}) => { const [x,y]=spot(n,dx,dy,o.wide,o.path); const e={k,x,y,n,...o}; W.ents.push(e); return e; };
  add('house',0,-3,-3,{wide:1,v:0}); add('house',0,2,-3,{wide:1,v:1}); add('fountain',0,-1.5,-.5);
  add('npc',0,-3,1,{who:'elder'}); add('npc',0,2,-1.5,{who:'shop'}); add('npc',0,3,2,{who:'side'});
  W.start = spot(0,0,1.5,0,1);
  const foe = (n,dx,dy,s,o={}) => add('foe',n,dx,dy,{s,path:1,...o});
  foe(1,2,-1.5,0); foe(1,-2,2,1); foe(2,-2,1.5,1); foe(2,2,-1.5,2); foe(3,1,1,0); foe(4,-1.5,1,2); foe(5,0,0,3,{still:1,id:'guard'}); foe(6,0,0,4,{still:1,id:'dragon'});
  add('chest',3,1.5,-1,{id:'page'}); add('chest',7,0,0,{id:'secret'}); add('chest',1,2.5,2,{id:'meadow'}); add('item',4,1.5,-1.5,{id:'item'});
  let c=0; for (let y=0;y<MH;y++) for (let x=0;x<MW;x++) if (grid[at(x,y)]===2 && !used.has(at(x,y)) && hash(x,y,g+50)<.075) W.ents.push({k:'coin',x,y,id:'c'+c++});
  W.isF = isF; W.cell = (x,y) => x<0||y<0||x>=MW||y>=MH ? 0 : grid[at(x,y)];
  return W;
}
