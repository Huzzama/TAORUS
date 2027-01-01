import * as T from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// --- shapes as distance fields, turned into ordinary meshes once (surface nets)
const len=Math.hypot, smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k/4;}, smax=(a,b,k)=>-smin(-a,-b,k);
const taubin=(x,y,z)=>{const a=x*x+2.25*z*z+y*y-1;return a*a*a-x*x*y*y*y-.1125*z*z*y*y*y;};
function heart(x,y,z,fat=1,long=1){z/=fat;y=(y+.0)/long;const f=taubin(x,y,z),e=.01,g=len(taubin(x+e,y,z)-f,taubin(x,y+e,z)-f,taubin(x,y,z+e)-f)/e;return f/Math.max(g,.35)*.8;}
const cap=(x,y,z,ax,ay,bx,by,r1,r2)=>{const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));return len(x-ax-dx*t,y-ay-dy*t,z)-(r1+(r2-r1)*t);};
const ball=(x,y,z,a,b,c,r)=>len(x-a,y-b,z-c)-r;
export const SHAPES={
 drip:(x,y,z)=>{let d=heart(x,y,z,1.15);for(const [a,t,b,r] of [[-.72,-.1,-.95,.075],[-.38,-.5,-1.22,.06],[.02,-.8,-1.75,.1],[.3,-.55,-1.1,.05],[.7,-.15,-1.08,.065]]){d=smin(d,cap(x,y,z-.12,a,t,a,b,.085,.018),.16);d=smin(d,ball(x,y,z-.12,a,b,0,r),.1);}return d;},
 solid:(x,y,z)=>heart(x,y,z,.9,1.02),
 spike:(x,y,z)=>{const ax=Math.abs(x);let d=heart(x*1.25,y*1.15,z*1.3,.8);d=smin(d,cap(ax,y,z,.35,.45,1.55,1.15,.2,.0),.3);d=smin(d,cap(x,y,z,0,-.6,0,-2.0,.22,.0),.3);d=smin(d,cap(ax,y,z,.5,-.1,1.25,-.75,.12,.0),.28);return d;},
 web:(x,y,z)=>{let d=heart(x,y,z,.85);for(const [a,b,r] of [[-.5,.45,.27],[.42,.5,.33],[-.12,-.02,.25],[.42,-.12,.19],[-.52,-.1,.15],[.05,-.52,.17],[.03,.52,.1]])d=smax(d,-(len(x-a,y-b)-r+Math.abs(z)*-.12),.2);return d;},
};
export function bake(f,n=104,lo=[-1.75,-2.15,-1],hi=[1.75,1.55,1],relax=14){
 const s=(hi[0]-lo[0])/n,nx=n,ny=Math.ceil((hi[1]-lo[1])/s),nz=Math.ceil((hi[2]-lo[2])/s),X=nx+1,Y=ny+1,v=new Float32Array(X*Y*(nz+1)),I=(i,j,k)=>i+X*(j+Y*k);
 for(let k=0;k<=nz;k++)for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)v[I(i,j,k)]=f(lo[0]+i*s,lo[1]+j*s,lo[2]+k*s);
 const id=new Int32Array(v.length).fill(-1),p=[],ix=[];const C=[];for(let c=0;c<8;c++)C.push([c&1,c>>1&1,c>>2&1]);const E=[];for(let a=0;a<8;a++)for(let b=a+1;b<8;b++){const d=a^b;if(d===1||d===2||d===4)E.push([a,b]);}
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const g=C.map(c=>v[I(i+c[0],j+c[1],k+c[2])]);let m=0;g.forEach(q=>{if(q<0)m++});if(!m||m===8)continue;let x=0,y=0,z=0,c=0;for(const [a,b] of E)if((g[a]<0)!==(g[b]<0)){const t=g[a]/(g[a]-g[b]);x+=C[a][0]+(C[b][0]-C[a][0])*t;y+=C[a][1]+(C[b][1]-C[a][1])*t;z+=C[a][2]+(C[b][2]-C[a][2])*t;c++;}id[I(i,j,k)]=p.length/3;p.push(lo[0]+(i+x/c)*s,lo[1]+(j+y/c)*s,lo[2]+(k+z/c)*s);}
 const q=(a,b,c,d,fl)=>fl?ix.push(a,b,c,a,c,d):ix.push(a,c,b,a,d,c);
 for(let k=1;k<nz;k++)for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){const a=v[I(i,j,k)]<0;if(a!==(v[I(i+1,j,k)]<0))q(id[I(i,j-1,k-1)],id[I(i,j,k-1)],id[I(i,j,k)],id[I(i,j-1,k)],a);if(a!==(v[I(i,j+1,k)]<0))q(id[I(i-1,j,k-1)],id[I(i-1,j,k)],id[I(i,j,k)],id[I(i,j,k-1)],a);if(a!==(v[I(i,j,k+1)]<0))q(id[I(i-1,j-1,k)],id[I(i,j-1,k)],id[I(i,j,k)],id[I(i-1,j,k)],a);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);
 // Relaxed a few times, so that no step of the grid is left to be seen in a reflection.
 const near=Array.from({length:p.length/3},()=>new Set());for(let i=0;i<ix.length;i+=3)for(const [a,b] of [[0,1],[1,2],[2,0]]){near[ix[i+a]].add(ix[i+b]);near[ix[i+b]].add(ix[i+a]);}
 let q0=Float32Array.from(p);for(let r=0;r<relax;r++){const w=r%2?-.53:.5,o=new Float32Array(q0);near.forEach((set,i)=>{let x=0,y=0,z=0;for(const j of set){x+=q0[j*3];y+=q0[j*3+1];z+=q0[j*3+2];}const c=set.size||1;o[i*3]+=w*(x/c-q0[i*3]);o[i*3+1]+=w*(y/c-q0[i*3+1]);o[i*3+2]+=w*(z/c-q0[i*3+2]);});q0=o;}
 g.setAttribute('position',new T.BufferAttribute(q0,3));g.computeVertexNormals();
 // directions are relaxed more than places: the shape stays, the light flows
 let m=g.attributes.normal.array;for(let r=0;r<10;r++){const o=new Float32Array(m);near.forEach((set,i)=>{let x=m[i*3]*2,y=m[i*3+1]*2,z=m[i*3+2]*2;for(const j of set){x+=m[j*3];y+=m[j*3+1];z+=m[j*3+2];}const l=len(x,y,z)||1;o[i*3]=x/l;o[i*3+1]=y/l;o[i*3+2]=z/l;});m=o;}
 g.setAttribute('normal',new T.BufferAttribute(m,3));return g;}
