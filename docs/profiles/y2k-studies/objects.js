import {T,P,Forge,room,metal,stage} from './forge.js';
const S=stage();const shot=(list)=>{S.scene.clear();for(const [g,m] of list)S.scene.add(new T.Mesh(g,m));S.gl.render(S.scene,S.cam);return S.c.toDataURL();};
const info=window.info={};const px=p=>[Math.round(p[0]*100+960),Math.round(540-p[1]*100)];
// strand: thick at both ends, thin between, like something that was pulled
const strand=(F,a,b,{ra=.2,rb=.2,rm=.06,bend=0,z=0,k=.22,f=1}={})=>{const N=16,Q=[],dx=b[0]-a[0],dy=b[1]-a[1];for(let i=0;i<=N;i++){const t=i/N,s=Math.sin(Math.PI*t),e=Math.pow(Math.abs(2*t-1),2.2),r=rm+((t<.5?ra:rb)-rm)*e;Q.push([a[0]+dx*t-dy*bend*s,a[1]+dy*t+dx*bend*s,(a[2]||0)*(1-t)+(b[2]||0)*t+z*s,r]);}return F.chain(Q,{k,f});};
const thorn=(F,a,b,r,o={})=>{const m=[(a[0]+b[0])/2-(b[1]-a[1])*(o.bend||.15),(a[1]+b[1])/2+(b[0]-a[0])*(o.bend||.15),((a[2]||0)+(b[2]||0))/2+(o.z||0)];return F.bez([a[0],a[1],a[2]||0],m,[b[0],b[1],b[2]||0],r,.004,{k:.3,p:.8,f:.8,...o});};
// the player: three rings and a long blade that is the time
const ray=(F,[x,y],tail,mid,flip=1)=>{const c=P(x,y),pv=[c[0]-.98,c[1]-.08*flip],nx=[c[0]+.98,c[1]-.08*flip],e=P(...tail),m=P(...mid);
 F.ring(c[0],c[1],.56,.115,{w:.35,m:2,ph:1,tilt:.12});F.ring(pv[0],pv[1],.33,.075,{w:.35,m:2,tilt:.1});F.ring(nx[0],nx[1],.33,.075,{w:.3,m:3,tilt:.1});
 thorn(F,[pv[0]-.3,pv[1]],[pv[0]-1.5,pv[1]+.35*flip,.1],.13,{bend:-.1});thorn(F,[pv[0]-.2,pv[1]-.25],[pv[0]-.95,pv[1]-.62,.1],.09);thorn(F,[c[0]-.25,c[1]+.5],[c[0]-.75,c[1]+1.25,.1],.13,{bend:-.2});thorn(F,[c[0]+.28,c[1]-.5],[c[0]+.95,c[1]-1.05,.1],.11,{bend:.2});
 const s=[nx[0]+.3,nx[1]];F.bez([...s,0],[...m,.1],[...e,0],.17,.012,{k:.24,p:1.15,n:40,f:.8});for(const t of [.1,.3]){const u=1-t,q=[0,1].map(i=>u*u*s[i]+2*u*t*m[i]+t*t*e[i]);thorn(F,q,[q[0]+.75,q[1]+.5*flip,.1],.1,{bend:-.15});}
 return {prev:px(pv),play:px(c),next:px(nx),path:[px(s),mid,tail]};};
