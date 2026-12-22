/* eslint-disable @typescript-eslint/no-unused-vars, @typescript-eslint/no-unused-expressions */
/* Runs in the browser, see bake.mjs. Builds a carved frame as a height map, then lights it from above. */
function carve(w,h,e,kind,big,S,pad){
 const OW=w+2*e,OH=h+2*e,W=Math.round((OW+2*pad)*S),H=Math.round((OH+2*pad)*S);
 const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.setTransform(S,0,0,S,pad*S,pad*S);return x};
 const o=mk();o.globalCompositeOperation='lighten';
 const dome=(x,y,r,a)=>{if(r<.15)return;const g=o.createRadialGradient(x,y,0,x,y,r);for(let i=0;i<=6;i++){const t=i/6,v=Math.round(255*a*Math.sqrt(1-t*t));g.addColorStop(t,`rgb(${v},${v},${v})`)}o.fillStyle=g;o.beginPath();o.arc(x,y,r,0,7);o.fill()};
 const sweep=(f,r0,a,n=60)=>{for(let i=0;i<=n;i++){const t=i/n,[x,y]=f(t);dome(x,y,r0(t),a)}};
 const at=(cx,cy,rot,fx,fn)=>{const c=Math.cos(rot),s=Math.sin(rot);fn((x,y)=>{x*=fx;return[cx+x*c-y*s,cy+x*s+y*c]})};
 // a leaf: tapered body, tip curls, a cut on either side of the rib
 const leaf=(m,x,y,ang,len,wd,a,curl=0)=>{const p=t=>{const g=ang+curl*t*t;return m(x+Math.cos(g)*len*t,y+Math.sin(g)*len*t)};len*=.86;wd*=1.42;sweep(p,t=>wd*Math.pow(Math.sin(Math.PI*Math.min(1,.16+t*.84)),.8)*(1-.25*t)+.2,a,34);cuts.push([p,wd])};
 const cuts=[];
 const volute=(m,x,y,r,dir,turns,wd,a,st=0)=>{const p=t=>{const g=st+dir*t*turns*6.283,q=r*Math.pow(1-t,.85)+wd*.5;return m(x+Math.cos(g)*q,y+Math.sin(g)*q)};sweep(p,t=>wd*(1-.45*t),a,90);const c=m(x,y);dome(c[0],c[1],wd*1.15,a)};
 const shell=(m,x,y,r,n,a)=>{for(let i=0;i<n;i++){const g=-Math.PI/2+(i-(n-1)/2)*(2.5/(n-1)),l=r*1.06*(1-.2*Math.abs(i-(n-1)/2)/((n-1)/2));leaf(m,x,y,g,l,r*.15,a)}const c=m(x,y);dome(c[0],c[1],r*.23,a)};
 const sides=[[OW/2,0,0,OW],[OW,OH/2,Math.PI/2,OH],[OW/2,OH,Math.PI,OW],[0,OH/2,-Math.PI/2,OH]];
 const corners=[[0,0,-Math.PI/4],[OW,0,Math.PI/4],[OW,OH,Math.PI*3/4],[0,OH,-Math.PI*3/4]];
 // The corner: a shell that opens towards the point. Nothing leaves the frame.
 const nook=(size,n)=>{
  corners.forEach(([x,y,rot])=>at(x,y,rot,1,m=>shell(m,0,e*(.30+size*.62),e*size,n,1)))};
 const vine=(from,A)=>sides.forEach(([cx,cy,rot,L])=>{const st=big&&L>=e*7.5?e*1.12:0,free=L/2-e*from-st,P=e*1.3,n=Math.max(1,Math.round(free/P)),q=free/n;[1,-1].forEach(f=>at(cx,cy,rot,f,mm=>{const m=(x,y)=>mm(x+st,y),mid=e*.47;sweep(t=>m(t*free,mid+A*Math.sin(t*n*Math.PI)),()=>e*.035,.6,n*40);
   for(let i=0;i<n;i++){const s=(i+.5)*q,up=i%2?-1:1;volute(m,s,mid-up*A*.55,e*.105,up,1.35,e*.034,.72,up>0?1.2:-1.2);leaf(m,s+q*.18,mid+up*A*.7,up*.5,q*.42,e*.075,.78,-up*1.1);leaf(m,s-q*.22,mid+up*A*.3,up*2.3,q*.3,e*.055,.66,up*.8)}}))});
 const beads=(d,r,per,a,skip=0)=>sides.forEach(([cx,cy,rot,L])=>{const len=L-2*d,n=Math.max(4,Math.round(len/per)),q=len/n;at(cx,cy,rot,1,m=>{for(let i=0;i<=n;i++){const s=-len/2+i*q;if(Math.abs(s)>L/2-skip)continue;const c=m(s,d);dome(c[0],c[1],r,a)}})});
 if(kind=='gilt'){
  beads(e*.12,e*.062,e*.15,.62);beads(e*.9,e*.05,e*.115,.5);
  vine(1.12,e*.12);nook(.84,7);
  if(big)sides.forEach(([cx,cy,rot,L])=>{if(L<e*7.5)return;[1,-1].forEach(f=>at(cx,cy,rot,f,m=>{leaf(m,e*.26,e*.52,-.12,e*1.02,e*.10,.88,.30);}));at(cx,cy,rot,1,m=>shell(m,0,e*.74,e*.62,7,1))});
 }else if(kind=='parcel'){
  beads(e*.12,e*.055,e*.14,.55);beads(e*.9,e*.05,e*.115,.5);vine(1.10,e*.10);nook(.80,7);
 }else if(kind=='rope'){
  beads(e*.9,e*.05,e*.115,.5);nook(.92,7);
 }else if(kind=='fluted'){
  beads(e*.12,e*.062,e*.15,.62);beads(e*.9,e*.05,e*.115,.5);nook(.88,7);
 }else if(kind=='garland'){
  beads(e*.9,e*.05,e*.115,.5);
  // bay leaves in pairs from the middle of each side, a berry in every fork
  sides.forEach(([cx,cy,rot,L])=>{const from=e*.3,free=L/2-e*1.05-from,n=Math.max(2,Math.round(free/(e*.40))),q=free/n;[1,-1].forEach(f=>at(cx,cy,rot,f,m=>{sweep(t=>m(from+t*free,e*.47),()=>e*.03,.45,n*12);
   for(let i=0;i<n;i++){const x=from+i*q;[1,-1].forEach(v=>{leaf(m,x,e*.47+v*e*.02,v*.46,q*1.42,e*.082,.80,-v*.25);if(i%2){const c=m(x+q*.98,e*.47+v*e*.20);dome(c[0],c[1],e*.036,.72)}})}}));
   at(cx,cy,rot,1,m=>{for(let i=-2;i<=2;i++)sweep(t=>m(i*e*.095+(t-.5)*e*.12,e*(.24+.46*t)),()=>e*.05,.86,30)})});
  // rosettes
  corners.forEach(([x,y,rot])=>at(x,y,rot,1,m=>{const Y=e*.66;for(let i=0;i<8;i++)leaf(m,0,Y,i*Math.PI/4+Math.PI/8,e*.36,e*.085,.72);for(let i=0;i<8;i++)leaf(m,0,Y,i*Math.PI/4,e*.25,e*.07,.95);const c=m(0,Y);dome(c[0],c[1],e*.085,1)}));
 }else if(kind=='slim'){beads(e*.24,e*.1,e*.27,.6);beads(e*.86,e*.07,e*.18,.5);nook(.86,5)}
 else if(kind=='walnut'){beads(e*.88,e*.065,e*.15,.55);beads(e*.1,e*.05,e*.13,.42);nook(.90,7)}
 else{beads(e*.9,e*.05,e*.12,.5);nook(.78,7)}
 o.globalCompositeOperation='multiply';o.lineCap='round';cuts.forEach(([p,wd])=>{o.strokeStyle='rgb(208,208,208)';o.lineWidth=wd*.17;o.beginPath();for(let i=1;i<9;i++){const c=p(i/10);i>1?o.lineTo(...c):o.moveTo(...c)}o.stroke()});
 const D=o.getImageData(0,0,W,H).data,N=W*H,Z=new Float32Array(N),G=new Float32Array(N),A=new Float32Array(N),R=new Uint8Array(N);
 const ss=(a,b,v)=>{v=Math.min(1,Math.max(0,(v-a)/(b-a)));return v*v*(3-2*v)},bump=(a,b,v)=>v<=a||v>=b?0:Math.sqrt(1-((v-(a+b)/2)/((b-a)/2))**2);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,x=i/S-pad,y=j/S-pad,l=x,r=OW-x,t=y,b=OH-y,d=Math.min(l,r,t,b),u=d/e,side=d==t?0:d==r?1:d==b?2:3,s=side%2?y-OH/2:x-OW/2,orn=D[k*4]/255;let z=0,g=1,base=u>=0&&u<=1;
  if(base){ if(kind=='gilt'||kind=='parcel'||kind=='garland'){z=.2+.42*ss(0,.07,u)-.12*bump(.05,.19,u)+.14*bump(.18,.25,u)-.4*bump(.24,.72,u)+.12*bump(.7,.82,u)-.18*ss(.8,1,u);if(kind=='parcel')g=u>.255&&u<.70?0:1}
   else if(kind=='rope'){const f=s/(e*.46)+(u-.48)*2.3,c=Math.abs(Math.cos(Math.PI*f));z=.2+.34*ss(0,.07,u)-.10*bump(.06,.17,u)-.2*bump(.15,.24,u)+bump(.2,.76,u)*(.40+.24*Math.pow(c,.55)+.03*Math.cos(Math.PI*f*8))-.2*bump(.74,.82,u)-.18*ss(.8,1,u)}
   else if(kind=='fluted'){const P=e*.27,L=side%2?OH:OW,n=Math.max(1,Math.round(L/P/2)*2),f=((s/(L/n))%1+1)%1*2-1,in1=ss(.26,.33,u)*(1-ss(.64,.71,u));z=.2+.42*ss(0,.07,u)-.12*bump(.05,.19,u)+.14*bump(.18,.25,u)+.05-.14*ss(.2,.72,u)-in1*.20*Math.sqrt(Math.max(0,1-(f/.80)**2))+.12*bump(.7,.82,u)-.18*ss(.8,1,u)}
   else if(kind=='slim')z=.2+.4*ss(0,.12,u)-.12*bump(.1,.38,u)+.22*bump(.36,.76,u)-.22*ss(.74,1,u);
   else if(kind=='walnut'){z=.2+.35*ss(0,.06,u)+.42*bump(.12,.78,u)-.3*ss(.76,1,u);g=u<.16||u>.8?1:0}
   else{const rip=(a,b,p)=>u>a&&u<b?.05*Math.sin(s*6.283/p)*bump(a,b,u):0;z=.22+.34*ss(0,.08,u)+.2*bump(.08,.26,u)+rip(.08,.26,2.6)-.22*bump(.28,.52,u)+.24*bump(.52,.76,u)+rip(.52,.76,2.1)-.26*ss(.76,1,u);g=u>.8?1:0} }
  if(orn>.06){z=Math.max(z,z*.55+orn*.82);g=Math.max(g,ss(.06,.2,orn))}
  Z[k]=z*e*.62;G[k]=g;A[k]=base?1:0;R[k]=side}
 const blur=(src,r)=>{let a=src;for(let p=0;p<2;p++){const b=new Float32Array(N);for(let j=0;j<H;j++){let s=0;for(let i=-r;i<W;i++){if(i+r<W)s+=a[j*W+i+r];if(i-r-1>=0)s-=a[j*W+i-r-1];if(i>=0)b[j*W+i]=s/(2*r+1)}}const c=new Float32Array(N);for(let i=0;i<W;i++){let s=0;for(let j=-r;j<H;j++){if(j+r<H)s+=b[(j+r)*W+i];if(j-r-1>=0)s-=b[(j-r-1)*W+i];if(j>=0)c[j*W+i]=s/(2*r+1)}}a=c}return a};
 const zs=blur(Z,1),oc=blur(Z,Math.round(e*S*.075)),oc2=blur(Z,Math.round(e*S*.03)||1);let sd=9;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;const nz=blur(Float32Array.from({length:N},rn),Math.round(3*S)),nf=blur(Float32Array.from({length:N},rn),1);
 const out=new ImageData(W,H),q=out.data;
 for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const k=j*W+i;if(A[k]<=0)continue;let nx=(zs[k-1]-zs[k+1])*S*.62,ny=(zs[k-W]-zs[k+W])*S*.62;const il=1/Math.hypot(nx,ny,1);nx*=il;ny*=il;const n=il,df=Math.max(0,nx*-.3+ny*-.68+n*.67),hz=Math.max(0,nx*-.17+ny*-.4+n*.9),cav=Math.min(1,Math.max(0,.62+(Z[k]-oc[k])*.2+(Z[k]-oc2[k])*.35)),w=(nz[k]-.5)*5+(nf[k]-.5)*.5;
  const sp=Math.pow(hz,26)*.75,L=.16+df*1.02;let c;
  if(G[k]>.5){const m=Math.min(1,Math.max(0,cav+w*.18));c=[98+m*142,52+m*128,24+m*66].map((v,z)=>v*L*(.5+.5*cav)+sp*[255,222,150][z])}
  else{const ax=R[k]%2?[i/S*1.7,j/S*.09]:[j/S*1.7,i/S*.09],gr=.5+.5*Math.sin(ax[0]*2.2+Math.sin(ax[1]*2+ax[0]*.35)*2.4+w*3);const b=kind=='walnut'?[92+gr*34,52+gr*20,29+gr*10]:[40+gr*7,35+gr*6,32+gr*5];c=b.map((v,z)=>v*(L*1.05)*(.5+.5*cav)+sp*(kind=='walnut'?[95,72,48]:[120,112,100])[z])}
  q[k*4]=c[0];q[k*4+1]=c[1];q[k*4+2]=c[2];q[k*4+3]=A[k]*255}
 o.setTransform(1,0,0,1,0,0);o.globalCompositeOperation='copy';o.putImageData(out,0,0);return o.canvas.toDataURL()}
