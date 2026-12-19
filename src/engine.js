// Chess rules + alpha-beta bot (perft-verified).
const W=p=>p<'a';
const D={n:[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]],k:[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]],b:[[-1,-1],[-1,1],[1,-1],[1,1]],r:[[-1,0],[1,0],[0,-1],[0,1]]};D.q=D.b.concat(D.r);
const ok=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const start=()=>{const b=Array(64).fill(null),o='rnbqkbnr';for(let i=0;i<8;i++){b[i]=o[i];b[8+i]='p';b[48+i]='P';b[56+i]=o[i].toUpperCase()}return{b,t:'w',c:{K:1,Q:1,k:1,q:1},ep:-1}};
function att(b,s,w){const r=s>>3,c=s&7,pr=r+(w?1:-1);
 for(const dc of[-1,1])if(ok(pr,c+dc)&&b[pr*8+c+dc]===(w?'P':'p'))return 1;
 for(const k of'nk')for(const[dr,dc]of D[k])if(ok(r+dr,c+dc)&&b[(r+dr)*8+c+dc]===(w?k.toUpperCase():k))return 1;
 for(const k of'br')for(const[dr,dc]of D[k]){let rr=r+dr,cc=c+dc;while(ok(rr,cc)){const q=b[rr*8+cc];if(q){if(W(q)===w&&(q.toLowerCase()===k||q.toLowerCase()==='q'))return 1;break}rr+=dr;cc+=dc}}
 return 0}
function gen(S){const{b,t,c,ep}=S,w=t==='w',m=[];
 for(let s=0;s<64;s++){const p=b[s];if(!p||W(p)!==w)continue;const r=s>>3,f=s&7,k=p.toLowerCase(),add=(to,x)=>m.push({f:s,t:to,...x});
  if(k==='p'){const d=w?-1:1,r1=r+d,pr=w?0:7,push=(to,x)=>{if(to>>3===pr)for(const q of'qrbn')add(to,{pr:q});else add(to,x)};
   if(!b[r1*8+f]){push(r1*8+f);if(r===(w?6:1)&&!b[(r+2*d)*8+f])add((r+2*d)*8+f,{dp:1})}
   for(const dc of[-1,1]){if(!ok(r1,f+dc))continue;const to=r1*8+f+dc;if(b[to]&&W(b[to])!==w)push(to);else if(to===ep)add(to,{e:1})}
  }else if(k==='n'||k==='k'){
   for(const[dr,dc]of D[k]){if(!ok(r+dr,f+dc))continue;const to=(r+dr)*8+f+dc,q=b[to];if(!q||W(q)!==w)add(to)}
   if(k==='k'&&s===(w?60:4)){const h=w?56:0,R=w?'R':'r',a=x=>att(b,x,!w);
    if(c[w?'K':'k']&&!b[h+5]&&!b[h+6]&&b[h+7]===R&&!a(s)&&!a(h+5)&&!a(h+6))add(h+6,{cs:1});
    if(c[w?'Q':'q']&&!b[h+1]&&!b[h+2]&&!b[h+3]&&b[h]===R&&!a(s)&&!a(h+3)&&!a(h+2))add(h+2,{cs:1})}
  }else for(const[dr,dc]of D[k]){let rr=r+dr,cc=f+dc;while(ok(rr,cc)){const to=rr*8+cc,q=b[to];if(!q)add(to);else{if(W(q)!==w)add(to);break}rr+=dr;cc+=dc}}}
 return m}
const RM={60:'KQ',63:'K',56:'Q',4:'kq',7:'k',0:'q'};
function mk(S,m){const b=S.b.slice(),p=b[m.f],w=S.t==='w',c={...S.c};let ep=-1;
 b[m.t]=m.pr?(w?m.pr.toUpperCase():m.pr):p;b[m.f]=null;
 if(m.e)b[m.t+(w?8:-8)]=null;if(m.dp)ep=(m.f+m.t)/2;
 if(m.cs){const h=w?56:0;if((m.t&7)===6){b[h+5]=b[h+7];b[h+7]=null}else{b[h+3]=b[h];b[h]=null}}
 for(const x of[m.f,m.t])if(RM[x])for(const ch of RM[x])c[ch]=0;
 return{b,t:w?'b':'w',c,ep}}
const inCheck=S=>att(S.b,S.b.indexOf(S.t==='w'?'K':'k'),S.t!=='w');
const legal=S=>gen(S).filter(m=>{const n=mk(S,m);return!att(n.b,n.b.indexOf(S.t==='w'?'K':'k'),n.t==='w')});
const insuf=b=>{const o=b.filter(p=>p&&p.toLowerCase()!=='k');return o.length===0||(o.length===1&&'nb'.includes(o[0].toLowerCase()))};
const V={p:100,n:320,b:330,r:500,q:900,k:0};
function ev(S){let s=0;for(let i=0;i<64;i++){const p=S.b[i];if(!p)continue;const w=W(p),k=p.toLowerCase(),r=i>>3,c=i&7,cm=(14-Math.abs(2*c-7)-Math.abs(2*r-7))/12;
 let v=V[k]+(k==='p'?(w?6-r:r-1)*9+cm*6:k==='n'||k==='b'?cm*20:k==='q'?cm*6:k==='r'?cm*4:0);s+=w?v:-v}
 return S.t==='w'?s:-s}
const cv=(S,m)=>(S.b[m.t]?V[S.b[m.t].toLowerCase()]*10-V[S.b[m.f].toLowerCase()]/10:m.e?1000:0)+(m.pr?800:0);
let dl=0,tout=0;
function qs(S,a,b,d){const e=ev(S);if(d===0||e>=b)return e;if(e>a)a=e;
 for(const m of legal(S).filter(m=>S.b[m.t]||m.e).sort((x,y)=>cv(S,y)-cv(S,x))){const s=-qs(mk(S,m),-b,-a,d-1);if(s>=b)return s;if(s>a)a=s}return a}
function ab(S,d,a,b,ply){if(Date.now()>dl){tout=1;return 0}
 const L=legal(S);if(!L.length)return inCheck(S)?-1e5+ply:0;if(d===0)return qs(S,a,b,3);
 L.sort((x,y)=>cv(S,y)-cv(S,x));
 for(const m of L){const s=-ab(mk(S,m),d-1,-b,-a,ply+1);if(tout)return 0;if(s>=b)return s;if(s>a)a=s}return a}
const CFG=[{d:1,t:400},{d:2,t:900},{d:3,t:1800},{d:6,t:2800}];
function best(S,lv){const{d,t}=CFG[lv];dl=Date.now()+t;let L=legal(S).sort(()=>Math.random()-.5).sort((x,y)=>cv(S,y)-cv(S,x)),bm=L[0],cs=[];
 for(let k=1;k<=d;k++){tout=0;let a=-1e9,cur=null;const sc=[];
  for(const m of L){const s=-ab(mk(S,m),k-1,-1e9,lv?-a:1e9,1);if(tout)break;sc.push({m,s});if(s>a){a=s;cur=m}}
  if(tout)break;bm=cur;cs=sc;L=[cur,...L.filter(x=>x!==cur)];if(a>9e4)break}
 if(lv===0){cs.sort((x,y)=>y.s-x.s);return Math.random()<.3?L[Math.random()*L.length|0]:cs[Math.random()*Math.min(3,cs.length)|0].m}
 return bm}

export { W, start, legal, mk, inCheck, insuf, best, ev };
