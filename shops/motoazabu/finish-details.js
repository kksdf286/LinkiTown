// R10 architectural finishes. These are millimetre finish layers and
// shadow/reveal trims only: original structural solids, doors, rest anchors,
// furniture arrangement, floor elevations and public API remain untouched.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {bake,makeSurfaces} from './night.js'

export const UPPER_FINISH_Y=3.3022
const ARC_R=(2.8**2+1.15**2)/2.3, ARC_CENTER=2.15-ARC_R
// No overlapped regions: exclude the west bathroom, the stairs, the central
// double-height void, the tatami room and exterior court. The visible bow
// floor uses the actual wall curve minus 160 mm, not a protruding rectangle.
export const UPPER_FLOORS=Object.freeze([
  [-5.45,-2.19,-2.58,.855,'west'],
  [-5.45,-4.00,-5.45,-2.58,'landing'],
  [-4.00,3.32,-4.089,-2.704,'hall'],
  [-2.19,3.32,-2.704,-2.552,'hall'],
  [.166,.397,-2.552,.43,'hall'],
  [.166,3.32,.43,.855,'hall'],
  [3.32,3.799,-5.45,-2.30,'hall'],
  [3.32,7.248,-2.30,.855,'bay'],
  [1.89,7.248,.855,1.0,'bay'],
])
export function bowFloorZ(x){return ARC_CENTER+Math.sqrt(Math.max(0,ARC_R**2-(x-4.6)**2))-.164}
export function createHouseFinish(ctx,settings){
 const {root}=ctx,finish=new T.Group();finish.name='R10-architectural-finish';root.add(finish)
 const materials=makeSurfaces(ctx.weather,settings,ctx.lighting),bins=new Map(),color=new T.Color()
 // Geometry-local orientation on wall feet and floorboards, preserved when
 // merged into two draw batches. No raycast targets are registered here.
 let seed=204729
 function random(){return ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
 function emit(g,kind,tint){
  const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),rgb=new Float32Array(p.count*3)
  color.set(tint)
  const a=random()*.85,b=random()*.85
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=Math.abs(n.getY(i)),k=Math.abs(n.getX(i))
   uv[2*i]=(f>.6?x:k>.7?z:x)*.59+a
   uv[2*i+1]=(f>.6?z:y)*.59+b
   color.toArray(rgb,i*3)
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(rgb,3));bake(g,kind)
  const h=g.index?g.toNonIndexed():g;if(h!==g)g.dispose()
  const old=bins.get(kind)??[];old.push(h);bins.set(kind,old)
 }
 const floorTones=[0xc6ac8d,0xcab18f,0xcbb28e,0xc5a98a,0xcfb99a]
 function panel(a,b,c,d,tint,y=UPPER_FINISH_Y){
  if(b-a<.015||d-c<.015)return
  // Tiny 1.2 mm visual joint between wide white-oak boards. Actual floor
  // remains the existing structural deck at y=3.30.
  const p=new T.PlaneGeometry(b-a-.0012,d-c-.0012).rotateX(-Math.PI/2).translate((a+b)/2,y,(c+d)/2)
  emit(p,'wood',tint)
 }
 for(const [a,b,c,d] of UPPER_FLOORS){
  // Sub-finish continuous dark oak backing keeps the exposed hairline
  // joint from flashing pale concrete through at oblique camera angles.
  emit(new T.PlaneGeometry(b-a,d-c).rotateX(-Math.PI/2).translate((a+b)/2,UPPER_FINISH_Y-.0009,(c+d)/2),'wood',0x957d62)
  const rows=Math.max(1,Math.round((d-c)/.183))
  for(let j=0;j<rows;j++){
   const p=c+(d-c)*j/rows,q=c+(d-c)*(j+1)/rows;let x=a,first=true
   while(x<b-.018){const e=Math.min(b,x+(first?.31+random()*1.19:1.3+random()*1.19));panel(x,e,p,q,floorTones[Math.floor(random()*floorTones.length)]);first=false;x=e}
  }
 }
 // Curved bow floor follows 7.5cm sections; no overhang past glass/partition.
 const divisions=72
 for(let i=0;i<divisions;i++){
   const a=1.89+(7.248-1.89)*i/divisions,b=1.89+(7.248-1.89)*(i+1)/divisions
   const d0=bowFloorZ(a),d1=bowFloorZ(b)
   if(Math.min(d0,d1)<=1.002)continue
   const p=new T.BufferGeometry(),pos=[a,UPPER_FINISH_Y,1,b,UPPER_FINISH_Y,d1,b,UPPER_FINISH_Y,1,a,UPPER_FINISH_Y,1,a,UPPER_FINISH_Y,d0,b,UPPER_FINISH_Y,d1]
   p.setAttribute('position',new T.Float32BufferAttribute(pos,3));p.computeVertexNormals();emit(p,'wood',floorTones[Math.floor(i/4)%floorTones.length])
 }
 // Narrow baseboard/chamfer sweep within the existing finishes, not the
 // doorway apertures. Tiny recessed edge uses neutral shadow rather than
 // black bars. The baseboard coordinates terminate at wall returns.
 const trim=0xa98b6a,groove=0x65574a
 function baseX(x,a,b,y=UPPER_FINISH_Y){
  if(b-a<.05)return
  emit(new T.BoxGeometry(.026,.063,b-a).translate(x,y+.0315,(a+b)/2),'wood',trim)
  emit(new T.BoxGeometry(.018,.007,b-a).translate(x,y+.069,(a+b)/2),'wood',0xc3aa8c)
  emit(new T.BoxGeometry(.028,.004,b-a).translate(x,y+.005,(a+b)/2),'solid',groove)
 }
 function baseZ(z,a,b,y=UPPER_FINISH_Y){
  if(b-a<.05)return
  emit(new T.BoxGeometry(b-a,.063,.026).translate((a+b)/2,y+.0315,z),'wood',trim)
  emit(new T.BoxGeometry(b-a,.007,.018).translate((a+b)/2,y+.069,z),'wood',0xc3aa8c)
  emit(new T.BoxGeometry(b-a,.004,.028).translate((a+b)/2,y+.005,z),'solid',groove)
 }
 // West bedroom: three walls, do not cross the opening in its south wall.
 baseX(-5.438,-2.565,.845);baseX(-2.207,-2.565,.845);baseZ(.842,-5.425,-2.212)
 baseZ(-2.565,-5.425,-3.582);baseZ(-2.565,-2.468,-2.21)
 // Bay bedroom: the rounded arch and shoji room stay clear.
 baseX(7.242,-2.149,.832);baseX(4.614,-2.15,-1.928);baseX(4.614,-.644,.467)
 baseZ(-2.161,4.616,7.238)
 // North circulation; interrupted door reveals, not full threshold beams.
 baseZ(-5.438,-5.42,-4.04);baseZ(-5.438,1.43,3.30)
 baseX(3.787,-5.435,-4.999)
 // Assemble 2 or 3 finish batches; no physical solids and no interaction IDs.
 for(const [kind,geos] of bins){const g=mergeGeometries(geos,false);geos.forEach(p=>p.dispose());const m=new T.Mesh(g,materials(kind));m.name='R10-finish-'+kind;finish.add(m);ctx.lighting?.markShadow?.(m,{cast:false,receive:true})}
 return finish
}

