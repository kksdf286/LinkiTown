// R3 · original G 450 d exterior coachwork, in car-local metres: +Z is forward.
// Panel skins have real wheel openings and shaped, punched window apertures.
// Door and mirror groups retain their own axes; the car is not a scaled box.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const YBELT=1.267,XSIDE=.869,YSILL=.495,ZF=1.56,ZR=-1.33
const course=[[-.514,.458],[-.502,.525],[-.454,.642],[-.384,.765],[-.325,.832],[-.255,.865],[-.16,.881],[.16,.881],[.255,.865],[.325,.832],[.384,.765],[.454,.642],[.502,.525],[.514,.458]]
const vec=p=>new T.Vector3(...p)
const mix=(a,b,t)=>a+(b-a)*t

function outline(points,r,Shape=T.Shape){
  // Round in the physical panel plane rather than smoothing/rounding the full vehicle.
  const p=new Shape(),n=points.length
  const rows=points.map((a,i)=>{
    const b=points[(i+n-1)%n],c=points[(i+1)%n],lb=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-a[0],c[1]-a[1]),s=Math.min(r,lb*.42,lc*.42)
    return [[mix(a[0],b[0],s/lb),mix(a[1],b[1],s/lb)],a,[mix(a[0],c[0],s/lc),mix(a[1],c[1],s/lc)]]
  })
  p.moveTo(...rows[0][0])
  for(let i=0;i<n;i++){if(i)p.lineTo(...rows[i][0]);p.quadraticCurveTo(...rows[i][1],...rows[i][2])}
  p.closePath();return p
}
function pressed(points,holes=[],depth=.028,bevel=.004,round=.018,quality=2){
  const sh=outline(points,round)
  for(const h of holes)sh.holes.push(outline(h,round,T.Path))
  return new T.ExtrudeGeometry(sh,{depth,steps:1,curveSegments:quality,bevelEnabled:bevel>0,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel})
}
function flip(g){
  // Reflection changes winding but not the inverse-transpose normal; preserve outward faces.
  for(const a of Object.values(g.attributes))for(let i=0;i<a.count;i+=3)for(let j=0;j<a.itemSize;j++){
    const x=(i+1)*a.itemSize+j,y=x+a.itemSize,v=a.array[x];a.array[x]=a.array[y];a.array[y]=v
  }
  return g
}
function skin(g,side,xAtBelt,slope=0){
  g.applyMatrix4(new T.Matrix4().set(0,side*slope,side,side*(xAtBelt-YBELT*slope),0,1,0,0,1,0,0,0,0,0,0,1))
  return side>0?flip(g):g
}
function wind(g,zAtBelt,slope){
  return g.applyMatrix4(new T.Matrix4().set(1,0,0,0,0,1,0,0,0,slope,1,zAtBelt-YBELT*slope,0,0,0,1))
}
function box(x,y,z,w,h,d,r=0){
  return (r?new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.46,h*.46,d*.46)):new T.BoxGeometry(w,h,d)).translate(x,y,z)
}
function rod(a,b,r,n=5){
  const p=vec(a),q=vec(b),dir=q.clone().sub(p),mid=p.add(q).multiplyScalar(.5)
  const geom=new T.CylinderGeometry(r,r,dir.length(),n,1)
  return geom.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())).translate(mid.x,mid.y,mid.z)
}
function surface(rows,rev=false){
  const pos=[],uv=[],indices=[],n=rows[0].length
  rows.forEach((row,i)=>row.forEach((p,j)=>{pos.push(...p);uv.push(j/(n-1),i/(rows.length-1))}))
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<n-1;j++){
    const a=i*n+j,b=a+1,c=a+n+1,d=a+n
    if(rev)indices.push(a,c,b,a,d,c);else indices.push(a,b,c,a,c,d)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g
}
function heightAt(z){
  for(const center of [ZF,ZR]){
    const t=z-center
    if(t<course[0][0]||t>course.at(-1)[0])continue
    for(let i=1;i<course.length;i++)if(t<=course[i][0]){
      const a=course[i-1],b=course[i];return Math.max(YSILL,mix(a[1],b[1],(t-a[0])/(b[0]-a[0])))
    }
  }
  return YSILL
}
function aboveArch(a,b,y=YBELT){
  const zs=[a,...[ZF,ZR].flatMap(c=>course.map(k=>c+k[0])).filter(z=>z>a+.0001&&z<b-.0001).sort((x,y)=>x-y),b]
  return [...zs.map(z=>[z,heightAt(z)+.007]),[b,y],[a,y]]
}
const reduce=(poly,amt)=>{const u=poly.reduce((v,p)=>[v[0]+p[0]/poly.length,v[1]+p[1]/poly.length],[0,0]);return poly.map(([x,y])=>[x+Math.sign(u[0]-x)*amt,y+Math.sign(u[1]-y)*amt])}
const glassTaper=-.077