const LEN=[170,197,244,291,338,185,173,232,326,314,208];
function album(){const F=new Forge(.036,1.4),C=t=>{const a=P(1010,-80),b=P(1330,260),c=P(760,560),d=P(1150,1200),u=1-t;return [0,1].map(i=>u*u*u*a[i]+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*d[i]);};
 const sp=[];for(let i=0;i<=90;i++){const t=i/90,p=C(t);sp.push([p[0],p[1],.2*Math.sin(t*9),.34-.1*t+.07*Math.sin(t*Math.PI*26)]);}F.chain(sp,{k:.25});info.tips=[];
 LEN.forEach((l,i)=>{const t=.165+i*.0715,p=C(t),q=C(t+.01),L=Math.hypot(q[0]-p[0],q[1]-p[1]),D=[(q[0]-p[0])/L,(q[1]-p[1])/L],R=[-D[1],D[0]],w=(l-150)/190,pt=(s,a,b)=>[p[0]+R[0]*a*s+D[0]*b,p[1]+R[1]*a*s+D[1]*b],r=1.05+w*1.25,le=1.5+w*1.3;
  F.bez([...p,0],[...pt(1,r*.5,-.3),.35],[...pt(1,r,.05),.1],.3,.004,{k:.4,p:.85,f:.72});info.tips.push(px(pt(1,r,.05)));
  F.bez([...p,0],[...pt(-1,le*.45,-.35),.4],[...pt(-1,le,.75),.1],.33,.004,{k:.42,p:.8,f:.72});
  const p2=C(t+.0715);F.bez([...pt(-1,le*.36,-.12),.28],[(p[0]+p2[0])/2-R[0]*1.05,(p[1]+p2[1])/2-R[1]*1.05,.35],[p2[0]-R[0]*.6,p2[1]-R[1]*.6,.25],.13,.14,{k:.26});
  F.bez([...pt(1,r*.3,-.08),.2],[(p[0]+p2[0])/2+R[0]*.72,(p[1]+p2[1])/2+R[1]*.72,.3],[p2[0]+R[0]*.42,p2[1]+R[1]*.42,.2],.09,.1,{k:.22});
  F.bez([...p,.25],[...pt(1,.05,.1),.9],[...pt(1,-.05,.45),1.2],.17,.004,{k:.25});});
 info.albumRay=ray(F,[250,930],[830,960],[600,850]);
 const g=F.mesh();info.albumTris=g.userData.tris;const e=room(S.gl,{dark:'#000004',mid:'#2a3060',a:'#1a1cff',b:'#3a49ff',amount:.28,hard:.4,gain:2});return shot([[g,metal(e)]]);}
function artist(){const F=new Forge(.036,1.5);
 // two wings of blades that enter from the edges and close around the picture
 const wing=(x,y,s,list)=>list.forEach(([ax,ay,bx,by,cx,cy,r,z,f])=>F.bez([...P(x+ax*s,y+ay),z-.2],[...P(x+bx*s,y+by),z+.5],[...P(x+cx*s,y+cy),z],r,.004,{k:.16,f:f||.5,belly:1,n:30}));
 wing(1920,0,-1,[[-60,1180,330,760,90,120,.42,0],[-60,1000,250,700,250,250,.34,.35],[-40,900,420,800,420,470,.27,.1],[-60,1120,420,960,620,640,.3,.4],[-50,1180,560,1120,780,830,.24,.1],[-60,700,160,420,190,-60,.3,.1],[-60,420,110,240,60,-70,.25,.5]]);
 wing(-150,350,1,[[-80,420,230,330,520,-70,.36,.2],[-80,520,330,430,690,90,.25,.5],[-80,300,120,160,300,-90,.28,0],[-80,640,140,560,300,330,.2,.4]]);
 info.artistRay=ray(F,[330,965],[1180,965],[760,1065],-1);
 const g=F.mesh();info.artistTris=g.userData.tris;const e=room(S.gl,{dark:'#08080c',mid:'#8e96b4',a:'#ff6a2a',b:'#d9c8ff',amount:.46,hard:.8,gain:1.5,seed:.7});return shot([[g,metal(e,{roughness:.07})]]);}
