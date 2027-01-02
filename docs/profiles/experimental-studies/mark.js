// Constructed lettering: thick strokes, thin slits. Every letter fills its box.
const L={A:'111/101/111/101/101',B:'111/101/111/101/111',C:'111/100/100/100/111',D:'111/101/101/101/111',E:'111/100/111/100/111',F:'111/100/111/100/100',G:'111/100/101/101/111',H:'101/101/111/101/101',I:'1/1/1/1/1',J:'001/001/001/101/111',K:'101/101/111/101/101',L:'100/100/100/100/111',M:'11111/10101/10101/10101/10101',N:'111/101/101/101/101',O:'111/101/101/101/111',P:'111/101/111/100/100',Q:'111/101/101/111/001',R:'111/101/111/101/101',S:'111/100/111/001/111',T:'111/010/010/010/010',U:'101/101/101/101/111',V:'101/101/101/101/010',W:'10101/10101/10101/10101/11111',X:'101/101/111/101/101',Y:'101/101/111/010/010',Z:'111/001/111/100/111','0':'111/101/101/101/111','1':'1/1/1/1/1','2':'111/001/111/100/111','3':'111/001/111/001/111','4':'101/101/111/001/001','5':'111/100/111/001/111','6':'111/100/111/101/111','7':'111/001/001/001/001','8':'111/101/111/101/111','9':'111/101/111/001/111','&':'110/110/101/110/111'};
// which outer corners are shaped: tl tr br bl
const S={A:'1100',B:'0110',C:'1001',D:'0110',E:'1001',F:'1000',G:'1001',J:'0001',K:'0000',N:'0100',O:'1111',P:'0110',Q:'1100',R:'0100',S:'1010',U:'0011',V:'0011',Y:'0010',Z:'0000',L:'0001',M:'1100',W:'0011',T:'0000','0':'1111','2':'0101','3':'0110','5':'0010','6':'1011','8':'1111','9':'1100'};
const COL={T:[.3,.4,.3],Y:[.36,.34,.36],V:[.36,.28,.36]};
function wid(c){return c==='I'||c==='1'?.42:c===' '?.3:/[MW]/.test(c)?1.5:1}
function glyph(c,x,y,w,h,t,cut){const g=L[c];if(!g)return '';const R=g.split('/'),n=R[0].length;
 const slit=Math.max(t*.3,1.5);let cols;if(n===1)cols=[w];else if(n===5){const s=(w-2*slit)/3;cols=[s,slit,s,slit,s]}else if(COL[c]){const k=COL[c].reduce((a,b)=>a+b);cols=COL[c].map(v=>v/k*w)}else{const s=Math.min((w-slit)/2,Math.max(t,(w-slit)/2));cols=[s,slit*(w>t*3.2?2:1),s];const k=(cols[1]-slit)/2;cols[0]-=k;cols[2]-=k}
 const th=Math.min(t,(h)/4.2),rest=h-3*th;const rows=[th,rest*.42,th,rest*.58,th];
 const X=[x],Y=[y];cols.forEach((v,i)=>X.push(X[i]+v));rows.forEach((v,i)=>Y.push(Y[i]+v));let d='';const at=(r,k)=>r>=0&&r<5&&k>=0&&k<n&&R[r][k]==='1';
 const sh=(S[c]||'0000');
 for(let r=0;r<5;r++)for(let k=0;k<n;k++){if(!at(r,k))continue;let a=X[k],b=X[k+1],p=Y[r],q=Y[r+1];const o=.4;const bite=(b-a)*(c==='K'||c==='X'?.5:.32);if(r===2&&k===n-1&&'BRKX'.includes(c))b-=bite;if(r===2&&k===0&&c==='X')a+=bite;
  const big=Math.min(t*1.0,(b-a),th)*.98;
  const tl=!at(r-1,k)&&!at(r,k-1)&&(r===0&&k===0&&sh[0]==='1')?big:0,tr=!at(r-1,k)&&!at(r,k+1)&&((r===0&&k===n-1&&sh[1]==='1'))?big:0,br=!at(r+1,k)&&!at(r,k+1)&&((r===4&&k===n-1&&sh[2]==='1'))?big:0,bl=!at(r+1,k)&&!at(r,k-1)&&(r===4&&k===0&&sh[3]==='1')?big:0;
  if(at(r,k+1))b+=o;if(at(r+1,k))q+=o;
  const C=(R0,x1,y1,cx,cy)=>R0?(cut?`L${x1} ${y1}`:`A${R0} ${R0} 0 0 1 ${x1} ${y1}`):'';
  d+=`M${a+tl} ${p}H${b-tr}${C(tr,b,p+tr)}V${q-br}${C(br,b-br,q)}H${a+bl}${C(bl,a,q-bl)}V${p+tl}${C(tl,a+tl,p)}Z`}
 return d}
// lines fill the whole box; `dot`: one round letter becomes a disc in the accent colour
function mark(text,W,H,{cut=false,gap=null,lines=null,dot=true,fill='currentColor',accent=null,extra='',pad=0}={}){
 const words=text.toUpperCase().replace(/[^A-Z0-9& ]/g,'').split(' ').filter(Boolean);let ls=lines;
 if(!ls){let best=null;for(let m=1;m<(1<<(words.length-1))*2;m+=2){const a=[[words[0]]];for(let i=1;i<words.length;i++)(m>>i)&1?a.push([words[i]]):a.at(-1).push(words[i]);const s=a.map(l=>l.join(' ')),u=s.map(l=>[...l].reduce((q,c)=>q+wid(c),0));const lh=H/s.length;const asp=u.map(v=>(W/v)/lh);const sc=asp.reduce((q,v)=>q+Math.abs(Math.log(v/.62)),0)/s.length+(s.length>3?1:0);if(!best||sc<best.sc)best={sc,s}}ls=best.s}
 const n=ls.length,G=gap??Math.max(3,H/n*.07),lh=(H-G*(n-1))/n;let d='',dots='',used=!dot||!accent;
 ls.forEach((l,i)=>{const ch=[...l],u=ch.reduce((q,c)=>q+wid(c),0),g2=G*.75,unit=(W-g2*(ch.length-1))/u;const t=Math.min(unit*.42,lh*.25);let x=0;const y=i*(lh+G);
  for(const c of ch){const w=wid(c)*unit;if(!used&&'O0QD'.includes(c)&&w/lh>.45){used=true;const r=Math.min(w,lh)/2;d+=`M${x} ${y}h${w}v${lh}h${-w}z`;dots+=`<circle cx="${x+w/2}" cy="${y+lh/2}" r="${r*.78}" fill="${accent}"/><circle cx="${x+w/2}" cy="${y+lh/2}" r="${r*.2}" fill="${fill}"/>`}
   else d+=glyph(c,x,y,w,lh,t,cut);x+=w+g2}});
 return `<svg class="mark" role="img" aria-label="${text}" viewBox="${-pad} ${-pad} ${W+2*pad} ${H+2*pad}" width="${W+2*pad}" height="${H+2*pad}" ${extra}><path class="body" d="${d}" fill="${fill}"/>${dots}</svg>`}