// Mid/near stamped panels use a continuous crown and shallow lower swage. A
// mathematically flat black side cannot catch the long garage strip light.
function stampedSide(s,a,b,fine=true){
  const stations=[a,a+.022,...(fine?[.12,.30,.52,.76,.9]:[.26,.55,.79]).map(t=>mix(a,b,t)),b-.022,b]
  for(const c of [ZF,ZR])for(const [dz] of course){const z=c+dz;if(z>a+.025&&z<b-.025)stations.push(z)}
  stations.sort((a,b)=>a-b)
  const levels=[[0,0],[.044,.004],[.12,.010],[.31,.015],[.341,.007],[.357,.006],[.40,.012],[.65,.014],[.86,.014],[.97,.007],[1,0]]
  return surface(stations.map(z=>{
    const t=(z-a)/(b-a),lo=heightAt(z)+.019,hi=YBELT-.010
    const soft=Math.min(1,t*15,(1-t)*15),longCrown=.005*Math.sin(Math.PI*t)
    return (fine?levels:levels.filter((_,i)=>[0,2,3,4,6,8,10].includes(i))).map(([v,h])=>[s*(XSIDE+.007+(h+longCrown)*soft),mix(lo,hi,v),z])
  }),s<0)
}
function caseCap(s){
  const p=[[-.076,-.042],[-.057,-.061],[.046,-.057],[.079,-.038],[.094,-.008],[.092,.018],[.071,.045],[.041,.060],[-.043,.061],[-.077,.045],[-.089,.023],[-.089,-.015],[-.076,-.042]]
  return surface([[1.225,.95],[1.241,1],[1.288,1],[1.351,.93],[1.389,.69],[1.411,.32],[1.417,.008]].map(([z,k])=>p.map(([x,y])=>[s*(1.001+x*k),1.485+y*k,z])),s<0)
}

