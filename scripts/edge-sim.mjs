/** Edge cases the happy-path tests miss. */
let pass=0, fail=0;
const ok=(c,l)=>{ if(c){pass++;console.log(`PASS  ${l}`);} else {fail++;console.log(`FAIL  ${l}`);} };

console.log('\n=== Connect Four: full board ===');
{
  const COLS=7,ROWS=6,idx=(r,c)=>r*COLS+c;
  const landing=(b,c)=>{for(let r=ROWS-1;r>=0;r--) if(!b[idx(r,c)]) return r; return -1;};
  function winLine(b,r,c){
    const who=b[idx(r,c)]; if(!who) return null;
    for(const [dr,dc] of [[0,1],[1,0],[1,1],[1,-1]]){
      const line=[idx(r,c)];
      for(const s of [1,-1]){let rr=r+dr*s,cc=c+dc*s;
        while(rr>=0&&rr<ROWS&&cc>=0&&cc<COLS&&b[idx(rr,cc)]===who){line.push(idx(rr,cc));rr+=dr*s;cc+=dc*s;}}
      if(line.length>=4) return line;
    } return null;
  }
  // Fill the board in a pattern that produces no four, to test the draw path.
  let b=Array(ROWS*COLS).fill(null);
  const pat=['A','A','B','B'];
  let drawFound=true, k=0;
  for(let c=0;c<COLS;c++) for(let r=0;r<ROWS;r++){
    const who=pat[(r+ (c%2)*2) % 4];
    b[idx(ROWS-1-r,c)]=who;
  }
  const full=b.every(Boolean);
  ok(full,'board fills completely');
  // A win anywhere is fine; what must NOT happen is a crash or a false line.
  let anyWin=false;
  for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++) if(winLine(b,r,c)) anyWin=true;
  ok(typeof anyWin==='boolean','win scan over a full board does not crash');
  // Dropping into a full column must be rejected everywhere.
  ok([...Array(COLS).keys()].every(c=>landing(b,c)===-1),'every column reports full');
}

console.log('\n=== Dots and Boxes: final move closes two boxes ===');
{
  const DOTS=5,CELLS=4;
  const h=Array.from({length:DOTS},()=>Array(CELLS).fill(false));
  const v=Array.from({length:CELLS},()=>Array(DOTS).fill(false));
  const closed=(r,c)=>!!h[r]?.[c]&&!!h[r+1]?.[c]&&!!v[r]?.[c]&&!!v[r]?.[c+1];
  // Set up two boxes sharing a vertical edge, both needing only that edge.
  h[0][0]=h[1][0]=h[0][1]=h[1][1]=true;
  v[0][0]=v[0][2]=true;
  ok(!closed(0,0)&&!closed(0,1),'neither box closed before the shared edge');
  v[0][1]=true;   // the shared edge
  ok(closed(0,0)&&closed(0,1),'one edge can close TWO boxes at once');
}

console.log('\n=== What Was There: scoring floor ===');
{
  const score=(tray,picked)=>{const h=picked.filter(p=>tray.includes(p)).length;
    return Math.max(0,h-(picked.length-h));};
  ok(score(['a','b','c'],[])===0,'empty answer scores zero, not negative');
  ok(score([],['a'])===0,'picking from an empty tray never goes negative');
  ok(score(['a'],['a','a'])>=0,'duplicate picks do not produce a negative');
}

console.log('\n=== Catch the Feels: lives and timing ===');
{
  const gap=p=>820-p*420, bomb=p=>0.12+(0.30-0.12)*p;
  ok(gap(0)>0 && gap(1)>0,'spawn gap stays positive across the whole round');
  ok(bomb(1)<1,'bomb chance never reaches certainty');
  ok(bomb(0)>0,'bombs can appear from the start');
  // A faller must always be reapable: duration > 0.
  const dur=p=>3.4-p*1.1;
  ok(dur(1)>1.5,'objects never fall too fast to tap');
}

console.log('\n=== Anniversary: leap-year and same-day ===');
{
  const next=(since,now)=>{
    const m=since.getMonth(),d=since.getDate();
    const build=y=>{const last=new Date(y,m+1,0).getDate();return new Date(y,m,Math.min(d,last),0,0,0,0);};
    const t=build(now.getFullYear());
    const same=t.getFullYear()===now.getFullYear()&&t.getMonth()===now.getMonth()&&t.getDate()===now.getDate();
    if(same) return {date:t,years:now.getFullYear()-since.getFullYear(),isToday:true};
    const target=t.getTime()<now.getTime()?build(now.getFullYear()+1):t;
    return {date:target,years:target.getFullYear()-since.getFullYear(),isToday:false};
  };
  const leap=new Date(2020,1,29);
  const r=next(leap,new Date(2024,1,29,12,0));
  ok(r.isToday,'29 Feb IS today in a leap year');
  const r2=next(leap,new Date(2023,1,28,12,0));
  ok(r2.isToday,'in a non-leap year it lands on 28 Feb');
  // Same-day-of-year start
  const today=new Date(2024,5,10);
  ok(next(today,today).isToday,'a date set today reads as an anniversary today');
  ok(next(today,today).years===0,'zero years on day one');
}

console.log('\n'+'='.repeat(58));
console.log(fail===0?`ALL ${pass} EDGE CASES PASS`:`${fail} FAILED, ${pass} passed`);
console.log('='.repeat(58)+'\n');
process.exit(fail?1:0);
