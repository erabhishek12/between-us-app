/** Verify every :hover rule is scoped to a hover-capable pointer. */
import fs from 'node:fs'; import path from 'node:path';
const GUARD='@media (hover: hover) and (pointer: fine)';
function walk(d,o=[]){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name);e.isDirectory()?walk(p,o):e.name.endsWith('.css')&&o.push(p)}return o}
let ok=0, bad=[], kf=0;
for (const f of walk('src')) {
  const src=fs.readFileSync(f,'utf8');
  // Track media-query context by depth, ignoring keyframes.
  const stack=[]; let i=0;
  while(i<src.length){
    const c=src[i];
    if(c==='{'){let j=i-1;while(j>=0&&!'{};'.includes(src[j]))j--;const h=src.slice(j+1,i).trim();
      const parentKf=stack.length&&stack[stack.length-1].kf;
      stack.push({h,kf:parentKf||/^@(?:-\w+-)?keyframes\b/.test(h)});}
    else if(c==='}'){stack.pop();}
    else if(c===':'&&src.startsWith(':hover',i)){
      // Which at-rule contexts contain us?
      const ats=stack.filter(s=>s.h.startsWith('@'));
      const inGuard=ats.some(s=>s.h.includes('hover: hover'));
      const inKf=stack.some(s=>s.kf);
      const header=(()=>{let a=i;while(a>0&&!'{};'.includes(src[a]))a--;return src.slice(a+1,(()=>{let b=i;while(b<src.length&&!'{}'.includes(src[b]))b++;return b;})()).trim()})();
      const mixed=/:(active|focus|focus-visible|focus-within|checked)\b|\.is-[\w-]+|\[data-state/.test(header);
      if(inKf){kf++;}
      else if(inGuard||mixed){ok++;}
      else bad.push(`${f}: ${header.slice(0,70)}`);
      i+=5; continue;
    }
    i++;
  }
}
console.log(`scoped-or-intentional: ${ok}   inside @keyframes: ${kf}   UNSCOPED: ${bad.length}`);
bad.forEach(b=>console.log('  ✗ '+b));
process.exit(bad.length?1:0);
