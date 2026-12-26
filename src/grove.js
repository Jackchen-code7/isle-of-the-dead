import * as T from 'three';
import {random,batch,tint,noise} from './geometry';

function sprig(){
  const cvs=document.createElement('canvas');
  cvs.width=cvs.height=128;
  const c=cvs.getContext('2d'),r=random(181);
  c.strokeStyle='#fff';c.lineCap='round';
  function twig(x,y,len,a,n){
    let u=x+len*Math.sin(a),v=y-len*Math.cos(a);
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=n?3:1.6;c.stroke();
    if(n===0)return;
    for(let j=0;j<11;j++){
      let f=.075*j+r(.14,.24);
      twig(x+(u-x)*f,y+(v-y)*f,len*r(.41,.65)*(1-.35*f),a+(j%2===0?1:-1)*r(.26,1.04),n-1);
    }
  }
  for(let i=-1;i<=1;i++)twig(64,126,75,i*.44,2);
  const tex=new T.CanvasTexture(cvs);
  tex.anisotropy=2;
  return tex;
}

export function woodland(parent){
  const r=random(931), trunk=[],heart=[];
  const P=[],C=[],N=[],I=[];
  function fan(x,y,z,width,h,a,lean,col,az){
    const dx=Math.cos(a)*width*.5,dz=-Math.sin(a)*width*.5;
    const xx=x+lean*Math.sin(az), zz=z+lean*Math.cos(az);
    const i=P.length/3;
    P.push(x-dx,y,z-dz,x+dx,y,z+dz,xx+dx,y+h,zz+dz,xx-dx,y+h,zz-dz);
    const normal=new T.Vector3(Math.sin(az),r(-.26,.58),Math.cos(az)).normalize();
    for(let j=0;j<4;j++){
      const v=j<2?.58:1;
      C.push(col.r*v,col.g*v,col.b*v);N.push(...normal.toArray());
    }
    I.push(i,i+1,i+2,i,i+2,i+3);
  }
  function cypress(x,z,top,radius,base=1.72){
    const H=top-base,k=r(0,210),tilt=r(-.66,.64),theta=r(-.3,.3),alpha=r(.29,.455),bottom=r(.062,.12);
    const col=new T.Color([0x18251f,0x172626,0x202b20,0x17201e,0x1d281e][Math.floor(r(0,5))]).multiplyScalar(r(.75,1.19));
    const stem=new T.CylinderGeometry(radius*.04,radius*.22,H*.74,7).translate(x,base+H*.35,z);
    trunk.push(tint(stem,0x3b2c21));
    const form=(a,f)=>{
      const t=f*(1-bottom)+bottom;
      let w=radius*Math.pow(Math.max(0,Math.sin(f**.64*Math.PI)),alpha);
      w*=.93+.19*noise(Math.cos(a)*2.3,k+f*9,Math.sin(a)*2.3)+.135*noise(Math.cos(a)*5,k+f*25,Math.sin(a)*5);
      return [x+tilt*t*t+Math.sin(a)*w+.091*noise(k,t*8,0),base+H*t,z+Math.cos(a)*w+t*theta,w];
    };
    const core=new T.SphereGeometry(1,19,33);
    for(let i=0;i<core.attributes.position.count;i++){
      const f=1-Math.floor(i/20)/33,a=(i%20)*Math.PI*2/19;
      const [u,v,w]=form(a-Math.PI*.5,f);
      core.attributes.position.setXYZ(i,u,v,w);
    }
    core.computeVertexNormals();
    heart.push(tint(core,col,(x,y,z)=>.52+.41*noise(x*2,y*2,z*2)));
    const count=H*radius*108;
    for(let j=0;j<count;j++){
      const a=r(0,Math.PI*2),f=r(.001,.999),[u,v,w,rad]=form(a,f);
      const s=radius*r(.202,.46)*(.45+.55*rad/radius);
      const q=col.clone().multiplyScalar(r(.45,1.96)*(.46+.64*f));
      fan(u,v-s*.31,w,s*r(.72,1.49),s*r(.94,1.9),a+r(-1.19,1.19),s*r(.08,.94),q,a);
    }
  }
  [
   [-6.04,-1.22,16.42,.83],[-5.23,-.4,14.92,.95],[-4.38,-2.24,13.09,.84],
   [-3.49,-.71,15.88,1.05],[-2.53,-1.04,13.65,.92],[-1.84,-2.24,17.44,1.06],
   [-.46,-2.96,16.98,.84],[.91,-.98,19.38,1.24],[1.71,-1.93,15.23,.89],
   [2.84,-3.2,10.37,.82],[4.12,-.43,18.52,.91],[4.4,-1.62,15.82,.84],[5.98,-1.41,14.71,.67],
   [-4.52,.86,12.72,.78],[-2.18,.45,10.69,.84],[1.88,.21,11.84,.82],
   [-2.34,-4.92,15.7,.96],[-4.47,-4.25,14.95,1.04],[2.9,-5.16,13.21,.85],[4.93,-5.44,11.24,.88],
   [-2.68,-7.94,11.71,.76],[1.65,-8.12,13.62,1.03],[-.23,-8.4,13.91,.98]
  ].forEach(args=>cypress(...args));
  const shrubColor=new T.Color();
  const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0));
  function scrub(x,y,z,size=1,depth=.6){
    ray.ray.origin.set(x,y+1.15,z);
    const hit=ray.intersectObjects(parent.children,false)[0];
    if(!hit || hit.distance>2.75) return;
    y=hit.point.y;
    for(let j=0;j<145*size;j++){
      const a=r(0,Math.PI*2),f=Math.sqrt(r()),dx=Math.sin(a)*size*f,dz=Math.cos(a)*depth*f;
      const h=r(.21,.56)*Math.min(1,size);
      shrubColor.setHex(r()<.5?0x514729:0x343424).multiplyScalar(r(.25,1.55));
      fan(x+dx,y-.26+(.84-f*f)*.34,z+dz,h*1.2,h,r(0,Math.PI*2),.35*h,shrubColor,a);
    }
  }
  [[-10.64,7.56,3.74,1.01],[-11.17,7.24,4.74,.91],[-9.94,5.3,6.21,1.3],[-7.41,2.98,5.3,1.3],[-5.54,2.21,3.38,1.37],
    [-3.09,1.97,2.05,1.15],[2.76,2.07,2.3,1.42],[4.72,2.17,4.05,1.31],[6.51,4.32,4.43,.66],
    [8.78,5.11,5.58,.96],[11.55,7.64,3.64,.87],[12.45,6.61,4.59,.95],[12.17,8.36,.75,.86],
    [13.81,5.03,2.44,1.27],[9.42,7.76,1.48,.75],[-9.84,7.13,3.36,.77],
    [11.45,1.42,6.29,1.35],[-4,1.94,-2,1.73],[3,1.89,-3,1.23]
  ].forEach(v=>scrub(...v));
  batch(parent,trunk,new T.MeshLambertMaterial({vertexColors:true}),'Trunks');
  batch(parent,heart,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),'Cypress crowns');
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(P,3));
  g.setAttribute('color',new T.Float32BufferAttribute(C,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
  const uv=new Float32Array(P.length/3*2);
  for(let i=0;i<uv.length;i+=8)uv.set([0,0,1,0,1,1,0,1],i);
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setIndex(I);
  const foliage=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:sprig(),alphaTest:.31}));
  foliage.receiveShadow=true;
  foliage.name='Cypress tips and brush';
  parent.add(foliage);
}
