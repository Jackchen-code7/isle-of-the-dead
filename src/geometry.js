import * as T from 'three';
import {mergeGeometries, mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';

export function random(seed){
  return function(a=0,b=1){
    seed = (1664525*seed + 1013904223) >>> 0;
    return a+(b-a)*seed/4294967296;
  }
}
const rng=random(2007), table=Float32Array.from({length:32768},()=>rng(-1,1));
const unit=t=>t*t*(3-2*t);
const lerp=(a,b,t)=>a+(b-a)*t;
export function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);
  const a=unit(x-i),b=unit(y-j),c=unit(z-k);
  const idx=i+j*113+k*2351;
  const plane=o=>lerp(lerp(table[o&32767],table[(o+1)&32767],a),lerp(table[(o+113)&32767],table[(o+114)&32767],a),b);
  return lerp(plane(idx),plane(idx+2351),c);
}
export function tint(g,hex,shade){
  const pos=g.attributes.position, array=new Float32Array(3*pos.count), base=new T.Color(hex);
  for(let i=0;i<pos.count;i++){
    let q=shade?shade(pos.getX(i),pos.getY(i),pos.getZ(i),i):1;
    array[3*i]=base.r*q;
    array[3*i+1]=base.g*q;
    array[3*i+2]=base.b*q;
  }
  g.setAttribute('color',new T.BufferAttribute(array,3));
  return g;
}

export function batch(parent,geos,material,name,cast=true){
  if(!geos.length)return;
  const mesh=new T.Mesh(mergeGeometries(geos),material);
  mesh.name=name;
  mesh.castShadow=cast;
  mesh.receiveShadow=true;
  parent.add(mesh);
  geos.forEach(g=>g.dispose());
  return mesh;
}

export function masonMaterial(images,rock){
  const mat=new T.MeshLambertMaterial({vertexColors:true});
  mat.customProgramCacheKey=()=>rock?'cliff':'masonry';
  mat.onBeforeCompile=sh=>{
    sh.uniforms.stoneColor={value:images.cliff};
    sh.uniforms.stoneNormal={value:images.normal};
    sh.vertexShader='varying vec3 vStone; varying vec3 vAxis;\n'+sh.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStone=position;vAxis=normal;');
    sh.fragmentShader=`
      uniform sampler2D stoneColor;
      uniform sampler2D stoneNormal;
      varying vec3 vStone; varying vec3 vAxis;
    `+sh.fragmentShader.replace('#include <map_fragment>',`
       vec3 n = normalize(vAxis);
       float alcove=smoothstep(1.3,7.4,abs(vStone.x)+max(vStone.z-2.,.0)*.48);
       diffuseColor.rgb *= mix(.29,1.,alcove);
       diffuseColor.rgb *= 1.-.42*smoothstep(10.,14.4,vStone.x);
       vec3 w = pow(abs(n),vec3(5.0));
       w /= max(.0001,w.x+w.y+w.z);
       vec3 p=vStone*vec3(1.,.86,1.) * ${rock?'.21':'.355'};
       vec3 sampleA = texture2D(stoneColor,p.zy).rgb*w.x+texture2D(stoneColor,p.xz).rgb*w.y+texture2D(stoneColor,p.xy).rgb*w.z;
       float intensity=dot(sampleA,vec3(.35,.45,.2));
       vec3 mottle=texture2D(stoneColor,p.xy*.38+p.z*.17).rgb;
       ${rock?`
        vec3 ochre=mix(vec3(.73,.88,1.),vec3(1.,.96,.86),smoothstep(.24,.53,mottle.g));
        diffuseColor.rgb *= ochre*pow(max(intensity*2.42,.04),2.8);
        diffuseColor.rgb *= .37+.63*smoothstep(.1,1.2,vStone.y+(mottle.g-.41)*.89);
        diffuseColor.rgb *= mix(vec3(1.),vec3(.34,.47,.29),smoothstep(.43,.565,mottle.r-.15*(1.-max(n.y,0.))));
        `:`
        diffuseColor.rgb *= pow(max(intensity*2.32,.1),1.2)*(.5+1.1*mottle.r);
        `}
    `).replace('#include <normal_fragment_maps>',`
       vec2 a=texture2D(stoneNormal,p.zy).xy*2.-1.;
       vec2 b=texture2D(stoneNormal,p.xz).xy*2.-1.;
       vec2 c=texture2D(stoneNormal,p.xy).xy*2.-1.;
       vec3 perturbed=normalize(n+(vec3(.0,a.y,a.x)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c.x,c.y,0.)*w.z)*${rock?'1.45':'.32'});
       normal=normalize(mat3(viewMatrix)*perturbed);
    `);
  };
  return mat;
}

// Tilted, weathered masses. A high exponent keeps the sides of the cliffs steep.
export function cragGroup(parent,images){
  const rand=random(1252), geos=[];
  const colors=[0xb77e4c,0xaa7650,0x9b6b44,0xbe905e,0x8a6246,0xd09b67];
  function stone(cx,cz,top,rx,rz,base=-1.25,angle=0,hex,quality=1){
    const height=top-base, large=rx>1.3;
    let steps=large?16:rx>.65?8:rx>.22?4:2;
    steps=Math.max(2,Math.round(steps*quality));
    const src=new T.BoxGeometry(2,2,2,steps,Math.ceil(steps*(height>rx*2.75?1.45:1)),steps);
    src.deleteAttribute('normal'); src.deleteAttribute('uv');
    const g=mergeVertices(src);
    src.dispose();
    const pos=g.attributes.position;
    const key=rand(0,400), e=rand(3.1,5.9), a=rand(-.29,.29),b=rand(-.24,.24), taper=large?rand(.08,.34):rand(0,.12);
    const min=Math.min(rx,rz,height*.58);
    for(let i=0;i<pos.count;i++){
      let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const u=(1+y)/2;
      const round=Math.pow(Math.pow(Math.abs(x),e)+Math.pow(Math.abs(y),e)+Math.pow(Math.abs(z),e),-1/e);
      const jag=noise(2*x+key,y*1.42,2.15*z)*.16 +noise(x*5.6,z*5.6+key,y*3.6)*.077+noise(x*13+key,y*12,z*14)*.049;
      const t=round*(1-taper*u);
      const ridge=noise(x*4.1+key,y*.86,z*3.2)*.12;
      pos.setXYZ(i,rx*(x*(t+ridge)+a*y)+min*x*jag,
        (.5+.5*y*round)*height+min*(jag+.15*noise(x*2.9+key,y,z*3.5)+.14*x+.07*z),
        rz*(z*(t+ridge)+b*y)+min*z*jag);
    }
    g.rotateY(angle).translate(cx,base,cz);
    g.computeVertexNormals();
    const col=new T.Color(hex??colors[Math.floor(rand(0,colors.length))]).multiplyScalar(rand(.82,1.1));
    tint(g,col,(x,y,z)=>Math.min(1,Math.max(.23,.45+.83*(y-base)/height))*(.94+.35*noise(x*.64,y*.75,z*.7))*(large?1:.78));
    geos.push(g);
  }
  function finish(){batch(parent,geos,masonMaterial(images,true),'Limestone and scree')}
  return {stone,finish};
}
