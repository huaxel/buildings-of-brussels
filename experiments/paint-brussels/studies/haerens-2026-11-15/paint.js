// Structural articulation for the Haerens elevation.
// Kept separate from the massing and backdrop so proportions are built from the
// building's bay rhythm instead of hand-placed slabs.
function mix(a,c,t){
 t=Math.max(0,Math.min(1,t));var s='#';
 for(var k=0;k<3;k++)s+=Math.round(parseInt(a.slice(1+k*2,3+k*2),16)*(1-t)+parseInt(c.slice(1+k*2,3+k*2),16)*t).toString(16).padStart(2,'0');
 return s;
}
function lerpP(a,c,t){return [a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];}
// Uniform-width inset for a convex quad given clockwise on screen: [tl,tr,br,bl].
function insetPoly(p,d){
 var n=p.length,e=[];
 for(var i=0;i<n;i++){
  var a=p[i],c=p[(i+1)%n],dx=c[0]-a[0],dy=c[1]-a[1],L=Math.hypot(dx,dy)||1;
  e.push([a[0]-dy/L*d,a[1]+dx/L*d,dx/L,dy/L]);
 }
 var out=[];
 for(var i=0;i<n;i++){
  var b=e[(i+n-1)%n],c=e[i],den=b[2]*c[3]-b[3]*c[2];
  if(Math.abs(den)<1e-6){out.push([c[0],c[1]]);continue;}
  var t=((c[0]-b[0])*c[3]-(c[1]-b[1])*c[2])/den;
  out.push([b[0]+b[2]*t,b[1]+b[3]*t]);
 }
 return out;
}
function vBar(g,t,half,c,op){P(c,[lerpP(g[0],g[1],t-half),lerpP(g[0],g[1],t+half),
 lerpP(g[3],g[2],t+half),lerpP(g[3],g[2],t-half)],op);}
function hBar(g,s,half,c,op){P(c,[lerpP(g[0],g[3],s-half),lerpP(g[1],g[2],s-half),
 lerpP(g[1],g[2],s+half),lerpP(g[0],g[3],s+half)],op);}
