// Bake the fixed parts of each miniature into one geometry. Limbs and weapons retain their own pivots.
export function sculpture(T){
  const vertices=[],colors=[],temp=new T.Object3D(),v=new T.Vector3(),color=new T.Color();
  function add(geometry,shade,xyz,scale=[1,1,1],angles=[0,0,0]){
    temp.position.set(...xyz);temp.scale.set(...scale);temp.rotation.set(...angles);temp.updateMatrix();
    const pos=geometry.getAttribute('position'),idx=geometry.getIndex();
    color.set(shade);
    for(let k=0;k<(idx?idx.count:pos.count);k++){
      const index=idx?idx.getX(k):k;
      v.fromBufferAttribute(pos,index).applyMatrix4(temp.matrix);vertices.push(v.x,v.y,v.z);
      colors.push(color.r,color.g,color.b);
    }
    geometry.dispose();
  }
  function finish(){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.computeVertexNormals();
    return geometry;
  }
  return {
    box:(color,pos,size,turn)=>add(new T.BoxGeometry(1,1,1),color,pos,size,turn),
    oval:(color,pos,size,turn)=>add(new T.SphereGeometry(1,8,6),color,pos,size,turn),
    tube:(color,pos,bottom,top,height,turn,sides=8)=>add(new T.CylinderGeometry(top,bottom,height,sides),color,pos,[1,1,1],turn),
    spike:(color,pos,r,height,turn,sides=6)=>add(new T.ConeGeometry(r,height,sides),color,pos,[1,1,1],turn),
    face(points,shade){
      color.set(shade);
      for(let i=1;i<points.length-1;i++)for(const p of [points[0],points[i],points[i+1]]){
        vertices.push(...p);colors.push(color.r,color.g,color.b);
      }
    },finish
  };
}
