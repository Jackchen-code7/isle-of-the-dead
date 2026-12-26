import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { random, tint, batch, cragGroup, masonMaterial, noise } from './geometry';
import { woodland } from './grove';

export function buildIsland(scene,images){
  const island=new T.Group();scene.add(island);
  const r=random(4494), {stone,finish}=cragGroup(island,images);
  // Left headland, high shelf, then the steep buttresses on the seaward side.
  [
    [-9.4,-3.5,11.6,4.1,4.1],[-7.5,-2.1,11.7,2.4,2.7],[-10.7,-1.4,11.25,2.75,3],
    [-12.25,.55,9.72,2.35,2.9],[-11.4,2.65,8.65,2.02,2.08],[-12.6,4.3,6.19,1.19,2.01],
    [-11.7,5.45,5.04,1.54,2.26],[-10,6.6,5.2,1.68,1.76],[-9.42,6.4,4.9,1.19,1.19],
    [-8.5,6.2,3.72,.92,1.32],[-8.1,5.3,2.88,1.75,1.57],[-6.76,4.0,1.95,1.3,1.66],
    [-5.48,3.1,2.12,1.66,1.48],[-3.56,2.05,1.83,1.82,1.36],
    // Eastern cliffs and the passage to the lower crypt.
    [9,-3.8,8.36,4.42,4.04],[11.66,-.55,8.94,3.03,3.79],[12.32,2.85,7.68,2.1,2.8],
    [13.74,.36,6.5,1.63,3.19],[14.4,-1.7,4.8,1.67,2.5],[10.92,2.42,9.1,1.77,2.6],
    [10.28,4.54,7.42,1.25,1.92],[11.63,5.36,6.84,1.55,1.63],
    [9.55,5.65,5.36,1.61,1.47],[7.88,5.25,4.31,1.95,1.4],[6.33,4.8,3.6,1.32,1.8],
    [6.28,6.2,2.66,1.69,1.36],[4.7,5.4,2.51,1.56,1.62],[3.95,3.9,1.82,1.72,1.1],
    [3.72,2.48,2.03,2.15,1.58],[5.6,1.1,3.58,2.09,2.53],[8.7,2.8,4.63,2.35,3.36],
    // Foundation underneath the cemetery, including the unseen north shore.
    [-1.64,-4.5,1.68,8,7.65],[3,-5.5,1.8,6.15,7.7]
  ].forEach(s=>stone(...s,-1.25,r(-.19,.19)));
  for(let i=0;i<16;i++){
    const a=(i+.4)*Math.PI/16;
    stone(11.9*Math.cos(a),-3.4-7.9*Math.sin(a),r(4.7,8.4),r(1.7,3.1),r(2,3.1),-1,a);
  }
  // Long narrow splits in the exposed rock.
  for(const [x,z,h] of [[-13,3.5,5.3],[-11.8,6,5.2],[-10.6,7,4.5],[-8.92,7,3.4],[11.9,6,5.7],[9.65,6.2,4.2],[13.45,3.1,5.95],[7.6,6.13,3.47]]){
    for(let j=-1;j<=1;j++) stone(x+j*.48,z+r(-.12,.12),h*r(.68,1.04),r(.24,.68),r(.37,.95),-.67,r(-.1,.3));
  }
  const rubble=(cx,cz,dx,dz,n,size)=>{
    for(let i=0;i<n;i++){
      const x=r(-1,1),z=r(-1,1),rad=size*(.045+.99*r()**3)*(1-.42*Math.abs(x*z));
      stone(cx+dx*x,cz+dz*z,r(.36,1.03)*rad,rad*1.23,rad*.84,-rad*.63,r(-1,1),r()<.57?0x75533b:0x94653b,.64);
    }
  }
  rubble(-9.25,8.12,3.85,1.44,91,1.39);
  rubble(-6.93,9.46,3.37,.65,41,.45);
  rubble(8.64,7.26,4.3,1.4,79,1.29);
  rubble(3.64,5.49,1.76,1.14,29,.74);
  rubble(-4.7,4.04,2.14,1.19,29,.64);
  rubble(-14.08,1.48,1.24,5.92,47,.84);
  rubble(14.55,.26,1.38,5.24,63,1.12);
  rubble(1.25,-12.8,8.42,2.3,75,1.03);
  stone(-11.14,3.72,7.54,1.15,1.67,-.65,.35,0x94613f);
  stone(-10.77,4.7,6.55,.7,.73,-.65,.35,0x795e3f);
  stone(-7.94,6.71,3.73,.8,.68,-.65,.17,0x9d7147);
  for(let n=0;n<55;n++){
    const a=r(-.16,3.29),s=r(.35,1.58);
    stone((13.46+r(.2,1.67))*Math.cos(a),-3.45-10.03*Math.sin(a),s*r(.65,2.19),s,s*r(.54,1.07),-.77,a,0x714e35,.62);
  }
  finish();

  const walls=[];
  const ink=0x141517,cream=0xffdfa4,pale=0xe4b980,buff=0xb1865c,sand=0x886143;
  let basis=new T.Matrix4();
  function place(x,y,z,rot=0){
    basis.makeRotationY(rot).setPosition(x,y,z);
  }
  function block(x,y,z,w,h,d,hex,edge=.022){
    const g=edge?new RoundedBoxGeometry(w,h,d,1,Math.min(edge,h*.18,w*.18,d*.18)):new T.BoxGeometry(w,h,d).toNonIndexed();
    g.deleteAttribute('uv');
    tint(g,new T.Color(hex).multiplyScalar(r(.87,1.04)),(u,v,t)=>.74+.26*Math.min(1,Math.max(0,(v/h+.5)*4)));
    g.translate(x,y,z).applyMatrix4(basis);
    walls.push(g);
  }
  // Individual wall sections leave a deep, real recess for every doorway.
  function tomb(width,height,depth,count,entryH,entryW,col,trim){
    const bay=width/count, side=(bay-entryW)/2;
    block(0,entryH/2,-depth*.5-.52,width-.07,entryH,depth-.04,ink,0);
    block(0,(entryH+height)/2,-depth*.5,width,height-entryH,depth,col);
    for(let i=0;i<count;i++){
      const x=bay*(i-(count-1)*.5);
      block(x,entryH/2,-.75,entryW,entryH,.12,0x090908,0);
      for(const j of [-1,1]){
        block(x+j*(entryW+side)/2,entryH/2,-depth*.5,side-.002,entryH,depth,col,.015);
        block(x+j*(entryW+.119)/2,entryH*.5,.035,.119,entryH,.12,trim);
      }
      block(x,entryH+.097,.035,entryW+.34,.19,.158,trim);
      block(x,entryH+.218,.052,entryW+.47,.053,.203,trim);
      block(x,.053,.014,entryW+.22,.106,.47,trim);
    }
    block(0,height-.018,-depth*.5,width+.13,.11,depth+.145,trim);
    block(0,height-.32,.016,width+.044,.044,.083,trim);
  }
  place(0,0,-4.67);block(0,.67,0,15.87,2.42,12.4,0x503b2a);
  place(-8.94,1.22,5.53,.085);tomb(3.55,5.76,3.15,1,4.48,1.33,cream,pale);
  block(0,5.225,.084,3.68,.078,.15,cream);
  block(0,5.49,.008,3.64,.47,.17,cream);
  block(0,-.28,-1.84,4.08,.72,4.06,pale);
  place(-6.62,2.64,2.09,.03);tomb(5.67,3.29,3.13,3,2.29,.85,0x74614b,buff);
  block(0,-.49,-.64,5.83,.98,1.93,sand);
  place(-6.55,0,4.9,.15);
  block(-.32,1.26,-1.11,2.72,2.73,2.57,pale);
  block(-.32,2.63,-1.11,2.88,.14,2.69,cream);
  // A portico set into the interior wall of the east cliff.
  place(7.93,4.58,2.04,-1.04);
  block(.04,-1.66,-.41,6.74,3.32,2.65,buff);
  block(0,-.28,-.37,6.93,.42,2.87,0xd6aa6b);
  block(0,-.07,-.38,6.99,.15,2.99,pale);
  tomb(6.42,3.05,2.73,3,2.21,1.08,sand,0xbf8350);
  place(5.56,1.81,-1.43,-.97);tomb(4.05,4.43,1.96,2,2.76,1.16,pale,buff);
  place(.06,1.81,-5.31);tomb(4.66,3.91,2.75,1,2.86,1.31,sand,0x966a45);
  place(-.44,0,1.39);
  // Quay, recessed stairs and worn coping stones.
  for(let j=0;j<12;j++){
    const h=(12-j)*.166-.114;
    block(0,h-1.165,j*.271,3.36,2.32,.286,0xab906e,.015);
  }
  for(const q of [-1,1]){
    for(let i=0;i<4;i++){
      const h=2.11-i*.49;
      block(q*1.83,h*.5,.26+i*.81,.36,h,.825,0x82705b);
      block(q*1.83,h,.26+i*.81,.42,.117,.86,0xb59b76);
    }
    block(q*2.86,.79,-.48,1.87,2.24,1.89,sand);
    block(q*2.84,1.94,-.48,1.91,.13,2.12,buff);
    block(q*1.83,2.33,.032,.476,.64,.49,buff);
    block(q*1.83,2.66,.032,.55,.12,.55,pale);
  }
  for(let i=0;i<15;i++){
    block(0,1.88,-.35-i*.42,2.55,.075,.409,0x806854,0);
  }
  place(2.65,0,2.12);
  block(.03,.91,.06,2.1,1.86,1.39,0x65513d);
  block(0,1.875,.076,2.14,.12,1.47,0x9b805d);
  place(5.8,1.98,4.03,-2.01);
  for(let j=0;j<15;j++){
    const h=2.61-j*.174;
    block(0,h-1.52,.30*j,1.12,2.99,.306,0x8c704f,.012);
    block(0,h,.30*j,1.16,.094,.319,0xc7a475,.009);
  }
  batch(island,walls,masonMaterial(images,false),'Hewn vaults, landings and stairs');
  woodland(island);
  return island;
}