function arcQuad(t0,t1,ytop,ybot,rx,ry){
 return [[505+rx*Math.cos(t0),ytop-ry*Math.sin(t0)],
         [505+rx*Math.cos(t1),ytop-ry*Math.sin(t1)],
         [505+rx*Math.cos(t1),ybot-ry*Math.sin(t1)],
         [505+rx*Math.cos(t0),ybot-ry*Math.sin(t0)]];
}
// A projecting curved moulding: the tonal turn is continuous, so it reads as a
// lit cylinder rather than a stack of ribbons.
function profBand(y0,y1,rx,ry,c0,c1,op){
 var n=44;
 for(var i=0;i<n;i++){
  var t0=Math.PI*(1-(i-.15)/n),t1=Math.PI*(1-(i+1.15)/n);
  var u=(1+Math.cos((t0+t1)/2))/2;
  P(mix(c0,c1,Math.pow(u,1.25)),arcQuad(t0,t1,y0,y1,rx,ry),op);
 }
}
// Window built from the outside in: reveal, slim frame, glass, glazing bars,
// head shadow. Frames stay narrow so the glazing keeps the wall's proportion.
function windowBay(p,cols,rows,o){
 o=o||{};
 var glass=o.glass||'#93a29c';
 P(o.reveal||'#45463b',p);
 var fr=insetPoly(p,2.2);
 P(o.frame||'#63443a',fr);
 var g=insetPoly(fr,o.frameW===undefined?5.2:o.frameW);
 P(glass,g);
 var wTop=Math.max(1,Math.hypot(g[1][0]-g[0][0],g[1][1]-g[0][1]));
 var hSide=Math.max(1,Math.hypot(g[3][0]-g[0][0],g[3][1]-g[0][1]));
 var bw=o.barW===undefined?1.6:o.barW;
 var bar=o.bar||'#c9cbbc';
 // Overcast sky sits in the upper glazing; the room behind stays dark.
 surface(o.lit||'#c3cbc0',[g[0],g[1],lerpP(g[1],g[2],.34),lerpP(g[0],g[3],.46)],o.litOp===undefined?78:o.litOp);
 surface(o.deep||'#4c5c55',[lerpP(g[0],g[3],.58),lerpP(g[1],g[2],.58),g[2],g[3]],o.deepOp===undefined?52:o.deepOp);
 if(o.streak!==false)surface('#d3d8cc',[lerpP(g[0],g[1],.12),lerpP(g[0],g[1],.22),
   lerpP(g[3],g[2],.26),lerpP(g[3],g[2],.14)],72);
 // The centre division of a sash is part of the joinery, so it stays maroon.
 for(var i=1;i<cols;i++){
  var isMullion=o.mullion===i;
  vBar(g,i/cols,isMullion?(o.mullionW===undefined?2.5:o.mullionW)/wTop:bw/wTop,
   isMullion?(o.frame||'#63443a'):bar,
   isMullion?250:(o.barOp===undefined?168:o.barOp));
 }
 for(var j=1;j<rows;j++)hBar(g,j/rows,bw/hSide,bar,o.barOp===undefined?168:o.barOp);
 // Soft head and jamb shadows cast by the reveal onto the glazing.
 surface('#26302a',[p[0],p[1],lerpP(p[1],p[2],.09),lerpP(p[0],p[3],.09)],o.headOp===undefined?60:o.headOp);
 surface('#2b352f',[p[0],lerpP(p[0],p[1],.10),lerpP(p[3],p[2],.14),p[3]],o.jambOp===undefined?46:o.jambOp);
 if(o.rail)balconyRail(p[0][0]+6,p[1][0]-6,(p[0][1]+p[2][1])/2+44,o.rail);
}
function sillLedge(p){
 var a=p[3],b=p[2];
 P('#e3d7c1',[[a[0]-3,a[1]],[b[0]+3,b[1]],[b[0]+3,b[1]+9],[a[0]-3,a[1]+9]],240);
 P('#8d9184',[[a[0]-3,a[1]+9],[b[0]+3,b[1]+9],[b[0]+3,b[1]+13],[a[0]-3,a[1]+13]],180);
}
function pilaster(x0,x1,yTop,yBot){
 P('#d3c8b2',[[x0,yTop],[x1,yTop],[x1,yBot],[x0,yBot]],240);
 // breaking the model with two soft returns rather than one hard edge
 surface('#a7ac9e',[[x1-4.5,yTop],[x1,yTop],[x1,yBot],[x1-4.5,yBot]],72);
 surface('#8f9488',[[x1-1.6,yTop],[x1,yTop],[x1,yBot],[x1-1.6,yBot]],58);
 // the pilaster throws a shallow shadow onto the wall beside it
 surface('#b0b4a3',[[x1+1,yTop],[x1+7,yTop],[x1+7,yBot],[x1+1,yBot]],56);
 P('#e2d6bf',[[x0-2,yTop-7],[x1+1,yTop-7],[x1+1,yTop],[x0-2,yTop]],240);
 P('#9a9d90',[[x0-2,yTop-7],[x1+1,yTop-7],[x1+1,yTop-5.5],[x0-2,yTop-5.5]],110);
}
function balconyRail(x0,x1,y){
 var drop=(x1-x0)*.06;
 P('#454e42',[[x0,y],[x1,y+drop],[x1,y+drop+2.2],[x0,y+2.2]],225);
 P('#454e42',[[x0,y+12],[x1,y+drop+12],[x1,y+drop+13.6],[x0,y+13.6]],215);
 for(var i=0;i<=8;i++){
  var t=i/8,x=x0+(x1-x0)*t,yy=y+drop*t;
  P('#4d564a',[[x,yy],[x+1.2,yy],[x+1.2,yy+12],[x,yy+12]],195);
 }
}
// A thin cable has to be a strip, not a brush stroke: the tip breaks up at
// hairline widths and reads as a dotted line.
function cable(p,w,c,op){
 var n=p.length,left=[],right=[];
 for(var i=0;i<n;i++){
  var a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)];
  var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1;
  var nx=-dy/L*w/2,ny=dx/L*w/2;
  left.push([p[i][0]+nx,p[i][1]+ny]);
  right.unshift([p[i][0]-nx,p[i][1]-ny]);
 }
 P(c,left.concat(right),op);
}
// A band whose top edge sags between two heights: used for the curved corner.
function arcBand(x0,x1,y0,y1,sag,thick,c0,c1,op){
 var n=22;
 for(var i=0;i<n;i++){
  var t0=i/n,t1=(i+1)/n;
  var xa=x0+(x1-x0)*t0,xb=x0+(x1-x0)*t1;
  var ya=y0+(y1-y0)*t0+sag*Math.sin(Math.PI*t0);
  var yb=y0+(y1-y0)*t1+sag*Math.sin(Math.PI*t1);
  P(mix(c0,c1,t0),[[xa,ya],[xb,yb],[xb,yb+thick],[xa,ya+thick]],op);
 }
}
function mainCornice(){
 // One moulding: pale fascia, dentils hung against a shallow recess, then a
 // soft cast shadow on the wall. No separate hard soffit band underneath.
 profBand(532,546,165,46,'#6a7468','#525c52',120);
 profBand(546,556,163,46,'#8d9486','#788371',48);
 for(var i=0;i<44;i++){
  var t0=Math.PI-(i+.16)*Math.PI/44,t1=Math.PI-(i+.84)*Math.PI/44;
  P(i%2?'#b9ae97':'#c3b7a0',arcQuad(t0,t1,520,532,170,47),238);
 }
 profBand(520,532,168,47,'#707262','#5d6051',205);
 profBand(506,520,171,47,'#d9cdb7','#b2ab96',244);
 profBand(500,506,172,48,'#e3d7c1','#cfc5af',236);
}
function paintLantern(){
 profBand(404,500,150,40,'#c6bca7','#8d948b',250);
 var dark=curve(505,410,119,28,Math.PI,0,28).concat(curve(505,479,119,28,0,Math.PI,28));
 P('#493f35',dark,250);
 var bays=4;
 for(var k=0;k<bays;k++){
  var ta=Math.PI-(k+.06)*Math.PI/bays,tb=Math.PI-(k+.94)*Math.PI/bays;
  var q=arcQuad(ta,tb,412,478,119,28);
  windowBay(q,2,2,{glass:k===1?'#8b968f':'#7d8a84',frameW:4.2,barW:1.1,barOp:150,mullion:1,litOp:66,headOp:44});
 }
 // Stone pilasters between the lantern bays, standing proud of the glazing.
 for(var k=0;k<=bays;k++){
  var t=Math.PI-k*Math.PI/bays,dt=.040;
  P('#d6cbb5',arcQuad(t+dt,t-dt,404,486,123,28),245);
  surface('#959a8e',arcQuad(t+dt,t-dt*.1,404,486,123,28),70);
  P('#e5d9c2',arcQuad(t+dt,t-dt,400,410,124,28),240);
 }
 profBand(490,500,151,38,'#d9cdb7','#8f948b',248);
 profBand(500,507,150,38,'#6a6d5e','#53574b',220);
}
function paintDome(){
 // The parapet's near rim is the highest opaque edge, so size the lead to the
 // height that actually clears it rather than to its hidden springing.
 var cx=507,rx=118,base=358,ry=108,n=48;
 var domeY=function(x){
  var u=(x-(cx-rx))/(2*rx);
  return base-ry*Math.pow(Math.sin(Math.PI*u),.55);
 };
 // One smooth silhouette first: individually topped slices leave a stair edge.
 var outline=[];
 for(var i=0;i<=n;i++){var x=cx-rx+2*rx*(i/n);outline.push([x,domeY(x)]);}
 outline.push([cx+rx,base+2],[cx-rx,base+2]);
 P('#7f8d8e',outline,250);
 for(var i=0;i<n;i++){
  var x0=cx-rx+2*rx*(i/n),x1=cx-rx+2*rx*((i+1)/n);
  var u=((x0+x1)/2-(cx-rx))/(2*rx);
  // keep the lead darker than the sky so the silhouette stays legible
  var c=u<.40?mix('#78868a','#98a3a2',Math.sin(Math.PI*u/.80)):
   mix('#98a3a2','#3c5157',Math.pow(Math.max(0,(u-.40)/.60),.86));
  surface(c,[[x0,domeY(x0)+1.1],[x1,domeY(x1)+1.1],[x1,base+2],[x0,base+2]]);
 }
 for(var k=1;k<9;k++){
  var u=k/9,x=cx-rx+2*rx*u,y=domeY(x);
  var x2=cx-rx+2*rx*(u+.005),y2=domeY(x2);
  surface('#55686b',[[x,y],[x2,y2],[cx+(x2-cx)*.5,base+2],[cx+(x-cx)*.5,base+2]],58);
 }
 surface('#b3bab5',[[cx-rx+24,base-10],[cx-rx+50,base-34],[cx-16,base-48],[cx-4,base-34]],40);
 surface('#43565a',curve(cx,base,rx,ry*.05,Math.PI,Math.PI*2,28),150);
}
function paintPeristyle(){
 // A solid ornamented parapet drum with recessed panels and slim ribs, so the
 // ring reads as carved stone rather than a crenellated crown.
 profBand(348,398,151,40,'#cec3ad','#989e90',250);
 for(var i=0;i<10;i++){
  var t0=Math.PI-(i+.11)*Math.PI/10,t1=Math.PI-(i+.89)*Math.PI/10;
  P('#b3ab96',arcQuad(t0,t1,362,390,152,40),240);
  P('#7d8474',arcQuad(t0,t1,362,369,152,40),145);
  P('#c6bca6',arcQuad(t0,t1,374,384,153,40),232);
 }
 for(var k=0;k<=10;k++){
  var t=Math.PI-k*Math.PI/10,dt=.016;
  P('#d8cdb7',arcQuad(t+dt,t-dt,356,396,154,41),246);
  surface('#8e9488',arcQuad(t+dt*.2,t-dt,356,396,154,41),105);
 }
 profBand(342,354,155,41,'#e0d4bd','#abafa1',244);
 profBand(354,360,153,41,'#7f8577','#6b7368',88);
 profBand(396,410,157,41,'#d9cdb7','#8b9187',248);
 profBand(410,420,153,40,'#5a6154','#474f45',90);
}
// Coursed stone: thin joints that follow the surface, kept soft so the wall
// reads as ashlar rather than ruled graph paper.
// A joint needs a tighter edge than a wash: at large sizes a feathered wash
// reads as a smudge rather than a cut in the stone.
function stoneJoint(c,p,op){surface(c,p,op);}
function ashlarRun(x0,x1,yTop,yBot,step,dy,c,op){
 var steps=[step,step-4,step+3,step-2,step+1,step-5,step+2];
 for(var i=0,y=yTop;y<yBot;i++,y+=steps[i%steps.length]){
  var ya=y,yb=y+(x1-x0)*dy,o=op-((i%3)*4);
  stoneJoint(c,[[x0,ya],[x1,yb],[x1,yb+1.8],[x0,ya+1.8]],o+30);
  // the course below catches light along its top edge
  stoneJoint('#ece1cb',[[x0,ya+1.8],[x1,yb+1.8],[x1,yb+2.9],[x0,ya+2.9]],Math.round(o*.65));
  // staggered perpends so the course reads as blocks, not banding
  var h=steps[i%steps.length];
  for(var j=0;j<5;j++){
   if((i+j)%3===0)continue;
   var t=((j*.23+i*.17)%1);
   var xv=x0+(x1-x0)*t,yv=ya+(xv-x0)*dy;
   stoneJoint(c,[[xv,yv+2],[xv+1.5,yv+2],[xv+1.5,yv+h-2],[xv,yv+h-2]],Math.round(o*.85));
  }
 }
}
function ashlarArc(yTop,yBot,step,rx,ry,c,op){
 var steps=[step,step-4,step+3,step-2,step+1,step-5,step+2];
 for(var i=0,y=yTop;y<yBot;i++,y+=steps[i%steps.length]){
  var o=op-((i%3)*4);
  stoneJoint(c,curve(505,y,rx,ry,Math.PI,0,26).concat(curve(505,y+1.8,rx,ry,0,Math.PI,26)),o+30);
  stoneJoint('#ece1cb',curve(505,y+1.8,rx,ry,Math.PI,0,26).concat(curve(505,y+2.9,rx,ry,0,Math.PI,26)),
   Math.round(o*.65));
 }
}
// A tapered strip along a polyline: branches and ironwork both need to lose
// width, which a brush stroke of fixed weight cannot do.
// Catmull-Rom resampling: offsetting a coarse polyline folds its own outline.
function smoothPath(p,seg){
 if(p.length<3)return p;
 var out=[],n=p.length;
 for(var i=0;i<n-1;i++){
  var p0=p[Math.max(0,i-1)],p1=p[i],p2=p[i+1],p3=p[Math.min(n-1,i+2)];
  for(var j=0;j<seg;j++){
   var u=j/seg,u2=u*u,u3=u2*u;
   out.push([
    .5*(2*p1[0]+(-p0[0]+p2[0])*u+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*u2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*u3),
    .5*(2*p1[1]+(-p0[1]+p2[1])*u+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*u2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*u3)]);
  }
 }
 out.push(p[n-1]);
 return out;
}
function taperStrip(pts,w0,w1,c,op){
 pts=smoothPath(pts,pts.length>4?6:3);
 var n=pts.length;
 // Fine twigs are drawn as one continuous outline: segment quads leave the
 // wash feathered at every join, which reads as beads along a hairline.
 if(Math.max(w0,w1)<2.9){
  var lf=[],rt=[];
  for(var i=0;i<n;i++){
   var a0=pts[Math.max(0,i-1)],b0=pts[Math.min(n-1,i+1)];
   var dx0=b0[0]-a0[0],dy0=b0[1]-a0[1],L0=Math.hypot(dx0,dy0)||1;
   var nx0=-dy0/L0,ny0=dx0/L0,w0h=Math.max(1.0,w0+(w1-w0)*(i/(n-1)))/2;
   lf.push([pts[i][0]+nx0*w0h,pts[i][1]+ny0*w0h]);
   rt.unshift([pts[i][0]-nx0*w0h,pts[i][1]-ny0*w0h]);
  }
  P(c,lf.concat(rt),op);
  return;
 }
 // one quad per segment: a single offset outline self-intersects at a bend
 for(var i=0;i<n-1;i++){
  var a=pts[i],b=pts[i+1];
  var dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,ux=dx/L,uy=dy/L;
  var nx=-uy,ny=ux;
  var wa=Math.max(1.35,w0+(w1-w0)*(i/(n-1)))/2,wb=Math.max(1.35,w0+(w1-w0)*((i+1)/(n-1)))/2;
  // overlap along the tangent so consecutive quads fuse instead of seaming
  var oa=wa*1.35,ob=wb*1.35;
  var ax=a[0]-ux*oa,ay=a[1]-uy*oa,bx=b[0]+ux*ob,by=b[1]+uy*ob;
  var quad=[[ax+nx*wa,ay+ny*wa],[bx+nx*wb,by+ny*wb],
            [bx-nx*wb,by-ny*wb],[ax-nx*wa,ay-ny*wa]];
  P(c,quad,op);
 }
}
function paintTree(){
 var s=20261115;
 var rnd=function(){s=(s+0x6D2B79F5)>>>0;var v=Math.imul(s^(s>>>15),1|s);
  v=(v+Math.imul(v^(v>>>7),61|v))^v;return ((v^(v>>>14))>>>0)/4294967296;};
 var tones=['#33332c','#3b3a31','#454339'];
 // recursive twig: shorter and thinner each generation, always forking
 var grow=function(x,y,ang,len,w,depth){
  var bend=(rnd()-.5)*.95,n=Math.max(3,Math.round(len/12)),pts=[];
  var ex=x+Math.cos(ang+bend*.5)*len,ey=y+Math.sin(ang+bend*.5)*len;
  var cx=(x+ex)/2-Math.sin(ang)*len*bend*.3,cy=(y+ey)/2+Math.cos(ang)*len*bend*.3;
  for(var i=0;i<=n;i++){var u=i/n,m=1-u;
   pts.push([m*m*x+2*m*u*cx+u*u*ex,m*m*y+2*m*u*cy+u*u*ey]);}
  taperStrip(pts,w,Math.max(1.0,w*.5),depth>1?tones[1]:tones[2],214);
  if(depth>0){
   // no fixed spread: each fork opens differently, and the two starts are
   // offset sideways so children never radiate from one point
   for(var k=0;k<2;k++){
    if(k===1&&rnd()<.16)continue;
    var spread=.22+rnd()*.82;
    var na=ang+bend*.5+(k?1:-1)*spread+(rnd()-.5)*.2;
    var ox=ex+Math.cos(ang+Math.PI/2)*(rnd()-.5)*w*.9;
    var oy=ey+Math.sin(ang+Math.PI/2)*(rnd()-.5)*w*.9;
    grow(ox,oy,na,len*(.56+rnd()*.30),w*(.52+rnd()*.22),depth-1);
   }
   if(rnd()<.28)grow(ex,ey,ang+(rnd()-.5)*.7,len*(.38+rnd()*.22),w*.46,depth-1);
  }
 };
 var limbs=[
  [[838,1005],[831,865],[826,756],[807,647],[788,527],[778,410],[770,281]],
  [[829,812],[856,725],[891,646],[912,545],[932,443]],
  [[818,705],[779,629],[748,579],[710,550],[670,548]],
  [[795,560],[816,499],[851,441],[866,367],[861,290]],
  [[782,481],[743,421],[718,379],[688,343]],
  [[775,407],[806,356],[817,302],[810,251]],
  [[893,645],[936,600],[972,542],[994,493]]
 ];
 var widths=[[12,4.5],[8,3],[7,2.4],[5,2],[5,2],[4,1.6],[4,1.6]];
 for(var L=0;L<limbs.length;L++){
  var p=limbs[L];
  taperStrip(p,widths[L][0],widths[L][1],L?tones[1]:tones[0],246);
  // twigs spring from points spread along the limb, not from each vertex
  var spawns=L<3?7:6;
  for(var k2=0;k2<spawns;k2++){
   var tt=.22+.72*((k2+rnd())/spawns);
   var seg=Math.min(p.length-2,Math.floor(tt*(p.length-1))),f=tt*(p.length-1)-seg;
   var jx=p[seg][0]+(p[seg+1][0]-p[seg][0])*f+(rnd()-.5)*3;
   var jy=p[seg][1]+(p[seg+1][1]-p[seg][1])*f+(rnd()-.5)*3;
   var a=Math.atan2(p[seg+1][1]-p[seg][1],p[seg+1][0]-p[seg][0]);
   var na=a+(rnd()>.5?1:-1)*(.30+rnd()*.95);
   // weak upward bias keeps the crown lifting without flattening the variation
   var vx=Math.cos(na)*.8,vy=Math.sin(na)*.8-.2;
   na=Math.atan2(vy,vx);
   grow(jx,jy,na,30+rnd()*26,1.75+rnd()*.5,2);
   if(rnd()>.45)grow(jx,jy,na+(rnd()-.5)*1.1,18+rnd()*18,1.5,1);
  }
  var tip=p[p.length-1],prev=p[p.length-2];
  grow(tip[0],tip[1],Math.atan2(tip[1]-prev[1],tip[0]-prev[0]),30,2.2,2);
 }
}
function paintLamp(){
 var cx=519;
 // flared plinth
 P('#20301f',[[cx-12,1000],[cx-8,966],[cx-6,950],[cx+6,950],[cx+8,966],[cx+12,1000]],252);
 P('#46604c',[[cx-9,996],[cx-6.6,968],[cx-5,954],[cx-2,954],[cx-3.6,970],[cx-6,996]],118);
 // turning shaft: lit on the left, dark on the right
 P('#2a3f31',[[cx-4.4,950],[cx-3.2,466],[cx+3.2,466],[cx+4.4,950]],252);
 P('#5f7a63',[[cx-4.2,948],[cx-3.0,470],[cx-1.1,470],[cx-2.4,948]],140);
 P('#18251c',[[cx+2.2,948],[cx+2.2,470],[cx+3.2,470],[cx+4.0,948]],150);
 // collar
 P('#39503f',[[cx-6.2,470],[cx-4.6,452],[cx+4.6,452],[cx+6.2,470]],250);
 P('#54705c',[[cx-6.0,468],[cx-4.8,454],[cx-4.0,454],[cx-5.0,468]],130);
 // sign plate
 P('#3d4c66',[[cx-7,704],[cx+7,704],[cx+7,742],[cx-7,742]],238);
 P('#93a4bc',[[cx-5,708],[cx+5,708],[cx+5,714],[cx-5,714]],145);
 // scroll bracket, drawn as tapering iron
 taperStrip([[520,452],[519,420],[514,392],[505,368],[492,351],[479,343],[468,344],[460,353],[459,366],[466,375],[477,376],[483,369],[481,360],[474,356]],3.4,1.1,'#2a3f31',246);
 taperStrip([[516,392],[506,362],[492,342],[476,333]],2.2,.9,'#2a3f31',225);
 // lantern
 P('#2a3f31',[[450,391],[482,387],[479,402],[452,406]],252);
 P('#405644',[[450,391],[466,382],[482,387],[482,392],[450,396]],246);
 P('#6d7b6f',[[454,404],[478,401],[474,428],[459,436]],242);
 P('#b3c0b4',[[456,406],[473,404],[470,423],[461,429]],205);
 P('#22301f',[[461,404],[463.4,404],[463.4,431],[461,431]],248);
 P('#22301f',[[454,417],[476,414],[476,417.8],[454,420.8]],248);
 P('#2a3f31',[[458,436],[474,432],[476,438],[460,442]],246);
 P('#2a3f31',[[464,386],[468,386],[468,392],[464,392]],246);
}
function paintLeftWing(){
 var top=function(x){return 570-.092*x;};
 var ptop=function(x){return 550-.092*x;},pbot=function(x){return 590-.092*x;};
 // the wing's openings barely step; heights are read off the photograph
 var bayWin=function(x0,x1,head,sill,cols,rows,o){
  var p=[[x0,head-.129*(x0-170)],[x1,head-.129*(x1-170)],
         [x1,sill-.129*(x1-170)],[x0,sill-.129*(x0-170)]];
  sillLedge(p);windowBay(p,cols,rows,o);
 };
 ashlarRun(0,343,604,938,26,-0.092,'#8a8069',88);
 // curved corner: the wall turns away at the left edge
 for(var i=0;i<64;i++){
  var x0=i*2.02,x1=x0+2.1,u=(x0+x1)/2/130;
  var c=u<.42?mix('#565f56','#d8cdb7',Math.pow(Math.sin(Math.PI*u/1.05),.55)):
   mix('#d8cdb7','#a9a695',Math.pow(Math.max(0,(u-.42)/.58),.85));
  surface(c,[[x0+2,top(x0)+8],[x1+2,top(x1)+8],[x1+2,802],[x0+2,802]],245);
 }
 surface('#4b544c',[[0,top(0)+4],[13,top(13)+4],[13,806],[0,806]],135);
 // corner parapet: same dentilled frieze as the wing, carried round
 for(var i=0;i<20;i++){
  var x0=i*6.6;
  P('#8f8a75',[[x0,ptop(x0)+13],[x0+1.7,ptop(x0)+13],[x0+1.7,pbot(x0)-15],[x0,pbot(x0)-15]],175);
  P('#e6dbc5',[[x0+2.4,ptop(x0)+13],[x0+3.5,ptop(x0)+13],[x0+3.5,pbot(x0)-15],[x0+2.4,pbot(x0)-15]],150);
 }
 P('#ded3bd',[[0,pbot(0)-14],[130,pbot(130)-14],[130,pbot(130)+2],[0,pbot(0)+2]],244);
 P('#8f9589',[[0,pbot(0)+2],[130,pbot(130)+2],[130,pbot(130)+8],[0,pbot(0)+8]],150);
 // corner windows with an engaged column between
 bayWin(24,72,618,712,2,3,{glass:'#38453f',frameW:3.1,litOp:30,deepOp:44,bar:'#b9bdaa',barOp:130,mullion:1,streak:false});
 bayWin(94,126,614,708,2,3,{glass:'#42504a',frameW:3.1,litOp:36,deepOp:44,bar:'#b9bdaa',barOp:130,mullion:1,streak:false});
 P('#d8cdb7',[[74,606],[92,606],[92,714],[74,714]],244);
 surface('#8f9589',[[87,606],[92,606],[92,714],[87,714]],130);
 P('#e2d6c0',[[70,598],[96,598],[96,610],[70,610]],242);
 // curved balcony cornice, bowing up at the centre as the corner turns
 arcBand(0,130,722,708,-9,15,'#dbd0ba','#c6bba5',246);
 arcBand(0,130,737,723,-9,7,'#8b9184','#7d8478',170);
 // entrance loggia in the curve
 P('#d3c8b2',[[10,792],[136,774],[136,788],[10,806]],244);
 P('#9aa090',[[10,806],[136,788],[136,796],[10,814]],165);
 P('#232c26',[[16,812],[132,794],[132,932],[16,950]],252);
 surface('#4a5348',[[16,812],[132,794],[132,856],[16,872]],80);
 surface('#0c120e',[[16,878],[132,860],[132,932],[16,950]],120);
 P('#c9bea9',[[88,826],[104,822],[105,928],[89,932]],246);
 surface('#7e8477',[[98,824],[104,822],[105,928],[99,930]],140);
 P('#ded3bd',[[84,816],[108,811],[108,826],[84,831]],240);
 P('#59634f',[[12,930],[136,912],[136,924],[12,942]],200);
 P('#a9a48f',[[12,930],[136,912],[136,914.4],[12,932.4]],180);
 P('#474f40',[[12,942],[136,924],[136,936],[12,954]],200);
 P('#384033',[[12,954],[136,936],[136,948],[12,966]],200);
 // straight wing: dentilled frieze, cornice, three bays, string course, ground floor
 for(var i=0;i<33;i++){
  var xa=130+i*6.5;
  P('#8f8a75',[[xa,ptop(xa)+13],[xa+1.7,ptop(xa)+13],[xa+1.7,pbot(xa)-15],[xa,pbot(xa)-15]],175);
  P('#e6dbc5',[[xa+2.4,ptop(xa)+13],[xa+3.5,ptop(xa)+13],[xa+3.5,pbot(xa)-15],[xa+2.4,pbot(xa)-15]],150);
 }
 P('#ded3bd',[[130,pbot(130)-14],[343,pbot(343)-14],[343,pbot(343)+2],[130,pbot(130)+2]],244);
 P('#eee0c8',[[130,pbot(130)-16],[343,pbot(343)-16],[343,pbot(343)-12],[130,pbot(130)-12]],190);
 P('#8f9589',[[130,pbot(130)+2],[343,pbot(343)+2],[343,pbot(343)+8],[130,pbot(130)+8]],150);
 var tall=[[176,216],[232,272],[288,328]];
 for(var v of tall)bayWin(v[0],v[1],610,735,2,3,{glass:'#37443e',frameW:3.0,litOp:30,deepOp:46,bar:'#b9bdaa',barOp:135,mullion:1,streak:false});
 for(var v of [[224,696],[280,694],[334,692]])
  P('#c2b7a1',[[v[0]-8,v[1]],[v[0]+8,v[1]-2],[v[0]+8,v[1]+10],[v[0]-8,v[1]+12]],205);
 P('#d5c9b3',[[150,739],[343,717],[343,731],[150,753]],242);
 P('#8f9589',[[150,753],[343,731],[343,737],[150,759]],160);
 var low=[[170,222],[236,288],[302,334]];
 for(var v of low)bayWin(v[0],v[1],800,900,2,2,{glass:'#333f39',frameW:3.0,litOp:26,deepOp:40,bar:'#a3aa99',barOp:112,mullion:1,streak:false});
 // plinth, clear of the entrance steps
 P('#7c8274',[[150,930],[343,908],[343,930],[150,952]],170);
 P('#5e665a',[[150,952],[343,930],[343,940],[150,962]],155);
}
function paintRightWing(){
 ashlarRun(700,995,600,975,26,0.10,'#8f8674',82);
 // corner pier separating the bay from the receding wing
 P('#d0c5af',[[669,548],[700,563],[700,956],[669,950]],242);
 surface('#8f9488',[[694,561],[700,563],[700,956],[694,954]],112);
 surface('#a8ad9d',[[700,565],[712,569],[712,950],[700,946]],62);
 surface('#e2d6c0',[[672,552],[680,555],[680,950],[672,948]],80);
 // deep loggia: lit ceiling over shadow, one column, dark rail
 // recessed balcony: lit room behind, dark rail in front, one column
 var lg=[[712,602],[800,638],[800,726],[712,690]];
 P('#3a4034',lg,250);
 P('#ab9c7f',[[722,617],[790,647],[790,712],[722,682]],225);
 surface('#3a3a2a',[[722,617],[790,647],[790,660],[722,630]],130);
 surface('#4a4a3a',[[722,617],[730,621],[730,682],[722,678]],80);
 P('#cfc4ae',[[716,603.6],[796,636.4],[796,648.4],[716,615.6]],238);
 P('#8b9184',[[716,615.6],[796,648.4],[796,653.4],[716,620.6]],140);
 P('#c9bea9',[[780,640],[792,645],[792,712],[780,707]],244);
 surface('#7e8477',[[787,643],[792,645],[792,712],[787,709]],140);
 P('#ded3bd',[[777,632],[796,639],[796,649],[777,642]],238);
 P('#39412f',[[716,668],[796,701],[796,705],[716,672]],235);
 for(var i=0;i<8;i++){var t2=i/7,x2=718+(794-718)*t2,y2=668+(x2-716)*.41;
  P('#39412f',[[x2,y2],[x2+1.8,y2],[x2+1.8,y2+14],[x2,y2+14]],225);}
 // projecting bay under the loggia, framed by stone jambs
 P('#d3c8b2',[[706,764],[806,796],[806,807],[706,775]],242);
 P('#9aa090',[[706,775],[806,807],[806,812],[706,780]],150);
 P('#d8ccb6',[[704,770],[714,774],[714,946],[704,942]],242);
 P('#d8ccb6',[[798,797],[808,801],[808,980],[798,976]],242);
 P('#9aa090',[[711,773],[714,774],[714,946],[711,945]],110);
 P('#9aa090',[[805,800],[808,801],[808,980],[805,979]],110);
 surface('#a8ad9d',[[808,801],[818,805],[818,984],[808,980]],58);
 for(var v of [[718,800,44,58],[772,822,26,56]]){
  var p=[[v[0],v[1]],[v[0]+v[2],v[1]+v[2]*.4],[v[0]+v[2],v[1]+v[2]*.4+v[3]],[v[0],v[1]+v[3]]];
  sillLedge(p);windowBay(p,2,2,{glass:'#3a4740',frameW:4.2,barW:1.15,barOp:120,litOp:34,deepOp:38,mullion:1});
 }
 P('#c8bda7',[[706,944],[806,976],[806,986],[706,954]],238);
 // right-hand windows in the same bay rhythm
 for(var v of [[836,684,26,94],[886,708,22,84],[934,744,18,72]]){
  var p=[[v[0],v[1]],[v[0]+v[2],v[1]+v[2]*.4],[v[0]+v[2],v[1]+v[2]*.4+v[3]],[v[0],v[1]+v[3]]];
  sillLedge(p);windowBay(p,2,2,{glass:'#6c7a72',frameW:3.6,barW:1.1,barOp:130,litOp:50,mullion:1});
 }
 // plinth only on the open part of the wing, clear of the projecting bay
 P('#6a7164',[[812,970],[1000,992],[1000,1000],[812,1000]],175);
}