// --- one painted room that everything reflects. No photograph, no file.
export function room(gl,tone='cool'){
 const s=new T.Scene();const D={cool:['#05060c','#55688f','#c9d6ee'],pearl:['#1a1026','#8d86a8','#f4ecff'],mono:['#050506','#6a6d74','#e9ebef']}[tone];
 s.add(new T.Mesh(new T.SphereGeometry(20,48,32),new T.ShaderMaterial({side:1,uniforms:{a:{value:new T.Color(D[0])},b:{value:new T.Color(D[1])},c:{value:new T.Color(D[2])}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 d;uniform vec3 a,b,c;void main(){float y=d.y+.18*sin(d.x*3.+d.z*2.);vec3 k=mix(a,b,smoothstep(-.05,.35,y));k=mix(k,c,smoothstep(.3,.75,y));k=mix(k,b*.5,smoothstep(-.35,-.95,y));gl_FragColor=vec4(k*1.1,1.);}'})));const box=(c,i,x,y,z,w,h)=>{const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
 const P=tone==='cool'?['#dfe8ff','#2f6bff','#9a5cff','#26d6ff']:tone==='pearl'?['#ffffff','#ff4fd8','#35e0ff','#8f6bff']:['#ffffff','#e9ecf2','#aeb6c6','#ffffff'];
 box(P[0],9,0,7,2,7,1.6);box(P[0],6,-6,2,3,1.1,7);box('#ffffff',10,5,4,4,1,3.4);box(P[1],4,6,-2,-1,3,5);box(P[2],3.4,-5,-4,1,4,2.2);box(P[3],3,0,-7,1,7,1.5);box('#ffffff',3,0,1,-7,9,.5);box(P[1],1.6,-2,1,8,.5,7);box('#ffffff',5,2.5,-1,8,.35,6);
 const pm=new T.PMREMGenerator(gl),t=pm.fromScene(s,.012,.1,100).texture;pm.dispose();return t;}
export const MATERIALS={
 chrome:env=>new T.MeshPhysicalMaterial({color:'#e6e9ef',metalness:1,roughness:.045,envMap:env}),
 pearl:env=>new T.MeshPhysicalMaterial({color:'#f2f0f6',metalness:.85,roughness:.13,envMap:env,iridescence:1,iridescenceIOR:1.7,iridescenceThicknessRange:[260,260],clearcoat:1,clearcoatRoughness:.04}),
 glass:env=>new T.MeshPhysicalMaterial({color:'#ffffff',metalness:0,roughness:.02,transmission:1,thickness:1.1,ior:1.45,dispersion:6,envMap:env,envMapIntensity:1.3,iridescence:.8,iridescenceIOR:1.35,attenuationColor:new T.Color('#9db8ff'),attenuationDistance:3.2,specularIntensity:1}),
};
export {T};
