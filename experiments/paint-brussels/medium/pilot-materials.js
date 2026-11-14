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