function stoneEdge(a){
 var path=[];
 for(var i=0;i<a.length;i++){
  var p=a[i],q=a[(i+1)%a.length],dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy);
  var steps=Math.max(1,Math.ceil(length/28));
  for(var j=0;j<steps;j++){
   var t=j/steps,x=p[0]+dx*t,y=p[1]+dy*t;
   var d=3*b.noise(x*.017+3,y*.017+7)*Math.sin(Math.PI*t);
   path.push([x-dy/length*d,y+dx/length*d]);
  }
 }
 return path;
}
function stonePigment(c,a,o){
 surface(c,a,Math.round(o*.45));
 b.noStroke();b.noWash();b.fill(c,Math.round(o*.50));
 b.fillBleed(.04,'out');b.fillTexture(.10,0,false,0);
 b.beginShape(0);for(var pt of a)b.vertex(pt[0],pt[1]);b.endShape(true);
 b.noFill();b.fillBleed(.025,'out');b.fillTexture(.16,.08,false);
}
function wingPigment(){
 stonePigment('#ded3bd',[[17,591],[109,570],[167,582],[153,687],[181,776],[154,874],[189,957],[49,976],[36,839],[8,760]],105);
 stonePigment('#b0ac99',[[209,559],[315,539],[328,644],[302,744],[322,817],[293,939],[245,956],[251,818],[231,727]],95);
 stonePigment('#9b9d90',[[815,606],[894,641],[919,738],[898,852],[933,973],[848,972],[843,805]],80);
}
function towerPigment(){
 stonePigment('#93998b',[[345,550],[368,540],[400,560],[390,661],[402,756],[387,843],[402,937],[352,950],[361,819],[350,692]],122);
 stonePigment('#e7dac2',[[407,533],[454,522],[510,529],[542,549],[525,629],[548,723],[526,781],[543,859],[519,942],[458,943],[427,900],[436,815],[414,748],[431,662]],133);
 stonePigment('#a3a796',[[580,541],[619,548],[653,569],[651,682],[631,770],[650,869],[638,948],[601,941],[611,850],[590,754],[607,670]],116);
}

