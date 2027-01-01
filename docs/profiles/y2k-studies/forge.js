import * as T from 'three';
export {T};
// World: 1 unit = 100 px of a 1920x1080 picture, y up, origin = centre.
export const P=(x,y)=>[(x-960)/100,(540-y)/100];
export class Forge{
 constructor(c=.04,zh=1.5,x0=-10.6,x1=10.6,y0=-6.4,y1=6.4){this.c=c;this.o=[x0,y0,-zh];this.n=[Math.ceil((x1-x0)/c)+1,Math.ceil((y1-y0)/c)+1,Math.ceil(2*zh/c)+1];const N=this.n[0]*this.n[1]*this.n[2];this.d=new Float32Array(N).fill(.9);this.t=new Float32Array(N);}
 _r(a,b,m){const {c,o,n}=this;return [0,1,2].map(i=>[Math.max(0,Math.floor((a[i]-m-o[i])/c)),Math.min(n[i]-1,Math.ceil((b[i]+m-o[i])/c))]);}
 // chain: list of [x,y,z,r]. f = how flat (blade) it is.
 chain(pts,{k=.14,f=1,cut=false}={}){const {c,o,n,d,t}=this,m=.55;let lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];for(const p of pts)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],p[i]-p[3]);hi[i]=Math.max(hi[i],p[i]+p[3]);}
  const R=this._r(lo,hi,m);for(let z=R[2][0];z<=R[2][1];z++)for(let y=R[1][0];y<=R[1][1];y++)t.fill(9,(z*n[1]+y)*n[0]+R[0][0],(z*n[1]+y)*n[0]+R[0][1]+1);
  for(let s=0;s<pts.length-1;s++){const a=pts[s],b=pts[s+1],l=[0,1,2].map(i=>Math.min(a[i]-a[3],b[i]-b[3])),h=[0,1,2].map(i=>Math.max(a[i]+a[3],b[i]+b[3])),Q=this._r(l,h,m),dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=dx*dx+dy*dy+dz*dz||1e-9;
   for(let z=Q[2][0];z<=Q[2][1];z++){const pz=o[2]+z*c-a[2];for(let y=Q[1][0];y<=Q[1][1];y++){const py=o[1]+y*c-a[1];let I=(z*n[1]+y)*n[0]+Q[0][0];for(let x=Q[0][0];x<=Q[0][1];x++,I++){const px=o[0]+x*c-a[0];let u=(px*dx+py*dy+pz*dz)/L;u=u<0?0:u>1?1:u;const ex=px-dx*u,ey=py-dy*u,ez=(pz-dz*u)/f,q=Math.sqrt(ex*ex+ey*ey+ez*ez)-(a[3]+(b[3]-a[3])*u);if(q<t[I])t[I]=q;}}}}
  for(let z=R[2][0];z<=R[2][1];z++)for(let y=R[1][0];y<=R[1][1];y++){let I=(z*n[1]+y)*n[0]+R[0][0];for(let x=R[0][0];x<=R[0][1];x++,I++){const a=cut?-d[I]:d[I],b=t[I];if(b>8)continue;const h=Math.max(k-Math.abs(a-b),0)/k,v=Math.min(a,b)-h*h*k*.25;d[I]=cut?Math.max(d[I],-b)+h*h*k*.25:v;}}
  return this;}
 bez(a,b,c,r0,r1,o={}){const N=o.n||18,p=o.p||1,Q=[];for(let i=0;i<=N;i++){const t=i/N,u=1-t,w=o.belly?Math.pow(Math.sin(Math.PI*Math.min(1,t*.86+.14)),.8):null,r=w!==null?Math.max(r1,r0*w):r0+(r1-r0)*Math.pow(t,p);Q.push([0,1,2].map(j=>u*u*(a[j]||0)+2*u*t*(b[j]||0)+t*t*(c[j]||0)).concat(r));}return this.chain(Q,o);}
 ring(x,y,R,r,o={}){const N=o.n||40,Q=[],e=o.e||1,a=o.a||0;for(let i=0;i<=N;i++){const t=i/N*Math.PI*2,X=Math.cos(t)*R,Y=Math.sin(t)*R*e;Q.push([x+X*Math.cos(a)-Y*Math.sin(a),y+X*Math.sin(a)+Y*Math.cos(a),(o.z||0)+(o.tilt||0)*Math.sin(t+(o.ph||0)),r*(1+(o.w||0)*Math.sin(t*(o.m||1)+(o.ph||0)))]);}return this.chain(Q,o);}
 ball(x,y,z,r,o){return this.chain([[x,y,z,r],[x+1e-4,y,z,r]],o);}
 at(x,y,z){const {c,o,n,d}=this;const X=Math.round((x-o[0])/c),Y=Math.round((y-o[1])/c),Z=Math.round((z-o[2])/c);if(X<0||Y<0||Z<0||X>=n[0]||Y>=n[1]||Z>=n[2])return .9;return d[(Z*n[1]+Y)*n[0]+X];}
 mesh(relax=10,nr=8){const {c,o,n,d}=this,[nx,ny,nz]=n,id=new Int32Array(d.length).fill(-1),p=[],ix=[];const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],g=new Float32Array(8),O=[0,1,nx,nx+1,nx*ny,nx*ny+1,nx*ny+nx,nx*ny+nx+1];
  for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){const I=(z*ny+y)*nx+x;let m=0;for(let q=0;q<8;q++)if((g[q]=d[I+O[q]])<0)m++;if(!m||m===8)continue;let X=0,Y=0,Z=0,k=0;for(const [a,b] of E)if((g[a]<0)!==(g[b]<0)){const t=g[a]/(g[a]-g[b]);X+=(a&1)+((b&1)-(a&1))*t;Y+=(a>>1&1)+((b>>1&1)-(a>>1&1))*t;Z+=(a>>2)+((b>>2)-(a>>2))*t;k++;}id[I]=p.length/3;p.push(o[0]+(x+X/k)*c,o[1]+(y+Y/k)*c,o[2]+(z+Z/k)*c);}
  const q=(a,b,c,e,f)=>{if(a<0||b<0||c<0||e<0)return;f?ix.push(a,b,c,a,c,e):ix.push(a,c,b,a,e,c);},dy=nx,dz=nx*ny;
  for(let z=1;z<nz-1;z++)for(let y=1;y<ny-1;y++)for(let x=1;x<nx-1;x++){const I=(z*ny+y)*nx+x,a=d[I]<0;if(a!==(d[I+1]<0))q(id[I-dy-dz],id[I-dz],id[I],id[I-dy],a);if(a!==(d[I+dy]<0))q(id[I-1-dz],id[I-1],id[I],id[I-dz],a);if(a!==(d[I+dz]<0))q(id[I-1-dy],id[I-dy],id[I],id[I-1],a);}
  let v=Float32Array.from(p);const V=v.length/3,cnt=new Float32Array(V);for(let i=0;i<ix.length;i+=3){cnt[ix[i]]+=2;cnt[ix[i+1]]+=2;cnt[ix[i+2]]+=2;}
  const avg=s=>{const r=new Float32Array(s.length);for(let i=0;i<ix.length;i+=3){const a=ix[i]*3,b=ix[i+1]*3,e=ix[i+2]*3;for(let j=0;j<3;j++){r[a+j]+=s[b+j]+s[e+j];r[b+j]+=s[a+j]+s[e+j];r[e+j]+=s[a+j]+s[b+j];}}for(let i=0;i<V;i++)for(let j=0;j<3;j++)r[i*3+j]/=cnt[i]||1;return r;};
  for(let r=0;r<relax;r++){const a=avg(v),w=r%2?-.52:.5;for(let i=0;i<v.length;i++)v[i]+=w*(a[i]-v[i]);}
  const G=new T.BufferGeometry();G.setIndex(ix);G.setAttribute('position',new T.BufferAttribute(v,3));G.computeVertexNormals();let m=G.attributes.normal.array;for(let r=0;r<nr;r++){const a=avg(m);for(let i=0;i<V;i++){let X=m[i*3]+a[i*3],Y=m[i*3+1]+a[i*3+1],Z=m[i*3+2]+a[i*3+2],l=Math.hypot(X,Y,Z)||1;m[i*3]=X/l;m[i*3+1]=Y/l;m[i*3+2]=Z/l;}}
  G.setAttribute('normal',new T.BufferAttribute(m,3));
  // how closed in each place is: metal darkens where metal stands beside it
  const col=new Float32Array(v.length);for(let i=0;i<V;i++){let s=0;for(let h=1;h<=5;h++){const e=h*.11;s+=Math.max(0,e-this.at(v[i*3]+m[i*3]*e,v[i*3+1]+m[i*3+1]*e,v[i*3+2]+m[i*3+2]*e))/Math.pow(1.5,h-1);}const a=Math.max(.06,1-2.1*s);col[i*3]=col[i*3+1]=col[i*3+2]=a;}
  let b=col;for(let r=0;r<3;r++)b=avg(b);G.setAttribute('color',new T.BufferAttribute(b,3));G.userData.tris=ix.length/3;return G;}
}
// A studio with bent strips of light, so that metal looks poured.
export function room(gl,{dark='#020204',mid='#5b6478',light='#ffffff',a='#2a3cff',b='#8f6bff',hard=.5,amount=.5,seed=0,gain=2.2}={}){
 const s=new T.Scene();s.add(new T.Mesh(new T.SphereGeometry(20,64,48),new T.ShaderMaterial({side:1,uniforms:{D:{value:new T.Color(dark)},M:{value:new T.Color(mid)},L:{value:new T.Color(light)},A:{value:new T.Color(a)},B:{value:new T.Color(b)},h:{value:hard},q:{value:amount},s:{value:seed},g:{value:gain}},
 vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 d;uniform vec3 D,M,L,A,B;uniform float h,q,s,g;
 void main(){vec3 n=normalize(d);vec3 w=n+.2*sin(n.yzx*2.6+s)+.05*sin(n.zxy*5.3+s*2.);
 float y=w.y+.35*w.x;float f=.5+.5*sin(y*5.2+1.1+s+1.2*w.z);float lit=smoothstep(1.-q-h*.25,1.-q+h*.25,f);
 vec3 c=mix(D,M,smoothstep(-.7,.9,w.y)*.55);c=mix(c,L*g,lit*smoothstep(-.75,.25,w.y+.3*w.z));
 c=mix(c,A*1.9,smoothstep(.35,.95,w.x*.8-w.y*.5)*.75);c=mix(c,B*1.7,smoothstep(.45,1.,-w.x*.85-w.y*.35)*.65);
 c+=L*6.*smoothstep(.93,.99,dot(n,normalize(vec3(-.45,.75,.5))));c+=L*4.*smoothstep(.965,.99,dot(n,normalize(vec3(.7,.35,.62))));gl_FragColor=vec4(c,1.);}`})));
 const pm=new T.PMREMGenerator(gl),t=pm.fromScene(s,.004,.1,100).texture;pm.dispose();return t;}
export const metal=(env,o={})=>new T.MeshPhysicalMaterial({color:'#f2f4fa',metalness:1,roughness:.05,envMap:env,vertexColors:true,...o});
export function stage(W=1920,H=1080,S=1.5){const c=document.createElement('canvas'),gl=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});gl.setPixelRatio(1);gl.setSize(W*S,H*S,false);gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=1.05;const fov=22,z=5.4/Math.tan(fov*Math.PI/360),cam=new T.PerspectiveCamera(fov,W/H,.5,80);cam.position.z=z;return {gl,c,cam,scene:new T.Scene()};}
