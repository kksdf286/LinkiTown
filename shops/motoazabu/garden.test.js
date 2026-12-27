import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {mountShop,SIDEWALK} from '../../src/city/shop.js'
import {createMemoryBackend,createStorage} from '../../src/runtime/storage/index.js'
import meta from './shop.json' with {type:'json'}
import {createShop} from './index.js'
import {GARDEN_SEATS,isGardenOutdoor,isRoofOutdoor} from './garden.js'
import {CANOPY,SKY,gardenRainPoint,roofRainPoint} from './garden-weather.js'
function fixture(t){
 const sky={daylight:0,rain:.85,wetness:.8},foot=new T.Vector3(),cam=new T.PerspectiveCamera(66,1,.035,80),messages=[],targets=new Map()
 const shop=mountShop(meta,ctx=>createShop({...ctx,get resting(){return ctx.resting},interact(m,f,r){targets.set(m.name,m);ctx.interact(m,f,r)}}),s=>messages.push(s),{},undefined,{weather:sky,storage:createStorage({backend:createMemoryBackend()})})
 t.after(()=>shop.dispose());let x=8.9,y=.068,z=-.02,seconds=0
 function step(n=1){for(let i=0;i<n;i++){foot.set(x,y+SIDEWALK,z);cam.position.copy(shop.restView?.eye??foot.clone().add(new T.Vector3(0,1.55,0)));cam.updateMatrixWorld(true);shop.update(seconds+=.05,.05,foot,false,cam)}shop.root.updateMatrixWorld(true)}
 const seed=(a,b,c)=>{x=a;y=b;z=c;step(2)}
 const get=n=>targets.get(n)??shop.root.getObjectByName(n)
 const click=(n,off=[0,0,0])=>{const m=get(n);assert.ok(m,'missing '+n);cam.position.copy(shop.restView?.eye??foot.clone().add(new T.Vector3(0,1.55,0)));cam.lookAt(new T.Box3().setFromObject(m).getCenter(new T.Vector3()).add(new T.Vector3(...off)));cam.updateMatrixWorld(true);const hit=shop.pick(cam);assert.equal(hit?.obj?.children?.[0]?.name,n,'real target '+n);hit.use();step(3)}
 const pose=()=>shop.restView
 return {sky,shop,step,seed,click,get,pose,messages,foot}
}
test('R9 three independent real outdoor seats, one carried coffee identity between outside coasters, Q recovery',t=>{
 const f=fixture(t)
 for(const d of GARDEN_SEATS){f.seed(...d.approach);const before=f.foot.clone();f.click('r9-seat-'+d.id,[.14,0,.10]);assert.ok(f.pose(),'real rest '+d.id);assert.ok(f.pose().eye.distanceTo(new T.Vector3(d.eye[0],d.eye[1]+SIDEWALK,d.eye[2]))<1e-4);assert.ok(f.foot.equals(before));f.shop.stand();f.step();assert.ok(!f.pose()&&f.foot.equals(before))}
 f.seed(3.75,.081,-4.17);f.click('r6-mug');f.step(18);f.click('r6-gooseneck-kettle');f.step(75);f.click('r6-mug');const coffee=f.shop.heldItem;assert.ok(coffee?.id==='r6-coffee')
 f.seed(9.15,.068,-.04);f.click('r9-seat-engawa');f.click('drink-spot-courtyard');assert.ok(!f.shop.heldItem&&coffee.tableModel.visible);f.click('drink-spot-courtyard');assert.equal(f.shop.heldItem,coffee);coffee.use();f.step(20);f.shop.stand()
 for(const d of GARDEN_SEATS.slice(1)){
   f.seed(...d.approach);f.click('r9-seat-'+d.id);f.click('drink-spot-roof');assert.ok(!f.shop.heldItem&&coffee.tableModel.visible);f.click('drink-spot-roof');assert.equal(f.shop.heldItem,coffee);assert.equal(coffee.tableModel.visible,false);coffee.use();f.step(20);f.shop.stand()
 }
 f.seed(4.4,.081,-4.13);f.click('r6-wash-saucer');f.step(25);assert.equal(f.shop.heldItem,null)
})
test('R9 weather local precipitation strictly in exposed garden, under-roof no rain, wet after, dry daylight',t=>{
 const f=fixture(t),g=f.get('r9-clipped-rain').geometry,p=g.attributes.position
 assert.ok(p.count===740)
 for(let j=0;j<p.count;j++){const [x,y,z]=[p.getX(j),p.getY(j),p.getZ(j)];if(y<1)assert.ok(gardenRainPoint(x,z),'courtyard leak');else assert.ok(y>=6.57&&roofRainPoint(x,z),'roof leak')}
 assert.ok(isGardenOutdoor(new T.Vector3(10.2,.07,-1.2)));assert.ok(!isGardenOutdoor(new T.Vector3(10.2,.07,-4.10)));assert.ok(!isGardenOutdoor(new T.Vector3(14.8,.07,-1.2)))
 assert.ok(isRoofOutdoor(new T.Vector3(4.8,6.54,.82)));assert.ok(!isRoofOutdoor(new T.Vector3(-1.5,6.54,-4.8)));assert.ok(!isRoofOutdoor(new T.Vector3(4.8,3.30,.82)))
 f.seed(10.12,.067,-.95);assert.equal(f.shop.rainIsolation,0);f.seed(10.12,.067,-4.36);assert.ok(f.shop.rainIsolation>.25);f.seed(5.1,6.54,.65);assert.equal(f.shop.rainIsolation,0);f.seed(-2,6.54,-4.75);assert.ok(f.shop.rainIsolation>.05)
 f.sky.rain=0;f.sky.wetness=.85;f.step();assert.ok(!f.get('r9-clipped-rain').visible&&f.get('r9-wet-surfaces').visible);assert.equal(f.get('r9-chain-water').visible,false)
 f.sky.daylight=1;f.sky.wetness=.0;f.step();assert.ok(!f.get('r9-wet-surfaces').visible&&!f.get('r9-rain-impact').visible)
})
test('R9 private roof glass rail continuous collision, west stair exit and east passage stay open, same tree silhouette at distance',t=>{
 const f=fixture(t),c=f.shop.cuboids,blocked=(x,y,z,r=.18)=>c.some(({bounds:b})=>x+r>b.min.x&&x-r<b.max.x&&z+r>b.min.z&&z-r<b.max.z&&y+.40<b.max.y&&y+1.55>b.min.y)
 for(let i=0;i<20;i++){const x=SKY.x0+(SKY.x1-SKY.x0)*i/19,z=SKY.z0+(SKY.z1-SKY.z0)*i/19;assert.ok(blocked(x,6.56,SKY.z0));assert.ok(blocked(x,6.56,SKY.z1));assert.ok(blocked(SKY.x0,6.56,z));assert.ok(blocked(SKY.x1,6.56,z))}
 assert.ok(!blocked(-4.19,6.55,-4.8),'free west stair exit');assert.ok(!blocked(3.77,6.55,-1.66),'walk east of skylight');assert.ok(!blocked(5.06,6.55,-2.71),'walk down roof terrace');assert.ok(blocked(-5.54,6.55,-.6),'edge rail')
 const tree=f.get('r9-maple'),near=f.get('r9-maple-near-palms'),far=f.get('r9-maple-far-palms'),count=m=>m.geometry.attributes.position.count/3
 assert.ok(tree.isLOD&&tree.levels[1].distance===30);assert.ok(count(near)>4000&&count(near)<55000&&count(far)<count(near)*.5)
 const b=new T.Box3().setFromObject(near);assert.ok(b.min.x>8.7&&b.max.x<12.4&&b.min.z>-3.4&&b.max.z<1.3)
 t.diagnostic('palms '+count(near)+' near triangles, '+count(far)+' far triangles; registered physical volumes '+c.length)
})