// p5.brush 3.0.0. Reusable paint handling from F, without its building geometry.
b.add('opaque-flat', {
 type:'custom',weight:1,scatter:.12,opacity:205,spacing:2.5,
 rotate:'natural',markerTip:false,noise:.12,
 pressure:{curve:[.15,.20],min_max:[.82,1.12]},
 tip:function(g) {
  var outline=[[-44,-25],[-32,-30],[-8,-28],[18,-30],[40,-24],
               [45,-10],[42,10],[36,26],[8,29],[-19,26],[-41,29],[-46,8]];
  g.noStroke();
  for(var layer of [[1.18,'#d0d0d0'],[1.13,'#a0a0a0'],[1.07,'#606060'],[1,'#000000']]) {
   g.fill(layer[1]);g.beginShape();
   for(var pt of outline)g.vertex(pt[0]*layer[0],pt[1]*layer[0]);
   g.endShape(true);
  }
  g.fill('#909090');
  for(var i=0;i<42;i++) {
   var x=b.random(-43,43),y=b.random(-27,27);
   g.rect(x,y,b.random(.25,1.1),b.random(1.2,3.2));
  }
 }
});
b.noHatch();b.noWash();b.noMass();b.fillBleed(.025,'out');b.fillTexture(.16,.08,false);
function stroke(c,w,x,y,X,Y) {
 b.noFill();b.set('opaque-flat',c,w);b.line(x,y,X,Y);
}
function surface(c,points,opacity) {
 b.noStroke();b.noFill();b.wash(c,opacity===undefined?255:opacity);
 b.beginShape(0);for(var pt of points)b.vertex(pt[0],pt[1]);b.endShape(true);b.noWash();
}
function glaze(c,points,opacity) {
 b.noStroke();b.fill(c,opacity===undefined?65:opacity);
 b.fillBleed(.08,'out');b.fillTexture(.18,0,false);
 b.beginShape(0);for(var pt of points)b.vertex(pt[0],pt[1]);b.endShape(true);
 b.fillBleed(.025,'out');b.fillTexture(.16,.08,false);
}
function brick(c,w,x,y,X,Y) {
 var length=Math.hypot(X-x,Y-y),nx=-(Y-y)/length,ny=(X-x)/length;
 // The caller chooses the subject's colour; do not impose F's orange palette.
 b.noStroke();b.noFill();
 for(var layer of [[.48,70],[.34,195]]) {
  var d=w*layer[0];b.wash(c,layer[1]);b.beginShape(0);
  for(var pt of [[x+nx*d,y+ny*d],[X+nx*d,Y+ny*d],
                [X-nx*d*.93,Y-ny*d*.93],[x-nx*d*.88,y-ny*d*.88]])b.vertex(pt[0],pt[1]);
  b.endShape(true);b.noWash();
 }
}