// Uses a per-physical-part/per-material batch, not one draw per screw, seal or trim.
export function buildBody(root,m,detail='near'){
  if(!m.brushed)m={...m,brushed:m.metal}
  const near=detail==='near',far=detail==='far',mid=!far,quality=near?3:1
  const bins=new Map(),doors={},mirrors={}
  const blk=(x,y,z,w,h,d,r=0)=>box(x,y,z,w,h,d,far?0:r)
  function part(parent,name,pivot=[0,0,0],parentPivot=[0,0,0]){
    const g=new T.Group();g.name=name
    g.position.set(pivot[0]-parentPivot[0],pivot[1]-parentPivot[1],pivot[2]-parentPivot[2]);parent.add(g)
    bins.set(g,{o:pivot,mats:new Map()});return g
  }
  function add(obj,k,g){
    if(!m[k])throw new Error('G-Class vehicle body: missing material '+k)
    const {mats,o}=bins.get(obj)
    if(g.index){const x=g.toNonIndexed();g.dispose();g=x}
    g.clearGroups();g.translate(-o[0],-o[1],-o[2]);if(!mats.has(k))mats.set(k,[]);mats.get(k).push(g)
  }
  function shell(obj,k,s,outer,glassSlope,zys,holes=[],d=.027,bevel=.003,round=.025){
    if(far){
      const sh=outline(zys,Math.min(.018,round));for(const h of holes)sh.holes.push(outline(h,Math.min(.018,round),T.Path))
      const g=new T.ShapeGeometry(sh,1);const flat=g.toNonIndexed();g.dispose();add(obj,k,skin(flat,s,outer,glassSlope))
    }else add(obj,k,skin(pressed(zys,holes,d,bevel,round,quality),s,outer-d,glassSlope))
  }
  const coach=part(root,'coachwork-shell')
  // Rounded, crowned roof with separate rain gutters rather than an extruded cube.
  const roofLong=[[-2.028,.799,1.908],[-2.018,.816,1.923],[-1.962,.824,1.934],[-1.62,.825,1.939],[.54,.821,1.939],[.763,.818,1.934],[.838,.803,1.923],[.853,.786,1.907]]
  const roofArc=[[-1,-.018],[-.986,-.002],[-.95,.006],[-.79,.020],[-.42,.030],[0,.034],[.42,.030],[.79,.020],[.95,.006],[.986,-.002],[1,-.018]]
  // The five pressings are part of the roof's loft (no co-planar rods or glinting seams).
  const ribs=[-.66,-.33,0,.33,.66],baseU=roofArc.map(k=>k[0])
  const roofU=near?[...new Set([...baseU,...ribs.flatMap(u=>[u-.030,u-.014,u,u+.014,u+.030])])].sort((a,b)=>a-b):baseU
  const baseH=u=>{for(let i=1;i<roofArc.length;i++)if(u<=roofArc[i][0]){const a=roofArc[i-1],b=roofArc[i];return mix(a[1],b[1],(u-a[0])/(b[0]-a[0]))}return roofArc.at(-1)[1]}
  add(coach,'paint',surface(roofLong.map(([z,w,h],i)=>roofU.map(u=>{
    const press=near?.007*Math.max(0,...ribs.map(v=>1-Math.abs(u-v)/.031))*[0,0,.24,1,1,.24,0,0][i]:0
    return [w*u,h+baseH(u)+press,z]
  })),true))
  add(coach,'black',blk(0,1.892,-.58,1.55,.036,2.83,.012))
  // Bonnet presswork is a loft with two crest lines, a raised center and a folded perimeter.
  const hoodLong=[[1.056,.628,1.283],[1.083,.654,1.288],[1.17,.662,1.292],[1.52,.660,1.289],[2.04,.653,1.280],[2.24,.641,1.266],[2.313,.618,1.260],[2.331,.596,1.251]]
  const hoodArc=[[-1,-.019],[-.993,-.008],[-.965,.005],[-.84,.009],[-.76,.012],[-.68,.032],[-.58,.039],[0,.047],[.58,.039],[.68,.032],[.76,.012],[.84,.009],[.965,.005],[.993,-.008],[1,-.019]]
  add(coach,'paint',surface(hoodLong.map(([z,w,h])=>hoodArc.map(([u,dy])=>[w*u,h+dy,z])),true))
  add(coach,'black',surface([[-.617,1.255,2.314],[0,1.29,2.331],[.617,1.255,2.314]].map(p=>[[p[0],p[1]-.014,p[2]],[p[0],p[1],p[2]]]),true))
  // Dark cowl recess, fascia cuts for the twin wipers, panel strip under the windshield.
  add(coach,'paint',blk(0,1.252,1.105,1.68,.076,.19,.025))
  if(mid)add(coach,'plastic',blk(0,1.290,1.110,1.38,.013,.078,.005))
  if(near)for(let i=-19;i<=19;i++)add(coach,'rubber',blk(i*.033,1.298,1.109,.004,.002,.045))

  // One continuous windshield, genuinely inset inside a pressured metal frame and rubber seal.
  const rake=-.402,windZ=1.105 // z(y), deliberately steep like the upright 463/W465 cab.
  const screenOutside=[[-.858,1.268],[.858,1.268],[.807,1.915],[-.807,1.915]]
  const screenHole=[[-.798,1.313],[.798,1.313],[.757,1.865],[-.757,1.865]]
  const screenGlass=reduce(screenHole,.013)
  add(coach,'paint',wind(pressed(screenOutside,[screenHole],.032,.002,.040,quality),windZ-.018,rake))
  add(coach,'rubber',wind(pressed(screenHole,[screenGlass],.012,.001,.033,quality),windZ+.003,rake))
  add(coach,'glass',wind(pressed(screenGlass,[],.006,.001,.029,quality),windZ+.002,rake))
  add(coach,'interior',wind(pressed(screenGlass,[],.005,0,.029,1),windZ-.065,rake))
  if(mid)for(const offset of [-.365,.325]){
    const foot=[offset,1.299,1.111],elbow=[offset+.105,1.346,1.090],tip=[offset+.39,1.393,1.070]
    add(coach,'plastic',rod(foot,elbow,.010,6));add(coach,'black',rod(elbow,tip,.009,6))
    add(coach,'rubber',rod([tip[0]-.45,1.333,1.097],tip,.0095,5))
    if(near)add(coach,'metal',rod([offset,1.295,1.111],[offset,1.304,1.110],.019,9))
  }

  for(const side of [-1,1]){
    const hand=side>0?'left':'right'
    // Body opening arch is a bevelled, angular-shouldered trapezoid, not a painted black disk.
    for(const c of [ZR,ZF]){
      const outer=course.map(([z,y])=>{
        const dz=.042*Math.sign(z)*Math.min(1,Math.abs(z)/.38)
        return [c+z+dz,y+.060*Math.min(1,(y-.425)/.20)]
      })
      const rows=course.map(([z,y],i)=>[
        [side*.757,y-.004,c+z],[side*.922,y-.004,c+z],
        [side*.956,y+.006,c+z],[side*.964,y+.017,c+z+.008*Math.sign(z)],
        [side*.952,outer[i][1]-.008,outer[i][0]],[side*.916,outer[i][1],outer[i][0]],
        [side*.856,outer[i][1]+.012,outer[i][0]+.017*Math.sign(z)]
      ])
      add(coach,'paint',surface(rows,side<0))
      // The inner wheel-house closes into the floor, well behind the tyre tread.
      add(coach,'rubber',surface(course.map(([z,y])=>[[side*.88,y-.008,c+z],[side*.58,y-.008,c+z]]),side>0))
      // Concave black backplate, tucked behind the full tread; no daylight through the wheel arch.
      const liner=course.map(([dz,y])=>[c+dz,y-.008])
      shell(coach,'rubber',side,.596,0,[[c-.514,.37],...liner,[c+.514,.37]],[],.018,0,.008)
    }
    for(const [a,b] of [[-2.008,-.918],[1.016,2.295]]){
      shell(coach,'paint',side,XSIDE,0,aboveArch(a,b),[],.061,.005,.021)
      if(mid)add(coach,'paint',stampedSide(side,a+.008,b-.008,near))
    }
    // Front wing has an inboard hood shutline and broad, nearly planar parking-light shoulders.
    const wingZ=[[1.030,.868,.635,1.277],[1.14,.875,.659,1.281],[1.65,.871,.662,1.273],[2.155,.864,.65,1.261],[2.295,.849,.619,1.249]]
    const wing=wingZ.map(([z,w,wi,y])=>[[side*(wi+.012),y-.007,z],[side*(wi+.019),y,z],[side*(w-.046),y,z],[side*(w-.009),y-.005,z],[side*w,y-.019,z]])
    add(coach,'paint',surface(wing,side>0))
    if(mid)add(coach,'rubber',surface(wingZ.map(([z,w,wi,y])=>[[side*(wi-.008),y-.020,z],[side*(wi+.016),y-.020,z]]),side>0))

    for(const [name,za,zb] of [['front',.051,1.006],['rear',-.907,.040]]){
      const hinge=name==='front'?.99:.04,pivot=[side*.862,.737,hinge]
      const door=part(root,'door-'+name+'-'+hand,pivot);doors[name+'-'+hand]=door
      door.userData.hingeAxis=[0,1,0];door.userData.openingSign=-side
      shell(door,'paint',side,XSIDE,0,aboveArch(za,zb,YBELT-.004),[],.048,.003,.026)
      if(mid)add(door,'paint',stampedSide(side,za+.008,zb-.008,near))
      const windowTop=name==='front'?.827:zb,outer=[[za,1.269],[zb,1.269],[windowTop,1.897],[za,1.897]]
      const hole=name==='front'?[[za+.05,1.303],[zb-.055,1.303],[windowTop-.039,1.847],[za+.05,1.847]]:
        [[za+.055,1.303],[zb-.047,1.303],[zb-.049,1.847],[za+.055,1.847]]
      const pane=reduce(hole,near?.014:.010)
      shell(door,'paint',side,XSIDE,glassTaper,outer,[hole],.040,.003,.039)
      shell(door,'rubber',side,XSIDE-.002,glassTaper,hole,[pane],.011,.001,.032)
      shell(door,'glass',side,XSIDE-.010,glassTaper,pane,[],.007,.001,.030)
      shell(door,'interior',side,XSIDE-.038,glassTaper,pane,[],.003,0,.030)
      // Horizontal protective belt is relieved around the mechanical pull handle, as on the G.
      const hZ=za+.150,waist=1.087,gap=.110
      for(const [a,b] of [[za+.018,hZ-gap],[hZ+gap,zb-.035]])if(b>a+.035){
        add(door,'plastic',blk(side*.883,waist,(a+b)/2,.028,.041,b-a,.006))
        if(mid)add(door,'metal',blk(side*.898,waist+.013,(a+b)/2,.004,.005,b-a-.009,.001))
      }
      if(mid){
        for(const z of [hZ-.065,hZ+.065])add(door,'black',blk(side*.891,waist,z,.046,.035,.028,.009))
        add(door,'plastic',blk(side*.914,waist,hZ,.027,.038,.163,.012))
        // Concealed silver button and exposed body-colour hinge leaves with a real barrel.
        if(near){
          add(door,'brushed',blk(side*.9245,waist+.007,hZ-.007,.003,.006,.087,.001))
          add(door,'metal',rod([side*.925,waist,hZ+.050],[side*.930,waist,hZ+.050],.010,10))
          add(door,'rubber',blk(side*.9305,waist,hZ+.050,.001,.013,.002))
        }
        for(const y of [.686,1.141]){
          const z=zb-.032
          add(door,'paint',blk(side*.881,y,z-.015,.027,.056,.059,.006))
          add(door,'plastic',rod([side*.900,y-.029,z+.013],[side*.900,y+.030,z+.013],.012,8))
          if(near)add(door,'brushed',rod([side*.900,y+.026,z+.013],[side*.900,y+.032,z+.013],.0123,8))
          if(near)for(const v of [-.014,.014])add(door,'plastic',rod([side*.895,y+v,z-.027],[side*.898,y+v,z-.027],.0044,6))
        }
      }
      if(name==='front'){
        const mp=[side*.875,1.440,1.026],mirror=part(door,'mirror-'+hand,mp,pivot);mirrors[hand]=mirror
        mirror.userData.hingeAxis=[0,1,0]
        shell(mirror,'plastic',side,.917,0,[[.976,1.315],[1.136,1.321],[1.235,1.427],[1.211,1.461],[1.051,1.421]],[],.065,.005,.022)
        add(mirror,'plastic',rod([side*.904,1.392,1.141],[side*.989,1.465,1.294],.027,far?5:9))
        // Tapered cap and inset, aft-facing mirror lens. No rectangular case or
        // separated see-through mast; the triangular mount keys into the cowl.
        add(mirror,'paint',caseCap(side))
        add(mirror,'rubber',blk(side*1.002,1.486,1.227,.172,.104,.013,.006))
        add(mirror,'chrome',blk(side*1.003,1.486,1.217,.151,.084,.007,.003))
      }
    }
    // Fixed rear cargo glazing and D-pillar; the rear center is kept clear for the tailgate.
    const cargoOuter=[[-2.005,1.245],[-.916,1.245],[-.916,1.901],[-1.997,1.901]]
    const cargoHole=[[-1.934,1.302],[-.964,1.302],[-.967,1.843],[-1.925,1.843]],cargoPane=reduce(cargoHole,.014)
    shell(coach,'paint',side,XSIDE,glassTaper,cargoOuter,[cargoHole],.049,.004,.048)
    shell(coach,'rubber',side,XSIDE-.002,glassTaper,cargoHole,[cargoPane],.012,.001,.039)
    shell(coach,'glass',side,XSIDE-.008,glassTaper,cargoPane,[],.006,.001,.039)
    shell(coach,'interior',side,XSIDE-.043,glassTaper,cargoPane,[],.006,0,.035)
    for(const [za,zb] of [[-1.999,-.928],[1.035,2.261]]){
      add(coach,'plastic',blk(side*.882,1.087,(za+zb)/2,.025,.041,zb-za,.006))
      if(mid)add(coach,'metal',blk(side*.895,1.099,(za+zb)/2,.004,.005,zb-za-.018,.001))
    }
    // Separate outer extruded roof rain channel and turned-under rocker pinch weld.
    add(coach,'black',rod([side*.824,1.918,-1.985],[side*.819,1.917,.814],far?.012:.015,far?4:6))
    if(near)add(coach,'metal',rod([side*.833,1.919,-1.971],[side*.828,1.919,.800],.003,4))
    add(coach,'plastic',blk(side*.849,.492,.096,.050,.046,1.88,.009))
  }
  // A thin underfloor closes the light leaks below the waist; vehicle-wheels owns the visible ladder chassis.
  add(coach,'interior',blk(0,.492,.010,1.38,.041,3.66,.014))
  // At street scale only a closed outline is read: draw a single batch per material,
  // not four sets of invisible hinges. R4 can force the articulated near/mid level while opening.
  if(far){
    const dst=bins.get(coach).mats
    for(const [obj,{o,mats}] of bins)if(obj!==coach){for(const [key,gs] of mats){
      if(!dst.has(key))dst.set(key,[]);for(const g of gs)dst.get(key).push(g.translate(...o))
    }mats.clear();obj.userData.closedFarProxy=true}
  }
  for(const [obj,{mats}] of bins)for(const [key,gs] of mats){
    const geo=mergeGeometries(gs,false);for(const g of gs)g.dispose()
    const mesh=new T.Mesh(geo,m[key]);mesh.name=obj.name+'-'+key;obj.add(mesh)
  }
  return {coach,doors,mirrors}
}
