import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// A fresh kit per scene, so disposal never invalidates another scene's resources.
export function makeKit(){
  const materials=new Map(),geometries=new Map();
  function shared(key,create){
    if(!geometries.has(key))geometries.set(key,create());
    return geometries.get(key);
  }
  function mat(color,extra={}){return new T.MeshStandardMaterial({color,roughness:.54,...extra});}
  function mesh(parent,geometry,color,x=0,y=0,z=0){
    if(!color?.isMaterial&&!Array.isArray(color)){
      if(!materials.has(color))materials.set(color,mat(color));
      color=materials.get(color);
    }
    const node=new T.Mesh(geometry,color);
    node.position.set(x,y,z);
    node.castShadow=node.receiveShadow=true;
    parent.add(node);
    return node;
  }
  function group(parent,x=0,y=0,z=0){
    const node=new T.Group();
    node.position.set(x,y,z);
    parent.add(node);
    return node;
  }
  function box(parent,color,w,h,d,x,y,z,bevel=.035){
    const geo=shared(['b',w,h,d,bevel].join(),()=>bevel?new RoundedBoxGeometry(w,h,d,2,bevel):new T.BoxGeometry(w,h,d));
    return mesh(parent,geo,color,x,y,z);
  }
  function cyl(parent,color,top,bottom,height,x,y,z,segments=36){
    const geo=shared(['c',top,bottom,height,segments].join(),()=>new T.CylinderGeometry(top,bottom,height,segments));
    return mesh(parent,geo,color,x,y,z);
  }
  function ball(parent,color,r,x,y,z){
    return mesh(parent,shared('s'+r,()=>new T.SphereGeometry(r,r>.4?48:20,r>.4?32:14)),color,x,y,z);
  }
  function rod(parent,color,r,a,b){
    const start=new T.Vector3(...a),end=new T.Vector3(...b),delta=end.clone().sub(start);
    const o=cyl(parent,color,r,r,delta.length(),...start.lerp(end,.5).toArray(),16);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
    return o;
  }
  function ring(parent,color,r,tube,x,y,z){
    return mesh(parent,shared('r'+r+','+tube,()=>new T.TorusGeometry(r,tube,10,72)),color,x,y,z);
  }
  return {group,mesh,mat,box,cyl,ball,rod,ring};
}