function P(c,a,o){var area=0;for(var i=0;i<a.length;i++)area+=a[i][0]*a[(i+1)%a.length][1]-a[(i+1)%a.length][0]*a[i][1];area=Math.abs(area)/2;surface(c,area>1800&&area<500000&&a.length<=12?stoneEdge(a):a,o);}
function R(c,x,y,w,h,a){P(c,[[x,y],[x+w,y],[x+w,y+h],[x,y+h]],a);}
function curve(x,y,rx,ry,a,z,n){var q=[];for(var i=0;i<=n;i++){var t=a+(z-a)*i/n;q.push([x+rx*Math.cos(t),y+(z>Math.PI?1:-1)*ry*Math.sin(t)]);}return q;}
function band(c,y,depth,rx,ry,a){var q=curve(505,y,rx,ry,Math.PI,0,32);var r=curve(505,y+depth,rx,ry,0,Math.PI,32);P(c,q.concat(r),a);}
function line(c,w,p){b.noFill();b.set('opaque-flat',c,w);b.spline(p.map(function(v){return [v[0],v[1],1];}),.5);}
P('#cbd0d2',[[0,0],[1000,0],[1000,1000],[0,1000]]);
glaze('#b7c1c4',[[0,357],[169,323],[376,349],[617,329],[1000,413],[1000,620],[0,540]],23);
glaze('#e0dedd',[[0,31],[347,12],[705,65],[1000,38],[1000,218],[636,191],[228,239],[0,197]],28);
P('#aaa496',[[0,559],[347,520],[641,488],[966,650],[983,994],[0,994]]);
P('#c7bead',[[0,570],[347,528],[359,969],[0,983]]);
P('#afa99b',[[655,509],[815,585],[827,989],[661,976]]);
P('#bdb4a3',[[808,581],[969,653],[982,991],[826,987]]);
glaze('#7f8986',[[694,549],[735,575],[751,970],[697,974]],38);
P('#d0c7b5',[[686,542],[711,553],[727,974],[692,975]]);
P('#cfc4b0',[[914,642],[933,651],[951,984],[930,983]]);
wingPigment();
P('#887e6c',[[0,592],[348,551],[351,565],[0,611]]);
P('#d2c8b5',[[0,550],[348,518],[348,556],[0,590]]);
for(var i=0;i<11;i++){var x=15+i*30,y=557-x*.092;brick(i%3===0?'#a89e89':'#b6aa94',3,x,y,x+1,y+25);if(i%2===0)brick('#e0d5c0',3,x+5,y-2,x+5,y+22);}
line('#ddd1ba',2,[[0,587],[113,570],[236,553],[343,536]]);

