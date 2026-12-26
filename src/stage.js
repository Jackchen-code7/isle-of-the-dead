import * as T from 'three';
import cliffFile from '../assets/cliff.jpg';
import normalFile from '../assets/normal.jpg';
import skyFile from '../assets/sky.jpg';
import {buildIsland} from './island';
import {environment,finishing} from './sea';
import {createBoat} from './boat';
import {motionDetail} from './lod';

export async function stage(canvas){
  const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false});
  const gl=renderer.getContext();
  const ext=gl.getExtension('WEBGL_debug_renderer_info');
  const lite=!!ext && /swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=lite?T.PCFSoftShadowMap:T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(37.7,1,.115,1100);
  const loader=new T.TextureLoader();
  const [cliff,normal,sky]=await Promise.all([cliffFile,normalFile,skyFile].map(src=>loader.loadAsync(src)));
  for(const tex of [cliff,normal]){
    tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.anisotropy=1;
  }
  sky.wrapS=T.MirroredRepeatWrapping;sky.colorSpace=T.SRGBColorSpace;
  scene.fog=new T.FogExp2(0x829799,.0027);
  scene.add(new T.HemisphereLight(0xd5e4f1,0x656271,1.05));
  const sun=new T.DirectionalLight(0xffd99c,2.84);
  sun.position.set(-25,22,31);sun.target.position.y=3.5;
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-20,right:20,top:20,bottom:-17,near:2,far:90});
  sun.shadow.mapSize.set(2048,2048);
  sun.shadow.normalBias=.026;sun.shadow.bias=-.00018;
  scene.add(sun,sun.target);
  const edge=new T.DirectionalLight(0xffda99,1.02);
  edge.position.set(-11,9,-23);scene.add(edge);
  const images={cliff,normal,sky};
  const sea=environment(scene,images);
  const island=buildIsland(scene,images);
  const detail=lite?motionDetail(island):null;
  const foliage=island.children.find(obj=>obj.material.map);
  const boat=createBoat();
  scene.add(boat);
  const post=finishing(renderer,lite);
  const resize=(scale=1)=>{
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const ratio=Math.min(window.devicePixelRatio,1.7,Math.sqrt(2680000/(w*h)))*scale;
    const W=Math.max(4,Math.round(w*ratio)),H=Math.max(4,Math.round(h*ratio));
    camera.aspect=w/h;
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.max(h<540?.384:.339, (camera.aspect<.83?.387:.448)/camera.aspect)));
    camera.updateProjectionMatrix();
    renderer.setSize(W,H,false);sea.resize(W,H);post.resize(W,H);
  };
  resize();
  function render(t,rowing,moving){
    detail?.(moving);
    boat.position.y=Math.sin(t*1.17)*.016;
    boat.rotation.x=Math.sin(t*1.3)*.008;
    boat.rotation.z=Math.cos(t*1.12)*.013;
    boat.userData.update(t,rowing);
    camera.updateMatrixWorld();
    foliage.visible=false;
    sea.reflect(renderer,camera,boat,t);
    foliage.visible=true;
    post.render(scene,camera);
  }
  return {camera,boat,render,resize,lite};
}