function home(){const web=(F,N,E,o)=>E.forEach(([a,b,bend,rm])=>strand(F,[...P(...N[a]),N[a][2]?0:0],[...P(...N[b])],{...o,bend:bend||0,rm:rm||o.rm}));
 const B=new Forge(.045,1),G={a:[1290,-80],b:[1500,190],c:[1990,90],d:[1740,420],e:[1380,520],f:[1990,620],g:[1620,760],h:[1290,900],i:[1990,1010],j:[1560,1160],k:[1130,1180],l:[940,700],m:[700,1180]};
 web(B,G,[['a','b',.1],['b','c',-.15],['b','d',.1],['d','c',.2],['d','f',-.1],['b','e',-.12],['e','d',.15],['e','g',.1],['g','d',-.12],['g','f',.15],['g','h',.1],['h','e',-.1],['g','i',-.12],['f','i',.1],['h','j',.1],['j','i',.15],['h','k',-.1],['k','j',-.12],['l','e',.12],['l','h',-.15],['l','m',.2],['m','k',-.1]],{ra:.5,rb:.5,rm:.15,k:.4});
 const F=new Forge(.036,1.5),H={a:[1080,-60],b:[880,170],c:[1210,250],d:[820,470],e:[1160,560],f:[980,760],g:[1310,780],h:[1130,1000],i:[1480,600]};
 web(F,H,[['a','b',.15],['a','c',-.1],['b','c',.16],['b','d',.12],['c','e',-.1],['d','e',.14],['d','f',.12],['e','f',-.1],['e','g',-.14],['f','h',.12],['g','h',-.14],['f','g',.1],['c','i',.12],['i','g',.12],['i','e',.1]],{ra:.36,rb:.36,rm:.11,k:.38,z:.4});
 for(const [p,q,r] of [['b',[520,30],.3],['b',[600,240],.24],['d',[420,420],.32],['d',[560,610],.2],['c',[1480,120],.26],['i',[1790,520],.28],['i',[1700,720],.2],['g',[1660,930],.28],['h',[1290,1180],.28],['h',[880,1100],.24],['f',[700,850],.22],['a',[1290,40],.22]])thorn(F,P(...H[p]),[...P(...q),.3],r,{bend:.1});
 info.homeRay=ray(F,[300,940],[850,985],[640,870]);
 const g1=B.mesh(),g2=F.mesh();info.homeTris=[g1.userData.tris,g2.userData.tris];
 const e1=room(S.gl,{dark:'#0016c8',mid:'#9cc0ff',a:'#ffffff',b:'#2f6bff',amount:.62,hard:.9,gain:1.4,seed:2}),e2=room(S.gl,{dark:'#030306',mid:'#7c8496',a:'#3f6bff',b:'#dfe6ff',amount:.42,hard:.6,gain:1.7});
 const back=shot([[g1,metal(e1,{roughness:.1})]]);return [back,shot([[g2,metal(e2)]])];}
function player(){const F=new Forge(.036,1.5),c=P(960,500),R=3.72;
 // four claws that hold the record by its edge, and tubes that lead away to the next songs
 for(const [a,n] of [[.75,3],[2.5,3],[3.75,3],[5.75,3]]){const q=(r,d,z=0)=>[c[0]+Math.cos(a+d)*r,c[1]+Math.sin(a+d)*r,z];F.bez(q(R+2.3,.14,.1),q(R+1.1,.02,.5),q(R-.75,-.12,.35),.42,.01,{k:.35,p:1.1,f:.8,n:30});F.bez(q(R+8,a<3.2&&a>1?-.35:.5,-.4),q(R+4.5,.42,-.3),q(R+2.2,.13,.1),.5,.4,{k:.3,n:34});for(const e of [.0,.32])F.bez(q(R+7.5,e-.3,-.6),q(R+3.6,e,.3),q(R+1,.02,.3),.1,.1,{k:.3,n:30});for(let i=0;i<n;i++){const d=.16+i*.17;F.bez(q(R+.9+i*.25,0,.2),q(R+.55,d,.6),q(R-.45+i*.1,d+.1,.3),.24,.004,{k:.34,p:.8,f:.7});F.bez(q(R+.9+i*.25,0,.2),q(R+.55,-d,.5),q(R-.15+i*.25,-d-.16,.25),.22,.004,{k:.34,p:.8,f:.7});}}
 const A=[];for(let i=0;i<=60;i++){const t=i/60*Math.PI*2;A.push([c[0]+Math.cos(t)*(R+.22),c[1]+Math.sin(t)*(R+.22),.0,.085+.05*Math.sin(t*3+1)]);}F.chain(A,{k:.3});
 info.playerRay=ray(F,[960,965],[1700,985],[1340,900]);
 const g=F.mesh();info.playerTris=g.userData.tris;const e=room(S.gl,{dark:'#020004',mid:'#3c2a66',a:'#b04dff',b:'#5a2cff',amount:.3,hard:.5,gain:1.9,seed:.3});return shot([[g,metal(e)]]);}
window.make=()=>[album(),artist(),...home(),player()];window.done=1;