// Soft practical light only on its actual receiving surface. This shared
// radial texture creates no additional lights/render loops and stays inside
// the room. The caller controls visibility with the existing lamp switch.
const spillByRoot=new WeakMap()
export function createPracticalSpill(ctx,name,x,y,z,w,h,wall=false){
 let map=spillByRoot.get(ctx.root)
 if(!map){
   const n=48,pixels=new Uint8Array(n*n*4)
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const u=(i+.5-n/2)/(n/2),v=(j+.5-n/2)/(n/2),r=u*u+v*v
     const alpha=Math.max(0,(Math.exp(-4*r)-Math.exp(-4))/(1-Math.exp(-4)))
     pixels.set([255,190,106,Math.round(255*alpha)],4*(j*n+i))
   }
   map=new T.DataTexture(pixels,n,n);map.name='motoazabu-practical-warm-spill';map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
   spillByRoot.set(ctx.root,map);ctx.onDispose?.(()=>map.dispose())
 }
 const mat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:wall?.17:.23,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
 const plane=new T.Mesh(new T.PlaneGeometry(w,h),mat);plane.name='R10-practical-'+name;plane.position.set(x,y,z);if(!wall)plane.rotation.x=-Math.PI/2
 ctx.root.add(plane);ctx.lighting?.markShadow?.(plane,{cast:false,receive:false,dynamic:true})
 return {mesh:plane,set(on){plane.visible=!!on}}
}
