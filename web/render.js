// Düşey eksen Y. Ortografik izdüşüm. GPU bulunmadığında aynı 3B yüzleri Canvas ile sırala.
function createStage(canvas,back) {
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true});
 const bg=back.getContext('2d'),ctx=gl?null:canvas.getContext('2d');
 let W,H,dpr,K,side,up,eye,center,aBuffer,program,data=new Float32Array(9*3*18000),cursor=0;
 const X=[1,0,0],Y=[0,1,0];
 let worldX=0,grade=0;
 // Modelde x gövdeye göre, y ise dünya yüksekliği. Zemini ikisiyle de eşleştir.
 const ground=(x,z)=>[x,(worldX+x)*grade,z];
 const tiltedUp=angle=>[-Math.sin(angle),Math.cos(angle),0];
 const plus=(a,b,t=1)=>[a[0]+b[0]*t,a[1]+b[1]*t,a[2]+b[2]*t];
 const minus=(a,b)=>plus(a,b,-1);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const unit=a=>{let k=Math.hypot(...a)||1;return a.map(x=>x/k)};
 const colors={};
 function rgb(s){if(!colors[s])colors[s]=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);return colors[s]}
 if(gl){
  function shader(type,source){let q=gl.createShader(type);gl.shaderSource(q,source);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(q));return q}
  program=gl.createProgram();
  gl.attachShader(program,shader(gl.VERTEX_SHADER,`attribute vec3 pos,nor,col;
    uniform vec3 rightAxis,upAxis,eye,origin;uniform vec2 ratio;varying vec3 lit;
    void main(){vec3 p=pos-origin;
     gl_Position=vec4(vec2(dot(p,rightAxis),dot(p,upAxis))*ratio,-dot(p,eye)/1600.0,1.);
     vec3 light=normalize(vec3(0.4,1.,.42));vec3 n=nor*sign(dot(nor,eye)+0.000001);
     float d=max(dot(n,light),0.0);
     float rim=pow(1.-abs(dot(n,eye)),2.);
     float shine=pow(max(dot(n,normalize(light+eye)),0.0),24.);
     lit=col*(.61+.44*d)+vec3(.052,.095,.107)*rim+vec3(.23)*shine;
    }`));
  gl.attachShader(program,shader(gl.FRAGMENT_SHADER,'precision mediump float; varying vec3 lit;void main(){gl_FragColor=vec4(lit,1.);}'));
  gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('3B programı bağlanamadı.');
  gl.useProgram(program);aBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,aBuffer);
  ['pos','nor','col'].forEach((name,i)=>{let a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,3,gl.FLOAT,false,36,i*12)});
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
 }
 function point(v,n,c){data.set(v,cursor);data.set(n,cursor+3);data.set(c,cursor+6);cursor+=9}
 // Gövde ve taban geometrisini aydınlatma normalleriyle birlikte Z çevresinde döndür.
 function tiltMesh(start,[x,y],axis){
  const c=axis[1],s=-axis[0];
  if(!s&&c===1)return;
  for(let i=start;i<cursor;i+=9){
   const dx=data[i]-x,dy=data[i+1]-y,nx=data[i+3],ny=data[i+4];
   data[i]=x+c*dx-s*dy;data[i+1]=y+s*dx+c*dy;
   data[i+3]=c*nx-s*ny;data[i+4]=s*nx+c*ny;
  }
 }
 function tri(a,b,c,s){
  const n=unit(cross(minus(b,a),minus(c,a))),col=rgb(s);
  point(a,n,col);point(b,n,col);point(c,n,col)
 }
 function quad(a,b,c,d,s){tri(a,b,c,s);tri(a,c,d,s)}
 function tube(a,b,r1,r2,c,N=10,rot=0){
  const normal=unit(minus(b,a)),v=unit(cross(normal,Math.abs(normal[1])<.95?Y:X)),w=cross(normal,v);
  let A=plus(a,v,r1*Math.cos(rot)),B=plus(b,v,r2*Math.cos(rot));
  A=plus(A,w,r1*Math.sin(rot));B=plus(B,w,r2*Math.sin(rot));
  for(let i=1;i<=N;i++){
   const phi=2*Math.PI*i/N+rot,vec=plus(v.map(j=>j*Math.cos(phi)),w,Math.sin(phi));
   const C=plus(a,vec,r1),D=plus(b,vec,r2);
   quad(A,B,D,C,c);tri(a,A,C,c);tri(b,B,D,c);A=C;B=D;
  }
 }
 function slab(p,l,h,w,bevel,col,topScale=1){
  const x=l/2,z=w/2,r=bevel;
  const corners=[[x-r,z],[x,z-r],[x,-z+r],[x-r,-z],[-x+r,-z],[-x,-z+r],[-x,z-r],[-x+r,z]];
  let low=corners.map(([dx,dz])=>[p[0]+dx,p[1]-h/2,p[2]+dz]),high=corners.map(([dx,dz])=>[p[0]+dx*topScale,p[1]+h/2,p[2]+dz*topScale]);
  for(let i=0;i<8;i++){
   let j=(i+1)%8;
   quad(low[i],low[j],high[j],high[i],col);
   tri(plus(p,Y,h/2),high[i],high[j],col);tri(plus(p,Y,-h/2),low[i],low[j],col)
  }
 }
 const metal='#557585',armor='#d7e6e9',rubber='#213948',teal='#37d4c3',gold='#ffab42',dark='#132939';
 function joint(a,v,r,col){
   tube(plus(a,v,-r*.87),plus(a,v,r*.87),r,r,metal,12);
   for(let k of [-1,1]){
     tube(plus(a,v,k*r*.89),plus(a,v,k*r),.78*r,.70*r,dark,12);
     tube(plus(a,v,k*r),plus(a,v,k*r*1.07),.55*r,.53*r,col,10);
     tube(plus(a,v,k*r*1.07),plus(a,v,k*r*1.13),.26*r,.26*r,armor,6);
   }
 }
 function beam(a,b,r,col,tip){
  const d=minus(b,a),pt=t=>plus(a,d,t);
  tube(a,b,r*.69,r*.52,rubber,8);
  tube(pt(.11),pt(.32),r,r*1.09,col,8,.393);
  tube(pt(.32),pt(.71),r*1.09,r*.66,col,8,.393);
  tube(pt(.72),pt(.78),r*.72,r*.69,tip,8,.393);
  tube(pt(.79),pt(.90),r*.69,r*.6,metal,8,.393);
 }
 function body(n,h,stand){
  const size=n===8?184:n===4?124:n===2?66:50,wide=n>=4?78:n===2?67:22;
  slab([0,h,0],size,26,wide,11,rubber);
  slab([0,h+11,0],size*.96,5,wide*.97,9,teal);
  slab([0,h+18,0],size*.99,12,wide,10,armor,.86);
  slab([0,h+25,0],size*.64,4,wide*.54,6,metal,.9);
  for(let j=0;j<5;j++)slab([(j-2)*size*.084,h+27,0],size*.042,2,wide*.32,1,dark);
  slab([size*.491,h+1,0],9,17,wide*.62,3,dark);
  for(let s of [-1,1])tube([size*.50,h+2,wide*.16*s],[size*.5+6,h+2,wide*.16*s],4.7,4.25,teal,12);
  if(n===1&&stand){
   slab([-59,8,-34],32,16,52,3,metal);
   slab([-59,h*.5,-34],12,h,14,2,metal);slab([-31,h,-34],73,13,14,2,metal);slab([0,h,-26],18,13,22,2,metal)
  }
 }
 function proj(p){let d=minus(p,center);return [W/2+K*dot(side,d),H/2-K*dot(up,d),dot(eye,d)]}
 function line(points,col,w,dash=[]){
  bg.strokeStyle=col;bg.lineWidth=w;bg.setLineDash(dash);bg.beginPath();points.forEach((p,i)=>{let [x,y]=proj(p);if(i===0)bg.moveTo(x,y);else bg.lineTo(x,y)});bg.stroke();bg.setLineDash([])
 }
 function shadow(p,sx,sz,col){
  bg.beginPath();for(let i=0;i<=28;i++){let t=i*Math.PI/14;let [x,y]=proj(ground(p[0]+sx*Math.cos(t),p[2]+sz*Math.sin(t)));if(i)bg.lineTo(x,y);else bg.moveTo(x,y)}bg.closePath();bg.fillStyle=col;bg.fill()
 }
 function setup(state){
   const {n,C,yaw,elev,zoom}=state;
   W=canvas.clientWidth;H=canvas.clientHeight;if(W<1||H<1)return false;
   dpr=Math.min(devicePixelRatio||1,2);
   if(canvas.width!==Math.round(W*dpr)||canvas.height!==Math.round(H*dpr)){
    for(let cv of [canvas,back]){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
   }
   bg.setTransform(dpr,0,0,dpr,0,0);bg.clearRect(0,0,W,H);
   const a=yaw*Math.PI/180,b=elev*Math.PI/180;
   side=[Math.cos(a),0,-Math.sin(a)];eye=[Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)];up=cross(eye,side);
   const flight=state.dynamic;
   // Fizik kipinde gövdeyi yerel merkezde tutup dünya ızgarasını kaydır.
   const x=flight?.x??0;
   worldX=x;
   grade=Math.tan(flight?.slope??0);
   const visibleY=flight?.ceiling??C.height;
   const focusX=flight?flight.focusX-x:(n===1?-20:0);
   center=[focusX,ground(focusX,0)[1]+visibleY*.5+13+(flight?.rise??0),0];
   let radius=[0,94,111,0,194,0,0,0,232][n];
   if(flight?.maxPitch>0){
     // Devrilme anında öne açılan ayak da sığsın. Tüm deneyde aynı ölçeği koru.
     const [reach,,z]=TAmodel.leg(n,0,0,{...C,height:visibleY}).foot;
     const a=Math.min(flight.maxPitch,Math.atan2(visibleY,reach));
     const forward=reach*Math.cos(a)+visibleY*Math.sin(a);
     radius=Math.max(radius,Math.hypot(forward,z)+(n===2?21:4));
     if(n<4)radius=Math.max(radius,Math.hypot(C.upper,z));
   }
   const r=radius+(flight?.span??0)*.5;
   K=zoom*Math.min(W/(2*r+30),(H-58)/((visibleY+60+2*r*Math.abs(grade))*Math.cos(b)+2*r*Math.sin(b)+12));
   cursor=0;
   const extent=flight?Math.max(640,Math.ceil(0.7*W/K/40)*40+400):640;
   // Yan görünümde ızgara tek çizgiye düşer. 40 mm aralıkları ve başlangıcı koru.
   const edgeOn=grade!==0&&Math.abs(eye[2])>1-1e-6;
   for(let i=-extent/40;i<=extent/40;i++){
     const k=i*40,gx=k-x%40;
     if(edgeOn){
       const p=ground(gx,0);
       line([p,plus(p,Y,-5/K)],'#69b5bd',1);
       continue;
     }
     line([ground(gx,-extent),ground(gx,extent)],Math.abs(gx+x)<1e-5?'#66899a':'#213b50',.85);
     line([ground(-extent,k),ground(extent,k)],i===0?'#365369':'#213b50',.85);
   }
   if(grade!==0){
     line([ground(-extent,0),ground(extent,0)],'#69b5bd',1.4);
   }
   if(flight){
     const path=flight.trace.map(([px,py])=>[px-x,py,0]);
     line(path,'#ffd597bd',1.65,[4,5]);
     for(const mark of flight.marks){
       const q=mark-x;
       if(edgeOn)line([ground(q,0),plus(ground(q,0),Y,-11/K)],'#d7e6e9',2);
       else line([ground(q,-180),ground(q,180)],'#96c5d3aa',1.6,[5,6]);
     }
   }
   for(let i=4;i>=0;i--)shadow([0,0,0],(n>2?116:61)+i*9,(n>2?78:47)+i*6,'rgba(0,7,16,.11)');
   return true;
 }
 // İzdüşüm, 3B modelin kullandığı kamera ve milimetre ölçeğini paylaşır.
 function footprint({boundary,inside},[cx,cz]){
   const loop=boundary.map(([x,z])=>ground(x,z));
   const ink=inside?'#70e9cb':'#ffc06b';
   if(loop.length>=3){
     bg.beginPath();
     loop.forEach((p,i)=>{
       const [x,y]=proj(p);
       if(i===0)bg.moveTo(x,y);else bg.lineTo(x,y);
     });
     bg.closePath();
     bg.fillStyle=inside?'#28c8b625':'#ffad4626';
     bg.fill();bg.lineWidth=1.6;bg.strokeStyle=ink;bg.stroke();
   }else if(loop.length===2)line(loop,ink,1.6,[5,5]);
   const [x,y]=proj(ground(cx,cz));
   bg.beginPath();bg.arc(x,y,8,0,2*Math.PI);
   bg.fillStyle='#102839';bg.fill();bg.strokeStyle=ink;bg.lineWidth=1.4;bg.stroke();
   bg.beginPath();bg.moveTo(x-4,y);bg.lineTo(x+4,y);
   bg.moveTo(x,y-4);bg.lineTo(x,y+4);bg.strokeStyle='white';bg.stroke();
 }
 function draw(state,pose,support,com){
  if(!setup(state))return;
  const {n,C,selected,tracks}=state;
  if(support)footprint(support,com);
  const bodyUp=tiltedUp(state.dynamic?.pitch??0),groundUp=tiltedUp(state.dynamic?.slope??0);
  body(n,C.height,!state.dynamic);
  tiltMesh(0,[0,C.height],bodyUp);
  for(let s of pose){
   const v=[-s.az*bodyUp[1],s.az*bodyUp[0],s.ax],ac=s.i===selected?gold:teal;
   const color=s.valid&&!s.load?.limited?s.down?teal:gold:'#ff605d';
   shadow(s.foot,14,14,s.down?'#051623c4':'#0716236b');
   if(!state.dynamic&&(tracks||s.i===selected)){
    const curve=TAmodel.footPath(n,s.i,C);
    line(curve,s.i===selected?'#ffbf68':'#69b5bd85',s.i===selected?2:1.1);
   }
   if(n>=4){tube(s.mount,s.hip,9,7,metal,8);joint(s.mount,bodyUp,10,ac)}
   joint(s.hip,v,11.2,s.valid?ac:'#ff605d');
   if(s.valid){
    beam(s.hip,s.knee,9,s.i===selected?'#fbb667':armor,ac);
    joint(s.knee,v,9.3,ac);
    beam(s.knee,s.foot,7.8,s.i===selected?'#e59747':'#87b5bf',ac);
   }else line([s.hip,s.foot],'#ff7363',2,[4,4]);
   const p=s.foot;
   if(s.load?.fy>0){
     const factor=state.dynamic.forceScale;
     const origin=plus(p,groundUp,4);
     const end=plus(origin,[s.load.fx,s.load.fy,0],factor);
     const axis=unit(minus(end,origin)),len=Math.hypot(s.load.fx,s.load.fy)*factor;
     const tip=plus(end,axis,-Math.min(len*.45,11));
     const tint=s.load.limited?'#ff7257':'#46ffe0';
     tube(origin,tip,1.55,1.55,tint,6);
     tube(tip,end,Math.min(4.6,len*.18),.01,tint,8);
   }
   if(n===2){
     const start=cursor;
     slab(plus(p,Y,4),46,8,24,4,metal);slab(plus(p,Y,2),47,4,25,5,color);
     tiltMesh(start,p,groundUp);
   }else{
     const sole=plus(p,groundUp,6);
     tube(p,sole,9,8,color,12);tube(sole,plus(p,groundUp,13),8,5,rubber,10)
   }
  }
  if(gl){
    gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform2f(gl.getUniformLocation(program,'ratio'),2*K/W,2*K/H);
    for(let [k,v] of [['origin',center],['rightAxis',side],['upAxis',up],['eye',eye]])gl.uniform3fv(gl.getUniformLocation(program,k),v);
    gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,cursor),gl.DYNAMIC_DRAW);gl.drawArrays(gl.TRIANGLES,0,cursor/9);
  }else{
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);let faces=[];
    for(let i=0;i<cursor;i+=27){
      let A=proj(data.subarray(i,i+3)),B=proj(data.subarray(i+9,i+12)),C=proj(data.subarray(i+18,i+21));
      let n=data.subarray(i+3,i+6),s=.67+.38*Math.abs(dot(n,[.4,.8,.35]));
      const css='rgb('+[6,7,8].map(j=>Math.round(255*s*data[i+j])).join(',')+')';
      faces.push({A,B,C,z:A[2]+B[2]+C[2],css});
    }
    faces.sort((a,b)=>a.z-b.z);ctx.lineWidth=.55;
    for(let f of faces){ctx.beginPath();ctx.moveTo(f.A[0],f.A[1]);ctx.lineTo(f.B[0],f.B[1]);ctx.lineTo(f.C[0],f.C[1]);ctx.closePath();ctx.fillStyle=ctx.strokeStyle=f.css;ctx.fill();ctx.stroke()}
  }
 }
 return {draw,proj,gpu:!!gl};
}
