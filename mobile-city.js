// Mobile-only, stylized 3D survey of an imaginary riverfront.
// Coordinates stay in world space while the camera rises to a plan view.
function mobileRenderer(canvas){
  const ctx=canvas.getContext("2d",{alpha:false});
  const {sin,cos,min,max,abs,ceil,floor}=Math;
  let seed=307;
  const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const jitter=()=>rand()-.5;
  const bank=x=>11+2.2*sin(.093*x)+1.4*cos(.047*x);
  // One point occupies eight bytes. xyz are signed fixed point, the last
  // word holds a material and an ink density. No new objects per point.
  let samples=new Int16Array(4*310000),used=0;
  function dot(x,y,z,material,ink){
    if(used===samples.length){
      const larger=new Int16Array(used*2);
      larger.set(samples);samples=larger;
    }
    samples[used++]=x*192;samples[used++]=y*192;samples[used++]=z*192;
    samples[used++]=material*256+min(255,max(0,ink*255));
  }
  function line(x,y,z,X,Y,Z,mat,ink,step=.12){
    const n=ceil(Math.hypot(X-x,Y-y,Z-z)/step)||1;
    for(let j=0;j<=n;j++){
      const u=j/n;
      dot(x+u*(X-x),y+u*(Y-y),z+u*(Z-z),mat,ink+.08*jitter());
    }
  }
  const buildings=[];
  function block(x,y,w,d,h,base=0,style=0,mat=0){
    const start=used,near=min(1,max(.18,1.19+y*.016));
    const x0=x-w/2,x1=x+w/2,y0=y-d/2,y1=y+d/2,top=base+h;
    const brightness=(.8+.2*rand())*near;
    // Only the south and east faces can be visible on this camera arc.
    const pitch=y<-24?.50:.37;
    const rows=ceil(h/pitch);
    for(let face=0;face<2;face++){
      const across=face===0,n=ceil((across?w:d)/(y<-24?.43:.29));
      const shade=brightness*(across?.72:1);
      for(let i=0;i<n;i++){
        const bands=style===1 ? (i%4===0?.36:1) : style===2 ? (i%3===0?1:.57) : (.72+.28*rand());
        const u=(i+.5)/n;
        for(let j=0;j<rows;j++){
          const z=base+(j+.5)*h/rows;
          const window=rand()<.12?.42:1;
          const ink=shade*(bands*window+(j%6===1?.08:0)+jitter()*.25);
          dot(across?x0+w*u+jitter()*.08:x1,across?y1:y0+d*u+jitter()*.08,
              z+jitter()*.064,mat,ink);
        }
      }
      const X=across?x0:x1,Y=across?y1:y0;
      line(X,Y,top,x1,y1,top,mat,shade,.15);
      line(X,Y,base,X,Y,top,mat,shade,.16);
      if(h>9)for(let j=4;j<rows;j+=style===1?10:5){
        const z=base+j*h/rows;
        line(X,Y,z,x1,y1,z,mat,shade*.84,.19);
      }
    }
    line(x1,y1,base,x1,y1,top,mat,brightness);
    for(let j=0;j<w*d*4;j++)dot(x+w*jitter(),y+d*jitter(),top,mat,brightness*(.2+.42*rand()));
    line(x0,y0,top,x1,y0,top,mat,brightness*.62);
    line(x0,y0,top,x0,y1,top,mat,brightness*.64);
    buildings.push({x,y,w,d,base,top,start,end:used,mat,brightness,order:0});
  }
  // Distant ridges. Leave a pale sky between the peaks and the tall roofs.
  for(let j=0;j<19500;j++){
    const x=rand()*175-112,y=-71+rand()*20;
    const ridge=9+3.5*cos(x*.12)+2.5*sin(x*.26+y*.24)+1.5*cos(x*.57+y*.3);
    dot(x,y,ridge*(-51-y)/20+rand(),0,.055+rand()*.13);
  }
  const terrain=used;
  // Gridded low and mid-rise districts with a clear avenue at the crossing.
  for(let row=0;row<8;row++){
    const y=-46+row*7;
    for(let col=-12;col<=10;col++){
      const x=col*7;
      if(abs(x+21)<3 && y>=-11)continue;
      if(y>=-18 && y<=-4 && [7,-21,28].some(v=>abs(v-x)<7.5) && y!==-4)continue;
      if(rand()<.13)continue;
      const split=rand()<.43?2:1;
      for(let i=0;i<split;i++){
        const px=x+((i+.5)/split-.5)*5.9;
        const w=(3.5+rand()*2.1)/split,d=3+rand()*2.4;
        const height=1.3+rand()**1.6*(row<3?6:row===7?5:row===6?10:13);
        const shift=col===-2 && row===7 ? 2.3 : 0;
        block(px+shift,y,w,d,height,0,col%3,rand()<.045?2:0);
        if(height>5)block(px+shift,y,w*.56,d*.58,.85,height);
      }
    }
  }
  // A stepped central tower, a pair of shorter office towers, roof plant
  // and an antenna. The asymmetric profile remains readable on a phone.
  block(7,-12,7.5,7,20,0,1);
  block(7,-12,6.1,5.7,9,20,1);
  block(7,-12,4.4,4.3,4,29,1);
  block(7,-12,2,2,1,33);
  block(-24,-13,7,6,21,0,2);
  block(-24,-13,5.8,5,1.6,21,1);
  block(-13,-16,4.5,5,15,0,1);
  block(28,-10,6,6.5,17,0,1,2);
  block(28,-10,4.5,4.2,2,17);
  block(34,-13,4,4,13);
  block(-30,-6,3,4,7);
  block(-26,-4,4,4,4.3);
  block(1,-12,3,4,7);
  block(13,-15,3,4,12);
  block(24,-17,5,4,8);
  block(33,-17,4,3,6);
  const antenna=used;
  line(7,-12,34,7,-12,38,0,.94);
  line(-24,-13,22.6,-24,-13,25,0,.83);
  const street=used;
  // Shaded footpaths and avenues join the bridge to the street grid.
  for(let j=0;j<8;j++){
    const y=-49.5+j*7;
    for(const dy of [-.52,0,.52])line(-80,y+dy,0,70,y+dy,0,0,.24,.24);
  }
  for(let j=-11;j<=10;j++){
    const x=j*7+3.5;
    for(const dx of [-.57,0,.57])line(x+dx,-57,0,x+dx,bank(x)-2,0,0,.27,.22);
  }
  // Thin bands along the curved promenade and tree-lined waterfront.
  function trees(x,y,size){
    for(let j=0;j<26;j++){
      const t=rand()*6.283,r=size*rand()**.45;
      dot(x+r*cos(t),y+r*sin(t),size*(1.5-r/size+rand()*.6),3,.4+.47*rand());
    }
  }
  for(let i=-700;i<=700;i++){
    const x=i*.11,y=bank(x);
    for(const dy of [0,-.35,-2.1,-4.3])dot(x,y+dy,.1,0,dy===0?.77:.39);
    for(let j=0;j<3;j++)dot(x,y-rand()*1.9,.16,3,.35+.22*rand());
    if(i%7===0 && abs(x+18)>3)trees(x,y-1.24,.45+rand()*.58);
    if(i%8===0)trees(x,y+42,.52+rand());
  }
  // The boulevard bends into the approach instead of ending at the water.
  for(let i=-7;i<=7;i++){
    const dx=i*.22;
    const ink=abs(i)===7?.72:i===0?.14:.39;
    line(-18.5+dx,-21,0,-18.5+dx,2,0,0,ink);
    line(-18.5+dx,2,0,-15.2+dx,8,0,0,ink);
    line(-15.2+dx,8,0,-10+dx,14,0,0,ink);
    line(36+dx,57,0,55+dx,74,0,0,ink);
  }
  for(const [x,y,w,d] of [[-21,-4,1.4,12],[-15,-5,3.4,10],[2,4,3,4],[34,-4,4,4],[-2,-17,5,5],[13,-9,5,4]]){
    for(let i=0;i<64;i++)trees(x+w*jitter(),y+d*jitter(),.36+rand()*.65);
  }
  for(let j=0;j<230;j++){
    const x=rand()*140-70,y=bank(x)+43+rand()*6;
    if(abs(x-30)>4)trees(x,y,rand()+.7);
  }
  for(let i=0;i<12000;i++){
    const x=rand()*150-75,y=bank(x)+42+rand()*18;
    dot(x,y,0,3,.08+.31*rand());
  }
  const water=used;
  for(let i=0;i<24000;i++){
    const x=rand()*158-79,y=bank(x)+.2+rand()*40;
    dot(x,y,-.28,1,.15+.34*rand());
  }
  for(let j=0;j<2600;j++){
    const t=rand()*.78+.095;
    dot(-16+52*t+rand()*4,7+50*t+rand()*3,-.2,0,rand()*.32+.12);
  }
  const bridge=used;
  // Diagonal suspension bridge. Both traffic lanes follow the same deck.
  const ax=-16,ay=7;
  const run=52,rise=50;
  function span(t,xoff,z,T,Xoff,Z,mat,ink,step){
    line(ax+run*t-.67*xoff,ay+rise*t+.74*xoff,z,ax+run*T-.67*Xoff,ay+rise*T+.74*Xoff,Z,mat,ink,step);
  }
  for(let i=0;i<23;i++)span(0,-1.65+i*.15,1.8,1,-1.65+i*.15,1.8,0,.34+.4*rand());
  for(let i=1;i<12;i++){
    const t=i/12;
    for(const side of [-1,1])span(t,side,-.4,t,side,1.82,0,.85);
  }
  for(const side of [-1.56,1.56]){
    span(0,side,1.7,1,side,1.7,0,.98);
    span(0,side,2.22,1,side,2.22,0,.83);
    for(const t of [.27,.73]){
      for(let j=-2;j<=2;j++)span(t+j*.002,side,-.35,t+j*.002,side,11,0,.97);
      span(t,-1.56,10,t,1.56,10,0,.94);
      span(t,-1.56,6.5,t,1.56,6.5,0,.94);
    }
    const sag=t=>t<.27 ? 2.24+8.46*(t/.27)**1.8 :
      t>.73 ? 2.24+8.46*((1-t)/.27)**1.8 : 3.26+7.44*((t-.5)/.23)**2;
    for(let j=0;j<100;j++){
      const t=j*.01;
      span(t,side,sag(t),t+.01,side,sag(t+.01),0,.96,.08);
      if(j%3===0)span(t,side,2.26,t,side,sag(t),0,.71,.15);
    }
  }
  // Draw from back to front. A light solid pass for each visible surface
  // hides the samples behind it, without a full-canvas depth buffer.
  let W,H,img,pixels,previousTint=-1;
  const lut=new Uint32Array(1024),edges=new Uint32Array(1024);
  const inks=[[[15,52,83],[42,139,161],[217,94,44],[34,107,90]],
              [[114,204,247],[53,181,207],[255,147,80],[93,199,154]]];
  const aerial=[[106,69,101],[25,67,95],[242,125,57],[209,81,42]];
  function palette(dark,p){
    const key=(dark?256:0)+Math.round(255*p);
    if(key===previousTint)return;
    previousTint=key;
    const bg=dark?[16,26,35]:[253,252,249];
    for(let mat=0;mat<4;mat++){
      const color=inks[+dark][mat].map((v,k)=>v+(aerial[mat][k]-v)*p*(dark?.47:1));
      for(let t=0;t<256;t++){
        let rgb=0xff000000;
        for(let k=0;k<3;k++)rgb|=Math.round(bg[k]+(color[k]-bg[k])*t/255)<<(8*k);
        lut[mat*256+t]=rgb;
        edges[mat*256+t]=lut[mat*256+floor(t*.72)];
      }
    }
  }
  let k,ca,sa,st,ct,ox,oy,scan,clipY,facadeWeight;
  function scatter(start,end,bold,swath){
    const sc=k/192,xx=sc*ca,xy=sc*sa,yx=xy*st,yy=xx*st,yz=sc*ct;
    const out=pixels,points=samples,cx=ox,cy=oy,width=W,height=H,top=clipY;
    for(let j=start;j<end;j+=4){
      const x=points[j],y=points[j+1],z=points[j+2];
      const u=floor(cx+x*xx-y*xy),v=floor(cy+x*yx+y*yy-z*yz);
      if(u<0||u>=width-1||v<top||v>=height-1)continue;
      const at=u+width*v;
      const ink=swath && abs(x+.2*y-scan)<68?743:points[j+3];
      out[at]=lut[ink];
      if(bold){
        out[at+1]=edges[ink];
        // Stagger vertical coverage across samples instead of switching
        // the weight of every facade at the same zoom threshold.
        if(bold>1 && ((j>>2)&63)<bold-1)out[at+width]=edges[ink];
      }
    }
  }
  function drawBlock(b){
    const width=b.w*k*ca,depth=b.d*k*sa;
    const left=ox+k*(b.x*ca-b.y*sa)-(width+depth)*.5;
    const right=left+width+depth;
    if(left>=W||right<=0)return;
    const y=oy+k*(((b.x-b.w/2)*sa+(b.y+b.d/2)*ca)*st-b.top*ct);
    const rise=st*sa/ca,fall=st*ca/sa,height=k*ct*(b.top-b.base);
    if(y-depth*fall>H || y+width*rise+height<clipY)return;
    const light=b.brightness*255,offset=b.mat*256;
    const front=lut[offset+floor(light*.27)],side=lut[offset+floor(light*.56)];
    const lid=lut[offset+floor(light*.12)];
    for(let u=max(0,ceil(left));u<min(W,right);u++){
      const q=u-left;
      const top=y-min(q,depth)*fall+max(0,q-depth)*rise;
      const seam=y+min(q,width)*rise-max(0,q-width)*fall;
      const a=max(clipY,floor(top)),b=min(H,max(clipY,floor(seam))),c=min(H,ceil(seam+height));
      const paint=q<width?front:side;
      for(let row=a;row<b;row++)pixels[row*W+u]=lid;
      for(let row=b;row<c;row++)pixels[row*W+u]=paint;
    }
    scatter(b.start,b.end,facadeWeight,true);
  }
  function paintRiver(sec){
    // Step along the projected shore, so no per-pixel trigonometry is needed.
    const drift=sec*2;
    let x=(0-ox)/k/ca;
    for(let u=0;u<W;u++){
      let edge=bank(x);
      x=((u-ox)/k+edge*sa)/ca;
      edge=bank(x);
      const a=max(0,ceil(oy+((x*sa+edge*ca)*st+.25*ct)*k));
      const b=min(H,floor(a+40*k*st/ca));
      for(let row=a;row<b;row++){
        const band=((u*13+row*173+(drift*10|0))&255);
        pixels[row*W+u]=lut[256+35+(band>>4)];
      }
      x+=1/(k*ca);
    }
  }
  return function render({w,h,sec,progress,dark,ratio,crop=0,dock=0,skylineHeight=h-crop,flyover=0,orbit=0}){
    if(w!==W || h!==H){
      W=canvas.width=w;H=canvas.height=h;
      img=ctx.createImageData(w,h);pixels=new Uint32Array(img.data.buffer);
    }
    const p=progress*progress*(3-2*progress);
    palette(dark,p);
    // Small, continuous parallax around the scroll-selected angle. Keep the
    // horizon especially quiet next to text in the compact reading view.
    const drift=(1-.42*dock)*(1-.22*p);
    const yaw=.29+.22*p+.15*orbit+drift*.028*sin(sec*.31);
    const pitch=.365+1.005*p+drift*.006*sin(sec*.23);
    ca=cos(yaw);sa=sin(yaw);ct=cos(pitch);st=sin(pitch);
    const visible=h-crop;
    clipY=crop;
    const fullScale=min(w/99,h/90),smallScale=min(fullScale,skylineHeight/64);
    k=(fullScale+(smallScale-fullScale)*dock)*(1+.07*p);
    facadeWeight=1+Math.round(64*min(1,max(0,(k-4.5)/1.4)));
    // Follow the bridge inland so the street grid fills the overhead view.
    ox=w*.5+k*(p*3-4*orbit+drift*.48*sin(sec*.26));
    oy=crop+visible*(.587-.19*p+.14*dock+.15*flyover)+k*drift*.18*sin(sec*.33);
    scan=((sec*9+17)%144-72)*192;
    pixels.fill(lut[0],crop*w);
    paintRiver(sec);
    scatter(0,terrain,0,false);
    scatter(street,water,1,false);
    scatter(water,bridge,0,false);
    for(const b of buildings){
      b.order=b.x*sa+b.y*ca+b.base*.0001;
      if(b.base>0)continue;
      // Short, cool shadows attach each footprint to the ground.
      const u=ox+k*(b.x*ca-b.y*sa),v=oy+k*b.order*st;
      const span=min(5,b.top*.35)*k,half=b.w*k*.48;
      const reach=b.d*k*st*.6;
      if(u+half<0 || u-half-span>W || v+reach<clipY)continue;
      for(let i=max(clipY,floor(v-reach));i<min(H,v+reach);i++){
        const x=u+(i-v)*.65;
        pixels.fill(lut[20+floor(b.brightness*30)],i*W+max(0,min(W,floor(x-half-span))),i*W+max(0,min(W,floor(x+half))));
      }
    }
    buildings.sort((a,b)=>a.order-b.order);
    for(const b of buildings)drawBlock(b);
    scatter(antenna,street,1,false);
    // A sparse reflected skyline stays confined to the water.
    if(p<.65){
      for(let u=2;u<W-2;u+=2){
        let x=(u-ox)/k/ca;
        x+=bank(x)*sa/ca;
        const y=floor(oy+(x*sa+bank(x)*ca)*st*k);
        const amount=min(H-y-3,floor((.65-p)*k*17));
        for(let j=1;j<amount;j+=2){
          const phase=(u*11+j*71+floor(sec*6))&31;
          const sample=pixels[(y-j-3)*W+u+(phase%5)-2]&255;
          const ink=(dark?sample-16:253-sample)*(1-j/amount);
          if(ink>10 && phase<22)pixels[(y+j)*W+u]=lut[256+floor(45+ink*.38)];
        }
      }
    }
    scatter(bridge,used,1,false);
    ctx.putImageData(img,0,0,0,crop,w,visible);
    ctx.fillStyle=dark?"#ffe3aa":"#ed582c";
    for(let j=0;j<10;j++){
      const side=j%2?1:-1,t=.5+side*((sec*.065+j*.17)%1-.5);
      const x=ax+run*t-.55*side,y=ay+rise*t+.61*side;
      ctx.fillRect(ox+k*(x*ca-y*sa),oy+k*((x*sa+y*ca)*st-2.35*ct),ratio*1.8,ratio*1.1);
    }
  };
}
