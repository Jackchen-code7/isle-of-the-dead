// Keep the full surface for stills. Reuse one vertex per small cell while
// dragging a dense cliff on browsers that rasterize entirely on the CPU.
import * as T from 'three';

function cluster(source,step){
  const cells=new Map(), geom=new T.BufferGeometry();
  const pos=source.attributes.position;
  const remap=new Int32Array(pos.count);
  const picked=[];
  for(let i=0;i<pos.count;i++){
    const key=Math.round(pos.getX(i)/step)+1024*Math.round(pos.getY(i)/step)+1048576*Math.round(pos.getZ(i)/step);
    if(!cells.has(key)){
      cells.set(key,picked.length);
      picked.push(i);
    }
    remap[i]=cells.get(key);
  }
  for(const [name,attribute] of Object.entries(source.attributes)){
    const size=attribute.itemSize, buf=new Float32Array(picked.length*size);
    picked.forEach((id,i)=>{
      for(let j=0;j<size;j++)buf[i*size+j]=attribute.array[id*size+j];
    });
    geom.setAttribute(name,new T.BufferAttribute(buf,size));
  }
  const indices=[],original=source.index?.array;
  const count=original?.length||pos.count;
  for(let i=0;i<count;i+=3){
    const a=remap[original?original[i]:i],b=remap[original?original[i+1]:i+1],c=remap[original?original[i+2]:i+2];
    if(a!==b&&a!==c&&b!==c)indices.push(a,b,c);
  }
  geom.setIndex(indices);
  return geom;
}
export function motionDetail(island){
  const changes=[];
  let prev=false;
  island.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const original=mesh.geometry;
    const size=original.attributes.position.count;
    if(mesh.material.map){
      const full=original.index, reduced=[];
      for(let i=0;i<full.count;i+=24)for(let j=0;j<6;j++)reduced.push(full.array[i+j]);
      const small=new T.Uint32BufferAttribute(reduced,1);
      changes.push(moving=>original.setIndex(moving?small:full));
    }else if(size>10000){
      const small=cluster(original,size>100000?.67:size>40000?.052:.445);
      changes.push(moving=>mesh.geometry=moving?small:original);
    }
  });
  return moving=>{
    if(moving===prev)return;
    prev=moving;
    for(const update of changes)update(moving);
  };
}
