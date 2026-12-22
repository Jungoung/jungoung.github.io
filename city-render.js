// A seeded city drawn as a survey point cloud. All distances are in
// imaginary world units. This is a cover illustration, not research data.
function cityRenderer(canvas){
  const ctx=canvas.getContext("2d",{alpha:false});
  const tau = 2*Math.PI;
  const {sin,cos,exp,abs,max,min,floor} = Math;
  const clamp=x=>min(1,max(0,x));
  const river=x=>23+6*sin(x*.069+.45)+1.5*cos(.16*x);
  const crossings=[-56,-28,5,33,61];
  // Linear interpolation avoids per-frame trigonometry for every river sample.
  const riverY=Float32Array.from({length:1538},(_,i)=>river(i/8-100));
  const chunk=128*4;
  function buildCloud(sparse){
    let seed=83;
    const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
    // Consume the same random sequence in both modes so the skyline is identical.
    // On small screens only store the samples the renderer will actually use.
    let storage=new Float32Array((sparse?410000:820000)*4), used=0, index=0;
    function point(x,y,z,material,shade) {
      const tone=clamp(shade+random()*.26-.13);
      if(sparse && (index++ & 1))return;
      const fade=clamp((69-y)/29)*(material===5?1:clamp((y+57)/24))*clamp((88-abs(x))/22);
      if(used===storage.length){
        const larger=new Float32Array(used*2);
        larger.set(storage);storage=larger;
      }
      storage[used++]=x;
      storage[used++]=material===2?y-river(x):y;
      storage[used++]=z;
      // Pack the palette index and a fractional scan displacement in one float.
      storage[used++]=material*1024+floor(tone*63)*16+Math.round(fade*15)+tone*tone*.5;
    }
    function tree(x,y,scale=1) {
      const r=scale*(.35+random()*.65);
      for(let k=0;k<30;k++) {
        const a=random()*tau, h=random()*2-1, b=r*Math.sqrt(1-h*h)*Math.sqrt(random());
        point(x+cos(a)*b,y+sin(a)*b,r*(1.38+h*1.23),3,.54+.25*h);
      }
    }
    function block(x,y,w,d,h,type,base=0) {
      // Sample facades by floor and column. Adjacent structures have
      // different floor heights and window spacing.
      const spacing=.32+random()*.16;
      const rows=Math.ceil(h/spacing);
      const shade=.35+random()*.35;
      for(let side=0;side<4;side++){
        const sign=side<2?1:-1, across=side%2===0;
        const count=Math.ceil((across?w:d)*3.9);
        for(let i=0;i<count;i++) {
          const u=i/count-.5;
          const sx=across?x+w*u:x+w*.5*sign;
          const sy=across?y+d*.5*sign:y+d*u;
          for(let j=0;j<rows;j++) {
            if(random()<.07) continue;
            const z=h*j/rows;
            point(sx+random()*.07,sy+random()*.07,base+z,type,
              shade+(across?.1:-.17)+.07*z/h-(i%4===0?.22:0)+(j%3===1?.13:0));
          }
        }
      }
      for(let i=0;i<w*d*17;i++){
        point(x+(random()-.5)*w,y+(random()-.5)*d,base+h,type,.9);
      }
    }

    // Distant ridgeline, with finer ridges running down to the city edge.
    for(let i=0;i<59000;i++){
      const x=random()*216-120,y=-90+random()*59;
      const z=(.5+.5*cos((y+76)*.106))*(11+5*cos(x*.094+y*.06)+2.6*sin(y*.17-x*.24)+1.25*sin(.41*x+.28*y)+random());
      point(x,y,z*clamp((-y-31)/19),5,.62+.15*sin(x*.24-y*.17));
    }
    for(let i=0;i<105000;i++){
      const x=random()*180-96, y=random()*125-55, e=abs(y-river(x));
      if(e<7.4) point(x,y,-.6+random()*.13,2,.54+sin(x*2+y*4)*.13);
      else if(e<8.1) point(x,y,0,0,.32);
      else if(e<10.5 && random()<.08) tree(x,y);
      else point(x,y,0,0,.72);
    }
    // Districts, parks, setbacks and rooftop structures.
    for(let a=-12;a<=10;a++) for(let b=-7;b<=8;b++){
      const x=8*a,y=8*b;
      if(abs(y-river(x))<12)continue;
      if(random()<.1 && abs(a)+abs(b)>2) {
        for(let k=0;k<45;k++)tree(x+random()*7-3.5,y+random()*7-3.5);
        continue;
      }
      const central=exp(-((x-2)**2/430+(y+4)**2/270))+.62*exp(-((x+33)**2/180+(y-2)**2/320));
      const tower=central>.25 && random()<.63;
      const cols=tower?1:2;
      for(let i=0;i<cols;i++)for(let j=0;j<cols;j++){
        const px=x+(i-(cols-1)*.5)*3.45,py=y+(j-(cols-1)*.5)*3.5;
        const width=(4+random()*2.3)/cols,depth=(4+random()*2.3)/cols;
        let h=.9+random()**2*5.9+central*(tower?15+random()*16:random()*13);
        if(a===0 && b===0 && tower)h=34;
        const type=random()<.135?4:random()<.27?6:1;
        block(px,py,width,depth,h,type);
        if(h>7)block(px,py,width*.57,depth*.59,h*.1,type,h);
        if(h>19)for(let k=0;k<28;k++)point(px,py,h*1.1+k*.096,1,.21);
      }
      for(let k=0;k<4;k++)tree(x-3.5,y-3+k*2,.62);
    }

    // Bridges with suspended decks, towers, cables and moving traffic.
    for(let i=0;i<41000;i++){
      const x=random()*180-96, t=random()*14.7-7.35;
      point(x,river(x)+t,-.6+random()*.07,2,.71+.17*cos(t*3));
    }
    for(const x of crossings){
      const y=river(x);
      for(let k=0;k<1650;k++)point(x+random()*2.6-1.3,y+random()*23-11.5,1,1,random()*.5+.32);
      if(x!==5){
        for(let j=-9;j<=9;j+=3)block(x,y+j,1.6,.3,1,1);
        continue;
      }
      for(const side of [-1,1]){
        for(const end of [-1,1]){
          block(x+side*1.14,y+end*5.7,.35,.46,5.8,1);
        }
        for(let j=-110;j<=110;j++){
          const t=j*.1, h=abs(t)<5.7?1.6+.122*t*t:5.6-(abs(t)-5.7)*.82;
          point(x+side*1.14,y+t,h,1,.15);
          if(j%12===0)for(let k=1;k<h;k+=.24)point(x+side*1.14,y+t,k,1,.4);
        }
      }
    }
    const points=storage.subarray(0,used);
    // Conservative bounds for groups of samples on the same building.
    const boxes=new Float32Array(Math.ceil(used/chunk)*6);
    for(let i=0,b=0;i<used;i+=chunk,b+=6){
      let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity,z0=Infinity,z1=-Infinity;
      for(let j=i;j<min(used,i+chunk);j+=4){
        const x=points[j],y=points[j+1],z=points[j+2];
        if((points[j+3]>>10)===2){x0=-97;x1=85;y0=0;y1=45;}
        x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);z0=min(z0,z);z1=max(z1,z);
      }
      boxes[b]=(x0+x1)/2;boxes[b+1]=(y0+y1)/2;boxes[b+2]=(z0+z1)/2;
      boxes[b+3]=(x1-x0)/2;boxes[b+4]=(y1-y0)/2;boxes[b+5]=(z1-z0)/2+1.5;
    }
    return {points,boxes};
  }
  let cloud,boxes,sparse;
  // Each material has day and night ink colors. Blend to a second,
  // false-color view as the visitor moves down to the publication list.
  const palettes=[
    ['909fa6','173b59','318fa7','246d60','d96031','7a9ba9','366984'],
    ['bcb0ae','6a465e','123e5b','da5535','eb944d','9893b3','4b849d'],
    ['829aae','81c7ec','2ebed6','57be95','ff8951','567c98','5d9ddb'],
    ['92a5c2','b78deb','5599d0','f45954','ffb668','8374ac','9abdeb']
  ].map(colors=>colors.map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16))));
  let width,height,frame,depth,screen,scale,compact,night,lastTint=-1;
  function resize(w,h,small){
    if(width===w && height===h && compact===small)return;
    compact=small;
    width=canvas.width=w;
    height=canvas.height=h;
    if(sparse!==(compact && width<850)){
      sparse=compact && width<850;
      ({points:cloud,boxes}=buildCloud(sparse));
    }
    scale=min(width/(compact?79:131),height/(compact?75:94));
    frame=ctx.createImageData(width,height);
    screen=new Uint32Array(frame.data.buffer);
    depth=new Float32Array(width*height);
  }
  const ramp=new Uint32Array(7*64*16);
  return function render({w,h,small,ratio,sec,progress,mx,my,dark}){
    resize(w,h,small);
    const newTheme=night!==dark;
    night=dark;
    const bg=night?[16,26,35]:[253,252,249];
    const rgb=(r,g,b)=>255<<24|b<<16|g<<8|r;
    const wash=rgb(...bg);
    screen.fill(wash);
    depth.fill(-1000);
    const p=progress*progress*(3-2*progress);
    const view=.32+sin(sec*.17)*.14+mx*.13+p*.79;
    const tilt=.405+.032*sin(sec*.29)+my*.045+p*.86;
    const ca=cos(view),sa=sin(view),ct=cos(tilt),st=sin(tilt);
    const s=scale*(1.02+.06*sin(sec*.24)+.14*p);
    const ox=width*(compact?.51:.752)+s*2.5*sin(sec*.27);
    const oy=height*(.56-.065*p)+s*1.9*sin(sec*.25);
    const scan=(sec*15+35)%165-85;
    const highlight=night?0xff77beff:0xff315bfc;
    const tintStep=Math.round(p*255);
    if(newTheme || tintStep!==lastTint)for(let k=0;k<7;k++){
      const mix=night?2:0, tint=palettes[mix][k].map((v,i)=>v*(1-p)+p*palettes[mix+1][k][i]);
      for(let j=0;j<64;j++)for(let f=0;f<16;f++){
        const strength=(night?.32+j*.011:1.21-j*.0135)*(k===5?.63:1)*f/15;
        const tone=i=>min(255,max(0,bg[i]+(tint[i]-bg[i])*strength));
        ramp[k*1024+j*16+f]=rgb(tone(0),tone(1),tone(2));
      }
    }
    const bulk=width>850;
    const drift=sec*1.25%180;
    lastTint=tintStep;
    const clip=compact?0:floor(width*.21)-2;
    for(let start=0,b=0;start<cloud.length;start+=chunk,b+=6){
      const x0=boxes[b],y0=boxes[b+1],z0=boxes[b+2];
      const dx=boxes[b+3],dy=boxes[b+4],dz=boxes[b+5];
      const sx=ox+(x0*ca-y0*sa)*s,rx=(dx*abs(ca)+dy*abs(sa))*s;
      if(sx+rx<clip || sx-rx>=width)continue;
      const sy=oy+((y0*ca+x0*sa)*st-z0*ct)*s;
      const ry=((dy*abs(ca)+dx*abs(sa))*abs(st)+dz*abs(ct))*s;
      if(sy+ry<0 || sy-ry>=height)continue;
      const end=min(start+chunk,cloud.length);
      for(let i=start;i<end;i+=4){
        let x=cloud[i],y=cloud[i+1],z=cloud[i+2];
        const packed=cloud[i+3],ink=packed|0,kind=ink>>10;
        if(kind===2){
          x+=drift;if(x>84)x-=180;
          const q=(x+100)*8,j=q|0;
          y+=riverY[j]+(q-j)*(riverY[j+1]-riverY[j]);
        }
        const diff=x+.23*y-scan;
        if(diff>0 && diff<9 && kind!==5)z+=sin(diff*.35)*(packed-ink)*2.8;
        const along=y*ca+x*sa;
        const u=floor(ox+(x*ca-y*sa)*s), v=floor(oy+(along*st-z*ct)*s);
        if(u<clip || u>=width-2 || v<0 || v>=height-2)continue;
        const at=v*width+u, distance=along*ct+z*st;
        if(depth[at]>distance)continue;
        const color=abs(diff)<.48&&kind!==5&&(ink&15)>8?highlight:ramp[ink];
        screen[at]=color;depth[at]=distance;
        if(bulk && kind!==5) {
          screen[at+1]=color;screen[at+width]=color;
          if(kind!==0 && kind!==2)screen[at+width+1]=color;
        }
      }
    }
    ctx.putImageData(frame,0,0);
    ctx.fillStyle=night?"#fff5cd":"#e5572e";
    for(const x of crossings)for(let j=0;j<6;j++){
      const side=j%2?1:-1,y=river(x)+side*((j*8.7+sec*4)%22-11),lane=x+.57*side;
      ctx.fillRect(ox+(lane*ca-y*sa)*s,oy+((y*ca+lane*sa)*st-ct*1.2)*s,2*ratio,2*ratio);
    }
  };
}

// Only one frame is in flight at a time. No stale frames pile up while scrolling.
if(typeof document==="undefined"){
  let surface,render,mobile;
  self.onmessage=({data})=>{
    if(data.canvas)surface=data.canvas;
    else{
      // Load only on narrow screens. Release the old point buffer on rotation.
      if(mobile!==data.small){
        mobile=data.small;
        if(mobile && typeof mobileRenderer==="undefined")importScripts("mobile-city.js?v=skyline7");
        render=mobile?mobileRenderer(surface):cityRenderer(surface);
      }
      render(data);
      self.postMessage(data.small?data.crop/data.ratio:null);
    }
  };
}
