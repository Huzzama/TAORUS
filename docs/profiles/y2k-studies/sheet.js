import {T,SHAPES,MATERIALS,bake,room} from './hearts.js';
const c=document.querySelector('canvas'),gl=new T.WebGLRenderer({canvas:c,antialias:true,alpha:true,preserveDrawingBuffer:true});gl.setPixelRatio(1);gl.setSize(1800,620,false);gl.toneMapping=T.ACESFilmicToneMapping;gl.toneMappingExposure=.95;
const s=new T.Scene(),cam=new T.PerspectiveCamera(20,1800/620,1,60);cam.position.set(0,-.15,11.6);const info=[];
const L=[['drip','chrome','mono'],['solid','glass','cool'],['spike','chrome','cool'],['web','pearl','pearl']];
// something behind the glass, so that it has something to bend
const back=new T.Mesh(new T.PlaneGeometry(2.6,3),new T.ShaderMaterial({vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;void main(){vec2 p=u*2.-1.;float l=smoothstep(.06,.0,abs(fract(p.y*5.+sin(p.x*4.)*.5)-.5)-.1);vec3 c=mix(vec3(.02,.05,.2),vec3(.15,.75,1.),l)*smoothstep(1.,.2,length(p));gl_FragColor=vec4(c,1.);}'}));back.position.set(-1.45,0,-1.6);s.add(back);
L.forEach(([a,m,t],i)=>{const t0=performance.now(),g=bake(SHAPES[a]),ms=performance.now()-t0;info.push([a,g.attributes.position.count,g.index.count/3,Math.round(ms)]);const o=new T.Mesh(g,MATERIALS[m](room(gl,t)));o.position.x=(i-1.5)*2.85;o.rotation.set(-.08,[-.28,.35,-.2,.3][i],[.04,-.08,.0,.06][i]);o.scale.setScalar(.92);s.add(o);});
gl.render(s,cam);window.info={info,...gl.info.memory,programs:gl.info.programs.length,calls:gl.info.render.calls,api:gl.capabilities.isWebGL2};window.done=1;