paintLeftWing();
paintRightWing();
P('#bcb19b',curve(505,550,164,46,Math.PI,0,32).concat([[669,960],[343,956]]));
surface('#858f89',[[343,550],[359,539],[374,552],[380,678],[372,810],[380,949],[344,956]],91);
surface('#ddd2bd',[[376,550],[422,523],[486,519],[523,531],[517,689],[532,782],[526,943],[443,944],[390,950],[394,789],[385,678]],145);
surface('#d3c6af',[[493,522],[555,523],[588,539],[596,672],[583,786],[602,948],[520,946],[526,783],[512,674]],91);
surface('#8d9389',[[614,545],[644,555],[668,571],[669,958],[638,951],[630,831],[636,702]],110);
surface('#b3aa96',[[585,535],[617,547],[630,664],[622,788],[638,951],[598,948],[590,779],[598,659]],89);
towerPigment();

ashlarArc(572.4,940,26,162,46,'#8f8570',82);
profBand(733,748,134,25,'#d5c9b3','#a9a390',242);
profBand(912,931,143,23,'#cbbfa8','#9da091',240);
P('#2c3530',[[393,948],[455,939],[456,998],[393,998]]);P('#b4b8ab',[[578,951],[637,960],[640,995],[579,995]]);
for(var i=0;i<5;i++){var y=600+i*61;brick('#9c927f',3,652,y,674,y+8);brick('#cdc2ac',3,654,y+5,673,y+12);}
sillLedge([[385,563],[456,547],[456,712],[385,730]]);
sillLedge([[475,548],[572,551],[573,716],[475,712]]);
sillLedge([[589,557],[636,574],[641,735],[589,717]]);
sillLedge([[385,791],[456,774],[456,892],[386,904]]);
sillLedge([[475,770],[572,774],[574,899],[475,894]]);
sillLedge([[589,781],[638,798],[641,910],[590,898]]);
windowBay([[385,563],[456,547],[456,712],[385,730]],4,3,{glass:'#7f8d87',litOp:80,barW:1.15,barOp:158,mullion:2,rail:true});
windowBay([[475,548],[572,551],[573,716],[475,712]],4,3,{glass:'#93a09a',litOp:96,barW:1.15,barOp:158,mullion:2,rail:true});
windowBay([[589,557],[636,574],[641,735],[589,717]],4,3,{glass:'#78867f',litOp:66,barW:1.15,barOp:150,mullion:2});
windowBay([[385,791],[456,774],[456,892],[386,904]],4,2,{glass:'#33413a',litOp:34,deepOp:36,barW:1.15,barOp:118,mullion:2});
windowBay([[475,770],[572,774],[574,899],[475,894]],4,2,{glass:'#37453e',litOp:40,deepOp:36,barW:1.15,barOp:122,mullion:2});
windowBay([[589,781],[638,798],[641,910],[590,898]],4,2,{glass:'#323d35',litOp:30,deepOp:36,barW:1.15,barOp:112,mullion:2});
pilaster(458,473,548,716);
pilaster(575,587,552,718);
paintLantern();
mainCornice();
paintDome();
paintPeristyle();
P('#454e42',[[0,981],[107,963],[194,974],[298,963],[429,986],[561,978],[699,983],[817,973],[1000,992],[1000,1000],[0,1000]]);
for(var v of [[226,992,233,928],[244,987,262,941],[595,999,591,939],[602,986,621,947],[635,998,653,956]])brick('#53594a',2,v[0],v[1],v[2],v[3]);
paintLamp();
paintTree();
cable([[0,419],[256,351],[511,279],[751,208],[1000,137]],1.3,'#5d675f',178);
cable([[0,552],[271,499],[552,454],[789,411],[1000,369]],1.2,'#66705f',160);
P('#aeb7b3',[[883,996],[918,972],[972,971],[1000,984],[1000,1000]]);P('#52635f',[[924,978],[970,978],[987,991],[907,991]]);
