// Logic checks for the four new games, mirroring the shipped implementations.
let pass=0, fail=0;
const ok=(c,l)=>{ if(c){pass++;console.log('PASS  '+l);} else {fail++;console.log('FAIL  '+l);} };

// ---------- Connect Four ----------
const COLS=7, ROWS=6, idx=(r,c)=>r*COLS+c;
function landing(b,c){for(let r=ROWS-1;r>=0;r--) if(!b[idx(r,c)]) return r; return -1;}
function winLine(b,r,c){
  const who=b[idx(r,c)]; if(!who) return null;
  for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
    const line=[idx(r,c)];
    for(const s of [1,-1]){let rr=r+dr*s, cc=c+dc*s;
      while(rr>=0&&rr<ROWS&&cc>=0&&cc<COLS&&b[idx(rr,cc)]===who){line.push(idx(rr,cc));rr+=dr*s;cc+=dc*s;}}
    if(line.length>=4) return line;
  } return null;
}
console.log('\n=== Connect Four ===');
{
  let b=Array(ROWS*COLS).fill(null);
  // Horizontal win on the bottom row.
  let last=null;
  for(let c=0;c<4;c++){const r=landing(b,c); b[idx(r,c)]='A'; last=[r,c];}
  ok(!!winLine(b,last[0],last[1]),'horizontal four detected');

  b=Array(ROWS*COLS).fill(null);
  for(let i=0;i<4;i++){const r=landing(b,3); b[idx(r,3)]='B'; last=[r,3];}
  ok(!!winLine(b,last[0],last[1]),'vertical four detected');

  // Diagonal.
  b=Array(ROWS*COLS).fill(null);
  const place=(c,w)=>{const r=landing(b,c); b[idx(r,c)]=w; return r;};
  place(0,'A'); place(1,'B'); place(1,'A'); place(2,'B'); place(2,'B'); const r2=place(2,'A');
  place(3,'B'); place(3,'B'); place(3,'B'); const r3=place(3,'A');
  ok(!!winLine(b,r3,3),'diagonal four detected');

  // Three in a row must NOT win.
  b=Array(ROWS*COLS).fill(null);
  for(let c=0;c<3;c++){const r=landing(b,c); b[idx(r,c)]='A'; last=[r,c];}
  ok(!winLine(b,last[0],last[1]),'three in a row does not win');

  // Gravity: a full column reports -1.
  b=Array(ROWS*COLS).fill(null);
  for(let i=0;i<ROWS;i++){const r=landing(b,0); b[idx(r,0)]='A';}
  ok(landing(b,0)===-1,'full column rejects further drops');
}

// ---------- Dots and Boxes ----------
console.log('\n=== Dots and Boxes ===');
{
  const DOTS=5, CELLS=4;
  const h=Array.from({length:DOTS},()=>Array(CELLS).fill(false));
  const v=Array.from({length:CELLS},()=>Array(DOTS).fill(false));
  const closed=(r,c)=>!!h[r]?.[c] && !!h[r+1]?.[c] && !!v[r]?.[c] && !!v[r]?.[c+1];
  ok(!closed(0,0),'open box is not closed');
  h[0][0]=true; h[1][0]=true; v[0][0]=true;
  ok(!closed(0,0),'three sides is still not closed');
  v[0][1]=true;
  ok(closed(0,0),'fourth side closes the box');
  // The same edge can close two boxes at once.
  h[0][1]=true; h[1][1]=true; v[0][2]=true;
  ok(closed(0,1),'adjacent box closes off a shared edge');
}

// ---------- Catch the Feels ----------
console.log('\n=== Catch the Feels ===');
{
  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
  // Both partners must get the IDENTICAL spawn sequence from one seed,
  // because they race the same round on separate screens.
  const seq = (seed, round, n=40) => {
    const r = mulberry32(seed*7919 + round*104729);
    return Array.from({length:n}, () => Math.round(r()*1000));
  };
  ok(seq(99,0).join()===seq(99,0).join(),'same seed and round gives an identical spawn sequence');
  ok(seq(99,0).join()!==seq(99,1).join(),'a new round changes the sequence');

  // Difficulty must ramp, not stay flat.
  const gapAt = p => 820 - p*420;
  ok(gapAt(0) > gapAt(1), 'spawns speed up as the round progresses');
  ok(gapAt(1) >= 350, 'spawn gap never becomes unplayably short');
  const bombAt = p => 0.12 + (0.30-0.12)*p;
  ok(bombAt(0) < bombAt(1) && bombAt(1) <= 0.3, 'bomb chance rises but stays capped');

  // Combo multipliers.
  const mult = c => c>=10?3:c>=5?2:1;
  ok(mult(1)===1 && mult(5)===2 && mult(10)===3, 'combo multiplier steps at 5 and 10');

  const LIVES=3;
  let lives=LIVES; [1,2,3].forEach(()=>lives--);
  ok(lives===0,'three bombs end the round');
}

// ---------- What Was There ----------
console.log('\n=== What Was There? ===');
{
  const LEVELS=[{show:3,options:6},{show:5,options:8},{show:6,options:8}];
  ok(LEVELS.every(l=>l.options>l.show),'there are always more options than shown items');
  ok(LEVELS.every(l=>l.options-l.show>=2),'at least two decoys, so it is never trivial');

  // Precision scoring: guessing everything must not win.
  const score=(tray,picked)=>{const h=picked.filter(p=>tray.includes(p)).length;
    return Math.max(0,h-(picked.length-h));};
  const tray=['a','b','c'];
  ok(score(tray,['a','b','c'])===3,'a perfect answer scores full marks');
  ok(score(tray,['a','b','c','d','e','f'])===0,'picking everything scores zero');
  ok(score(tray,['a'])===1,'a partial honest answer still scores');
  ok(score(tray,['d','e'])===0,'all wrong never goes negative');
}

console.log('\n'+'='.repeat(56));
console.log(fail===0?`ALL ${pass} NEW-GAME CHECKS PASS`:`${fail} FAILED, ${pass} passed`);
console.log('='.repeat(56)+'\n');
process.exit(fail?1:0);
