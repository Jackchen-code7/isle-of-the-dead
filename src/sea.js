import * as T from 'three';
import {random} from './geometry';

// A periodic height spectrum and its two slopes, with mipmaps to filter distant waves.
function spectrum(){
  const size=256, r=random(3726);
  const texels=new Uint8Array(size*size*4), field=new Float32Array(size*size);
  for(let wave=0;wave<74;wave++){
    const f=r(2,29), kx=Math.round(r(-1,1)*f), ky=Math.round(f);
    const phase=r(0,6.28),weight=1/f;
    for(let j=0;j<size;j++)for(let i=0;i<size;i++){
      field[j*size+i]+=weight*Math.sin(phase+(kx*i+ky*j)*Math.PI*2/size);
    }
  }
  const byte=(x)=>Math.max(0,Math.min(255,128+128*x));
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=j*size+i;
    texels[k*4]=byte((field[j*size+(i+1)%size]-field[k])*3);
    texels[k*4+1]=byte((field[(j+1)%size*size+i]-field[k])*1.9);
    texels[k*4+2]=byte(field[k]*.55);
    texels[k*4+3]=255;
  }
  const tex=new T.DataTexture(texels,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}
export function environment(scene,images){
  const time={value:0},heightScale={value:1};
  const sky=new T.Mesh(new T.SphereGeometry(420,48,28),new T.ShaderMaterial({
    uniforms:{sky:{value:images.sky},time,heightScale},
    side:T.BackSide,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec3 direction;
      void main(){
        direction=position-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:`
      varying vec3 direction;uniform sampler2D sky;uniform float time; uniform float heightScale;
      void main(){
        vec3 d=normalize(direction);
        float lon=atan(d.x,-d.z);
        float u=lon*.63661977+.5;
        float h=asin(max(.0,d.y));
        float y=heightScale*h;
        float skyHeight=y<.358?y:.358+.123*(1.-exp(-8.13*(y-.358)));
        vec2 st=vec2(u,.021+skyHeight*1.99);
        st.x+=.009*sin(2.*lon+.023*time+4.*h);
        vec3 c=texture2D(sky,st).rgb;
        vec3 farSky=texture2D(sky,vec2(.56+.335*cos(lon*2.25),min(.97,st.y+.208))).rgb;
        c=mix(c,farSky,smoothstep(.605,.938,abs(lon)));
        float k=smoothstep(.45,1.5,abs(lon));
        c=mix(c,vec3(.035,.054,.074)+.38*c,k*.97);
        c=mix(c,vec3(.035,.054,.071),smoothstep(.39,1.02,h));
        c=mix(c,vec3(.25,.261,.246),.47*exp(-h*28.));
        gl_FragColor=vec4(c*.84+.003,1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-100;sky.frustumCulled=false;
  scene.add(sky);
  const target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace});
  const mirror=new T.PerspectiveCamera();
  const reflectedVP=new T.Matrix4(),axis=new T.Vector3();
  const hull=new T.Vector3();
  const water=new T.Mesh(new T.PlaneGeometry(1800,1800).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{time,mirror:{value:target.texture},mirrorMatrix:{value:reflectedVP},ripple:{value:spectrum()},hull:{value:hull}},
    vertexShader:`
       uniform mat4 mirrorMatrix;
       varying vec3 pt;
       varying vec4 screen;
       void main(){
          pt=position;
          screen=mirrorMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
       }`,
    fragmentShader:`
       varying vec3 pt; varying vec4 screen;
       uniform float time;
       uniform sampler2D mirror, ripple;
       uniform vec3 hull;
       void main(){
         vec3 V=normalize(cameraPosition-pt);
         float depth=length(cameraPosition-pt);
         float t=time;
         vec2 p=pt.xz;
         vec2 flow=vec2(.008,-.038)*t;
         vec3 a=texture2D(ripple,p*vec2(.083,.134)+flow*.42).xyz-.5;
         vec3 b=texture2D(ripple,p.yx*vec2(.21,.117)+flow.yx*-.72+a.xy*.021).yxz-.5;
         vec3 c=texture2D(ripple,p*vec2(.335,.51)+flow+b.xy*.042).xyz-.5;
         vec3 wave=a*.78+b*.56+c*.44;
         vec2 q=p-hull.xy;
         float cy=cos(hull.z),sy=sin(hull.z);
         q=mat2(cy,sy,-sy,cy)*q;
         float wake=length(q*vec2(.98,.372));
         float wr=exp(-max(0.,wake-.73)*2.6);
         wave.y+=.22*wr*sin(wake*29.-t*3.1);
         vec3 N=normalize(vec3(wave.x*.17,1.,wave.y*.21));
         float nv=clamp(dot(N,V),.0,1.);
         float fres=.16+.58*pow(1.-nv,3.);
         vec2 uv=screen.xy/screen.w*.5+.5;
         float k=(.73+min(1.,18./depth)*.74)*(.36+.64*smoothstep(.0,.057,V.y));
         vec2 shift=vec2(wave.x*.041,wave.y*.103)*k;
         vec3 reflection=texture2D(mirror,uv+shift).rgb;
         reflection=mix(reflection,texture2D(mirror,uv+shift*.72+.002*wave.y).rgb,.28);
         vec3 base=mix(vec3(.004,.013,.018),vec3(.013,.042,.043),smoothstep(-.39,.6,wave.z));
         vec3 color=mix(base,reflection*vec3(.73,.82,.88),fres);
         vec3 R=reflect(-V,N);
         float light=max(0.,dot(R,normalize(vec3(-.525,.102,-.854))));
         float glints=.098*pow(light,65.)+.57*pow(light,810.)+1.04*pow(light,3100.);
         float shadow=smoothstep(10.,17.,abs(p.x))*smoothstep(3.,16.,length(p));
         color+=vec3(1.,.632,.242)*glints*(.032+.8*shadow);
         color*=1.-.69*(1.-smoothstep(.46,1.,wake));
         color+=vec3(.28,.24,.18)*wr*smoothstep(.48,.8,wave.z);
         color=mix(color,vec3(.091,.12,.133),smoothstep(42.,380.,depth)*.67);
         gl_FragColor=vec4(color,1.);
         #include <colorspace_fragment>
       }`
  }));
  water.renderOrder=3;water.frustumCulled=false;scene.add(water);
  const plane=new T.Plane(),clip=new T.Vector4(),corner=new T.Vector4();
  function reflect(renderer,cam,boat,t){
    time.value=t;
    heightScale.value=Math.min(1,44/cam.fov);
    hull.set(boat.position.x,boat.position.z,boat.rotation.y);
    water.visible=false;
    mirror.position.copy(cam.position); mirror.position.y*=-1;
    cam.getWorldDirection(axis);axis.y*=-1;
    mirror.up.set(0,-1,0);mirror.lookAt(axis.add(mirror.position));
    mirror.projectionMatrix.copy(cam.projectionMatrix);
    mirror.updateMatrixWorld();
    const proj=mirror.projectionMatrix;
    reflectedVP.multiplyMatrices(proj,mirror.matrixWorldInverse);
    // Oblique near plane clips the underwater footings out of the reflection.
    plane.setComponents(0,1,0,.008).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    const e=proj.elements;
    corner.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
    clip.multiplyScalar(2/clip.dot(corner));
    e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
    renderer.setRenderTarget(target);
    renderer.render(scene,mirror);
    water.visible=true;
  }
  return {reflect, resize(w,h){target.setSize(Math.min(1320,Math.round(w*.68)),Math.min(850,Math.round(h*.68)))}};
}

// Modest highlight diffusion and a fixed fine canvas grain over the moving scene.
export function finishing(renderer,lite){
  const frame=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,samples:lite?0:2});
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    depthTest:false,depthWrite:false,
    uniforms:{frame:{value:frame.texture}},
    vertexShader:`varying vec2 vUv; void main(){ vUv=uv;gl_Position=vec4(position.xy,0.,1.); }`,
    fragmentShader:`
      varying vec2 vUv; uniform sampler2D frame;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      void main(){
        vec3 c=texture2D(frame,vUv).rgb;
        vec2 u=vUv-.5;
        vec3 glow=vec3(0.);
        for(int i=0;i<8;i++){
          float a=float(i)*2.399;
          vec2 d=vec2(.00156,.0028)*vec2(cos(a),sin(a))*(float(i)+1.);
          glow+=max(texture2D(frame,vUv+d).rgb-.23,vec3(0.));
        }
        c=c*1.085+.034*glow;
        c*=1.-.70*smoothstep(.105,.54,dot(u,u));
        c=c/(.98+.188*c);
        c=pow(c,vec3(1.05,1.035,1.04))+vec3(.0019,.003,.0041);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=.031*(hash(gl_FragCoord.xy)-.5);
      }`
  }));
  const postScene=new T.Scene(),postCam=new T.Camera();
  plane.frustumCulled=false;postScene.add(plane);
  return {resize(w,h){frame.setSize(w,h)}, render(scene,cam){
    renderer.setRenderTarget(frame);
    renderer.render(scene,cam);
    renderer.setRenderTarget(null);
    renderer.render(postScene,postCam);
  }};
}
