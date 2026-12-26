import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, abs, pow, sqrt, PI } = Math;
const tau = 2 * PI;
const vec = (x,y,z) => new THREE.Vector3(x,y,z);
const up = vec(0,1,0);
const sides = [-1,1];

// A ruled surface with an optional periodic seam and hand-painted shading.
function surface(cols, rows, sample, loop = false) {
  const stride = loop ? cols : cols + 1;
  const pos = [], rgb = [], idx = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i < stride; i++) {
      const [x,y,z,tint = 1] = sample(i/cols, j/rows, j);
      pos.push(x,y,z);
      rgb.push(tint,tint,tint);
      if (j < rows && i < cols) {
        const a = j*stride + i, b = j*stride + (i+1)%stride;
        idx.push(a,b,a+stride, b,b+stride,a+stride);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Bake each part that moves as one unit into a single mesh.
function collection(parent, name, glow = 0x000000) {
  const parts = [];
  function add(g, color, x=0, y=0, z=0) {
    const c = new THREE.Color(color);
    const attr = g.getAttribute('color') || new THREE.BufferAttribute(
      new Float32Array(3*g.getAttribute('position').count).fill(1),3);
    for (let i=0; i<attr.count; i++) {
      const k = attr.getX(i);
      attr.setXYZ(i,c.r*k,c.g*k,c.b*k);
    }
    g.setAttribute('color',attr);
    g.deleteAttribute('uv');
    parts.push(g.translate(x,y,z));
  }
  const oval = (color,x,y,z,a,b,c,n=10) =>
    add(new THREE.SphereGeometry(1,n,Math.ceil(n*.65)).scale(a,b,c),color,x,y,z);
  const box = (color,x,y,z,w,h,d) => add(new THREE.BoxGeometry(w,h,d),color,x,y,z);
  function rod(color, p, q, r, s=r, n=8) {
    const a = vec(...p), b = vec(...q);
    const delta = b.clone().sub(a);
    const g = new THREE.CylinderGeometry(s,r,delta.length(),n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,delta.normalize()));
    add(g,color,...a.lerp(b,.5).toArray());
  }
  function finish() {
    const mat = new THREE.MeshLambertMaterial({vertexColors:true, side:THREE.DoubleSide, emissive:glow});
    const m = new THREE.Mesh(mergeGeometries(parts),mat);
    m.name = name;
    m.receiveShadow = m.castShadow = true;
    parent.add(m);
    parts.length = 0;
    return m;
  }
  return {add,oval,box,rod,finish};
}

// A lifted bow, rounded transom, and overlapping strakes.
function buildHull(boat) {
  const h = collection(boat,'Walnut hull');
  const breadth = t => .715 * pow(Math.max(.0001, 1-t*t), .73) * (1+.075*t) + .095*pow((t+1)/2,9);
  const sheer = t => .31 + (.19-.058*t)*pow(t,4);
  const railPoint = (u, width, height) => {
    const t = 2*u-1;
    return [width*breadth(t),sheer(t)+height,t*2.31];
  };
  for (const s of sides) {
    const strip = (color, a,b,c,d) => {
      h.add(surface(28,1,(u,v) => {
        const t = s>0 ? 1-u : u;
        return [...railPoint(t,s*(a+(c-a)*v), b+(d-b)*v), .93+.07*sin(u*16+v)];
      }),color);
    };
    const strakes = [
      [0,-.545, .46,-.49, 0x43241c],
      [.46,-.5, .77,-.346,0x64311d],
      [.75,-.354,.91,-.216,0x7c381b],
      [.89,-.232,.976,-.112,0x9d4921],
      [.957,-.127,1,-.015,0x79341b]
    ];
    for (const [a,b,c,d,color] of strakes) {
      strip(color,a,b,c,d);
      strip(0x361b15,c-.026,d-.012,c,d);
    }
    strip(0xcca054,.994,-.098,1.002,-.083);
    strip(0x442419,.99,-.048,1.016,.017);
    strip(0xb78042,1.016,.017,.922,.022);
    strip(0x462313,.922,.022,.895,-.067);
    strip(0x5b301f,.895,-.067,.63,-.34);
    strip(0x3e2218,.63,-.34,0,-.39);
    for (let i=-4;i<=4;i++) {
      const t = .166*i;
      h.rod(0x70422d,[s*breadth(t)*.54,.07,t*2.31],[s*breadth(t)*.84,sheer(t),t*2.31],.024);
    }
    // Paired thole pins.
    h.box(0x854922,s*.586,.347,1.29,.118,.097,.18);
    for (const z of [1.247,1.333]) h.rod(0xb79151,[s*.586,.378,z],[s*.586,.525,z],.014);
  }
  h.box(0x632f19,0,.197,2.304,.194,.487,.041);
  // Swept stern cap.
  h.add(surface(8,1,(u,v) => {
    const t = .817+.183*u;
    return [breadth(t)*(2*v-1)*.954,sheer(t)+.005,t*2.31];
  }),0x774326);
  h.box(0xaa6b30,0,.45,2.305,.216,.057,.078);
  h.rod(0x693d20,[0,-.06,-2.22],[0,.647,-2.363],.045,.031);
  h.oval(0xd49a4f,0,.649,-2.363,.039,.046,.039);
  h.add(surface(28,1,(u,v) => {
    const t = .827*(2*u-1);
    return [breadth(t)*(2*v-1)*.76,.064,t*2.31];
  }),0x3e261a);
  for(let i=-3;i<=3;i++) {
    h.box(i%2===0?0x56311e:0x62381f,.109*i,.073,0,.104,.056,3.14-.066*abs(i));
  }
  for(const z of [-1.51,-.45,.897,1.79]) {
    const w = 1.823*breadth((z+Math.sign(z)*.108)/2.31);
    h.box(0x3d211a,0,.258,z,w*.95,.105,.19);
    h.box(0x82512f,0,.328,z,w,.051,.215);
    for(const s of sides) h.oval(0x382617,s*(w/2-.073),.353,z,.012,.006,.012,6);
  }
  h.finish();
}

// Layered cloth. Each cross-section is [height, half-width, depth,
// longitudinal offset, pleat amplitude, horizontal offset].
function drape(group, color, profile, z0, folds, columns=48, edge=0) {
  group.add(surface(columns,profile.length-1,(u,v,j) => {
    const [y,w,d,dz,amp=0,x=0] = profile[j];
    const a = tau*u;
    const p = a*folds+.67*sin(3*a+v*1.6)+1.8*sin(v*1.4+.7*sin(2*a));
    const pleats = .622*cos(p)+.29*sin(5*a-v)+.25*sin(p*2+.37)+.09*sin(p*3+.5);
    const r = amp*pleats;
    const hem = (edge+.022*sin(4*a)+.017*sin(7*a))*pow(1-v,5);
    return [
      x+(w+r)*sin(a), y + hem - edge*pow(1-v,4)*cos(a),
      z0+dz+(d+r)*cos(a), .90+.224*pleats+.068*cos(3*a)
    ];
  },true),color);
}

function buildMourner(boat) {
  const cloth = collection(boat,'The mourner',0x94723e);
  const z = .227;
  drape(cloth,0xffeabe,[
    [.135,.283,.205,0,.056],[.18,.282,.203,.012,.055],
    [.23,.252,.189,.014,.046],[.37,.225,.167,.025,.041],
    [.58,.197,.145,.025,.037],[.73,.195,.146,.021,.037],
    [.93,.217,.156,.008,.031],[1.054,.225,.159,0,.032],
    [1.16,.223,.176,-.01,.023],[1.271,.212,.184,-.025,.021],
    [1.41,.225,.15,-.029,.018],[1.53,.222,.127,-.038,.01],
    [1.615,.147,.104,-.045,.005],[1.631,.008,.024,-.042]
  ],z,13,72);
  // The shroud envelops the crossed arms. The cape ends in a point on the back.
  drape(cloth,0xffe6b7,[
    [1.003,.261,.204,-.015,.032], [1.04,.263,.204,-.015,.034],
    [1.089,.278,.216,-.012,.032],[1.14,.29,.19,-.013,.03],
    [1.22,.283,.218,-.02,.036],[1.29,.267,.211,-.028,.024],
    [1.39,.246,.18,-.021,.03],[1.456,.266,.166,-.028,.022],
    [1.527,.25,.153,-.029,.018],[1.564,.208,.141,-.028,.013],
    [1.603,.151,.125,-.031,.015],[1.65,.093,.09,-.04,.01]
  ],z,10,80,.11);
  // Rounded hood with heavier trailing folds beneath the nape.
  drape(cloth,0xffefc9,[
    [1.364,.183,.244,-.024,.017], [1.413,.199,.222,-.03,.02],
    [1.485,.196,.179,-.027,.017],[1.557,.161,.152,-.047,.019],
    [1.631,.138,.146,-.061,.016],[1.709,.129,.141,-.071,.012,.004],
    [1.809,.123,.146,-.07,.008,.009],[1.898,.111,.133,-.074,.006,.013],
    [1.94,.095,.114,-.076,.005,.015],[1.973,.064,.085,-.069,.004,.016],
    [1.987,.033,.054,-.061,.003,.017],[1.991,.001,.001,-.062,0,.017]
  ],z,8,64,.083);
  const cowl = collection(boat,'Hood lining',0x251906);
  function opening(u,r,bias) {
    const a=tau*u;
    const x=r*sin(a), y=r*cos(a);
    return [.008+.086*x,1.777+y*.139,z-.24+.043*x*x+.009*y*y+bias,.7-.5*y];
  }
  cowl.add(surface(40,5,(u,v)=>opening(u,1-v*.999,.006)),0x37271e);
  cloth.add(surface(40,4,(u,v)=>opening(u,1.2-.26*v,.039*(1-v)**2-.001)),0xc7954e);
  cloth.finish();
  cowl.finish();
}

function buildBier(boat) {
  const wood = collection(boat,'Bier');
  wood.box(0x512e1e,0,.487,-1.087,.387,.268,1.742);
  wood.box(0xaf7942,0,.377,-1.087,.399,.039,1.767);
  wood.finish();
  const cloth = collection(boat,'Linen pall',0x82633b);
  // Rounded rectangular contour with excess linen collecting at the corners.
  function outline(u) {
    const side = Math.floor(u*4), f = u*4-side;
    const along = 2*f-1;
    const w = .304;
    if(side===0) return [w*along,.898];
    if(side===1) return [w-.095*f,-.898*along];
    if(side===2) return [-.209*along,-.898];
    return [-.209-.095*f,.898*along];
  }
  const folds = [.34,.379,.489,.566,.625,.659,.682,.696,.712,.732,.74];
  const sizes = [1.062,1.045,1.021,1.013,1.011,.998,.962,.909,.818,.483,.001];
  cloth.add(surface(80,folds.length-1,(u,v,j) => {
    let [x,z] = outline(u);
    const a=tau*u, corner=pow(abs(x*z)*3.22,4);
    const f = sin(17*a+v+.67*sin(7*a))*.6+cos(23*a+.83*v)*.33;
    const width=(.028+corner*.036)*pow(1-v,1.7);
    x=x*sizes[j]+(x/.3)*f*width;
    z=z*sizes[j]+(z/.93)*f*width;
    const y=folds[j] + (.039*sin(5*a)+.026*cos(9*a)-.099*corner)*pow(1-v,3)+.006*f*pow(1-v,2);
    return [x,y,z-1.087,.92+.21*f*(1-v)];
  },true),0xffe8b7);
  cloth.finish();
}

function makeRowersBody(boat) {
  const base = collection(boat,'Ferryman’s legs');
  for (const s of sides) {
    const hip = [s*.104,.432,.926], knee = [s*.191,.425,1.289];
    base.rod(0x493027,hip,knee,.112,.087);
    base.oval(0x493027,...knee,.087,.087,.085);
    base.rod(0x493027,knee,[s*.165,.165,1.195],.083,.053);
    base.rod(0x37231b,[s*.17,.159,1.195],[s*.18,.288,1.245],.06,.075);
    base.rod(0x593222,[s*.178,.272,1.239],[s*.18,.307,1.25],.077,.078);
    base.oval(0x35231b,s*.156,.152,1.245,.065,.059,.137);
  }
  base.finish();
  const body = collection(boat,'Ferryman');
  drape(body,0x4b3329,[
    [-.031,.217,.181,.055,.017],[.067,.191,.16,.024,.019],
    [.168,.133,.133,-.01,.011],[.266,.127,.114,-.017,.015],
    [.336,.152,.116,-.007,.012],[.469,.186,.126,.003,.016],
    [.533,.192,.122,.012,.015],[.586,.146,.093,.027,.012],
    [.621,.073,.073,.032,.012]
  ],0,8,32);
  drape(body,0x89502b,[
    [.173,.147,.137,-.006,.011],[.188,.15,.136,-.008,.01],
    [.221,.14,.128,-.011,.007],[.231,.139,.127,-.012,.01],
  ],0,8,32);
  body.rod(0x814625,[0,.568,.039],[0,.733,.074],.074,.069);
  body.oval(0x995933,0,.745,.068,.099,.133,.107,16);
  body.oval(0x422719,0,.687,.123,.083,.102,.068);
  body.oval(0x392217,0,.761,.029,.107,.133,.105,12);
  body.rod(0xb97745,[0,.726,.187],[0,.797,.156],.018,.01);
  for(const s of sides) {
    body.oval(0x9b5833,s*.093,.735,.081,.015,.035,.021);
    body.oval(0xa36339,s*.052,.738,.144,.028,.024,.025);
    body.oval(0x35231d,s*.035,.759,.166,.016,.006,.006,7);
    body.rod(0x452815,[s*.015,.771,.174],[s*.062,.773,.151],.007);
    body.rod(0x57301e,[s*.007,.704,.188],[s*.049,.684,.173],.013,.008);
    body.rod(0x6e3f28,[s*.009,.429,.126],[s*.082,.599,.095],.018,.024);
    for(let i=0;i<5;i++) body.oval(0x402719,s*(.076-.012*i),.694-i*.017,-.004*i,.046,.057,.058,7);
  }
  body.oval(0x99652f,0,.426,.136,.019,.021,.006);
  // Worn ochre head wrap.
  drape(body,0xc08037,[
    [.781,.117,.13,0,.006],[.798,.123,.137,0,.008],
    [.815,.114,.131,-.003,.003],[.84,.108,.125,-.013,.006],
    [.876,.094,.113,-.029,.003],[.904,.068,.081,-.04,.006,.009],
    [.912,.003,.008,-.05,0,.016]
  ],.054,6,28);
  body.rod(0x98562b,[.051,.812,-.049],[.108,.655,-.097],.035,.021);
  const mesh = body.finish();
  mesh.position.set(0,.367,.896);
  return mesh;
}

function armSegment(boat, shade, a,b) {
  const part = collection(boat,'Sleeve');
  drape(part,shade,[
    [0,a,a,0,.003],[.24,a*.999,a*.997,0,.005],[.45,a*.94,a*.94,0,.004],
    [.67,b*1.125,b*1.125,0,.004],[.72,b*1.17,b*1.17,0,.005],
    [.78,b,b,0,.003],[.95,b*1.07,b*1.07,0,.005],[1,b,b,0,.002]
  ],0,5,20);
  part.rod(0x5c3421,[0,.865,0],[0,.91,0],b*1.139,b*1.13);
  part.oval(shade,0,.015,0,a,.205,a);
  part.oval(shade,0,.97,0,b,.158,b);
  return part.finish();
}

function rigOar(boat,s) {
  const paddle = collection(boat,'Scull');
  paddle.rod(0xb18143,[-.516,0,0],[1.485,0,0],.021,.018,10);
  paddle.rod(0x573622,[-.114,0,0],[.119,0,0],.028);
  paddle.oval(0xa76531,-.442,0,0,.061,.048,.046);
  paddle.rod(0x8b4926,[-.448,.033,-.03],[-.405,.02,.029],.015);
  const blades = [[1.385,.017],[1.492,.028],[1.72,.069],[1.977,.077],[2.008,.062]];
  paddle.add(surface(10,blades.length-1,(u,v,j) => {
    const [x,r] = blades[j];
    return [x,sin(tau*u)*r,cos(tau*u)*(.017-.007*v)];
  },true),0xb88948);
  paddle.box(0x996832,2.006,0,0,.007,.123,.011);
  const oar = paddle.finish();
  oar.position.set(s*.586,.458,1.29);
  const upper = armSegment(boat,0x5b3826,.076,.064);
  const lower = armSegment(boat,0x744229,.06,.038);
  const shoulder = vec(s*.178,.524,.026);
  const hand = vec(-.44,0,0);
  const a = vec(), b = vec(), joint = vec(), axis = vec(), dir = vec();
  const align = (mesh,from,to) => {
    mesh.position.copy(from);
    dir.subVectors(to,from);
    mesh.scale.y=dir.length();
    mesh.quaternion.setFromUnitVectors(up,dir.normalize());
  };
  return (body,sweep,lift) => {
    oar.rotation.set(lift*1.15,s>0 ? -sweep : PI+sweep,-.258+.16*lift,'YZX');
    a.copy(shoulder).applyQuaternion(body.quaternion).add(body.position);
    b.copy(hand).applyQuaternion(oar.quaternion).add(oar.position);
    // Solve the elbow in a plane biased outwards from the ribcage.
    axis.subVectors(b,a);
    const reach = axis.length();
    axis.normalize();
    dir.set(s*.6,-1,-.37);
    dir.addScaledVector(axis,-dir.dot(axis)).normalize();
    joint.lerpVectors(a,b,.496).addScaledVector(dir,sqrt(Math.max(.0004,.307**2-reach**2*.25)));
    align(upper,a,joint);
    align(lower,joint,b);
  };
}

export function createBoat() {
  const boat = new THREE.Group();
  boat.name = 'Passage';
  buildHull(boat);
  buildMourner(boat);
  buildBier(boat);
  const body = makeRowersBody(boat);
  const oars = sides.map(s => rigOar(boat,s));
  boat.userData.update = (seconds, amount=0) => {
    const phase = seconds*1.67;
    const stroke = amount*cos(phase);
    body.rotation.x=.047-.187*stroke+.009*sin(seconds*1.55);
    const lift = .221 + amount*(.24-.46*sin(phase));
    for (const oar of oars) oar(body,.063+.394*stroke,lift);
  };
  boat.userData.update(0);
  return boat;
}
