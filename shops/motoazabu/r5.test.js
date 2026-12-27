import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createShop} from './index.js'
import {createHomeCarry} from './carry.js'
import {mountShop,SIDEWALK} from '../../src/city/shop.js'
import {createStorage,createMemoryBackend} from '../../src/runtime/storage/index.js'
import meta from './shop.json' with {type:'json'}
const io=()=>new Promise(r=>setTimeout(r,0))
function fixture(t){
 const lines=[],targets=new Map(),feet=new T.Vector3(),camera=new T.PerspectiveCamera(66,1,.035,100)
 const shop=mountShop(meta,ctx=>createShop({...ctx,get resting(){return ctx.resting},interact(m,f,r){ctx.interact(m,f,r);if(m.name)targets.set(m.name,m)}}),s=>lines.push(s),{},undefined,{storage:createStorage({backend:createMemoryBackend()})})
 t.after(()=>shop.dispose())
 let x=0,y=.07,z=1.6,time=0
 const frame=(dt=.05)=>{
   feet.set(x,y+SIDEWALK,z);camera.position.copy(shop.restView?.eye??new T.Vector3(x,y+1.575+SIDEWALK,z));camera.updateMatrixWorld(true)
   shop.update(time+=dt,dt,feet,false,camera);shop.root.updateMatrixWorld(true)
 }
 const step=(n=1)=>{for(let i=0;i<n;i++)frame()}
 const seed=(X,Z,Y=.07)=>{x=X;z=Z;y=Y;step(2)}
 const obj=n=>{if(targets.has(n))return targets.get(n);let mesh=null;shop.root.traverse(o=>{if(!mesh&&o.isMesh&&o.name===n)mesh=o});return mesh??shop.root.getObjectByName(n)}
 const pick=(n,trigger=true,offset=[0,0,0])=>{
   const m=obj(n);assert.ok(m,'target missing '+n)
   camera.position.copy(shop.restView?.eye??new T.Vector3(x,y+1.575+SIDEWALK,z))
   camera.lookAt(new T.Box3().setFromObject(m).getCenter(new T.Vector3()).add(new T.Vector3(...offset)));camera.updateMatrixWorld(true)
   const hit=shop.pick(camera);if(hit?.obj?.children?.[0]===m){if(trigger)hit.use();return true}
   return false
 }
 const click=(n,o)=>assert.ok(pick(n,true,o),'raycast '+n)
 return {shop,seed,step,click,pick,obj,lines,feet,camera}
}
test('R5 real recessed automatic entry, two-side lock, sensor, threshold anti-pinch and upstairs release',async t=>{
 const f=fixture(t);await io()
 f.seed(0,1.60);f.step(65);assert.equal(f.shop.accessible(0,-.57),false,'unoccupied door closed')
 assert.ok(f.shop.accessible(0,.1),'central main portal remains accessible')
 f.seed(0,.35);f.step(65);assert.ok(f.shop.accessible(0,-.57),'approach opens')
 assert.ok(f.obj('entry-slide-right').position.x>1.25)
 assert.ok(f.obj('entry-warm-floor-pool').material.opacity>.2)
 f.seed(0,-.57);f.step(65);assert.ok(f.shop.accessible(0,-.57),'occupancy protects crossing')
 f.seed(.1,-2.0);f.step(65);assert.equal(f.shop.accessible(0,-.57),false,'closes behind')
 f.seed(0,.35);f.step(65);f.click('entry-lock-reader-outside');f.step(65)
 assert.ok(f.lines.some(s=>s.includes('已锁')))
 f.seed(0,1.7);f.step(60);f.seed(0,.35);f.step(65);assert.equal(f.shop.accessible(0,-.57),false,'locked entry does not auto-open from outside')
 f.click('entry-lock-reader-outside');f.step(65);assert.ok(f.shop.accessible(0,-.57))
 f.seed(0,1.7);f.click('entry-doorbell');assert.ok(f.lines.some(s=>s.includes('门铃')))
 f.seed(0,-.57,3.30);f.step(40);assert.ok(f.shop.accessible(0,-.57),'two-dimensional door bars clear on upper storey')
})
test('R5 actual shoe cabinet, bench, footwear and umbrella share safe physical targets',async t=>{
 const f=fixture(t);await io();f.seed(-.80,-1.37)
 f.click('shoe-cabinet-pull-1');f.step(35)
 assert.ok(Math.abs(f.obj('shoe-cabinet-sliding-1').position.z)<.12,'actual sliding cabinet panel opens')
 f.click('shoe-cabinet-pull-1');f.step(40)
 assert.ok(f.obj('shoe-cabinet-sliding-1').position.z>.11)
 f.seed(-.81,-.86);f.click('shoe-bench-cushion');f.step(3);assert.ok(f.shop.restView)
 f.click('entry-shoe-tray');f.step(2);assert.ok(f.obj('entry-outdoor-shoes').visible&&!f.obj('entry-house-slippers').visible)
 f.click('entry-shoe-tray');f.step(2);assert.ok(!f.obj('entry-outdoor-shoes').visible)
 f.shop.stand();f.step(2)
 f.seed(.77,-.94);f.click('umbrella-bent-grip');f.step(2);assert.equal(f.shop.heldItem?.id,'entry-umbrella')
 f.click('umbrella-drip-tray');f.step(2);assert.equal(f.shop.heldItem,null)
})
test('R5 each actual sofa cushion and armchair, independently seated and same physical foot when standing',async t=>{
 const f=fixture(t);await io()
 for(const [n,x,z] of [['lounge-sofa-seat-1',2.71,-.56],['lounge-sofa-seat-2',3.53,-.68],['lounge-sofa-seat-3',5.11,-.55],['lounge-armchair-seat',2.75,-2.55]]){
   f.seed(x,z);const before=f.feet.clone();f.click(n);f.step(2);assert.ok(f.shop.restView,n)
   assert.ok(f.feet.distanceTo(before)<1e-7);f.shop.stand();f.step(2);assert.equal(f.shop.restView,null)
 }
})
test('R5 actual take/book pages forward/back/close/return, use seated view, curtain and lamps remain independent',async t=>{
 const f=fixture(t);await io();f.seed(5.11,-.55)
 f.click('lounge-sofa-seat-3');f.step(2)
 f.click('book-cover-living-house');f.step(2);assert.equal(f.shop.heldItem?.id,'book-living-house')
 f.shop.heldItem.use();f.step(3);assert.ok(f.obj('book-open-living-house').visible)
 f.click('book-right-living-house');f.step(2);assert.ok(f.obj('book-page-spread-living-house-1').visible)
 f.click('book-left-living-house');f.step(2);assert.ok(f.obj('book-page-spread-living-house-0').visible)
 f.click('book-close-living-house');f.step(3);assert.ok(!f.obj('book-open-living-house').visible)
 f.click('book-return-living-house');f.step(2);assert.equal(f.shop.heldItem,null)
 assert.ok(f.obj('book-home-living-house').visible)
 f.shop.stand();f.step(2)
 f.seed(2.13,-.28);f.click('living-curtain-pull-0');f.step(40)
 assert.ok(f.obj('Lcurtain0').scale.x<.3)
 f.click('living-curtain-pull-0');f.step(40);assert.ok(f.obj('Lcurtain0').scale.x>.9)
 f.click('客厅落地灯-switch');f.step(4);assert.equal(f.obj('客厅落地灯-local-warm-pool').visible,false)
 f.seed(6.16,-.36);f.click('边桌阅读灯-switch');f.step(4);assert.equal(f.obj('边桌阅读灯-local-warm-pool').visible,false)
})
test('R5/R6/R7 carry exact identity and single ownership, a drink cannot duplicate at two visible coasters',t=>{
 let carry,drink,task
 const camera=new T.PerspectiveCamera(66,1,.035,100)
 const shop=mountShop(meta,ctx=>{
   carry=createHomeCarry(ctx)
   carry.createDrinkSpot({id:'a',x:2,y:.4,z:-1});carry.createDrinkSpot({id:'b',x:3,y:.4,z:-1})
   const model=new T.Group(),tableModel=new T.Group()
   tableModel.add(new T.Mesh(new T.CylinderGeometry(.04,.04,.10),new T.MeshBasicMaterial({color:0x887b64})))
   drink={id:'example-drink',kind:'drink',title:'茶',label:'喝茶',model,tableModel,use(){carry.release(this)}}
   task={id:'tool',kind:'tool',model:new T.Group(),label:'壶',use(){carry.release(this)}}
   return {get heldItem(){return carry.heldItem}}
 },()=>{}, {},undefined,{storage:createStorage({backend:createMemoryBackend()})})
 t.after(()=>shop.dispose())
 assert.ok(carry.take(drink));assert.equal(carry.status(drink),'held');assert.equal(carry.take(task),false)
 const click=(id)=>{
  const m=carry.getSpot(id).mesh
  camera.position.set(m.position.x,1.57+SIDEWALK,-.35);camera.lookAt(new T.Box3().setFromObject(m).getCenter(new T.Vector3()));camera.updateMatrixWorld(true)
  shop.update(1,.05,new T.Vector3(camera.position.x,.06+SIDEWALK,-.35),false,camera);shop.root.updateMatrixWorld(true)
  const hit=shop.pick(camera);assert.equal(hit?.obj?.children[0],m);hit.use()
 }
 click('a');assert.equal(carry.status(drink),'placed');assert.equal(carry.take(drink),false)
 assert.ok(carry.take(task));click('b');assert.equal(carry.current,task);carry.release(task)
 click('a');assert.equal(carry.current,drink);assert.equal(carry.getSpot('a').item,null)
 click('b');assert.equal(carry.getSpot('b').item,drink);assert.equal(carry.getSpot('a').item,null)
 click('b');drink.use();assert.equal(carry.current,null);assert.equal(carry.status(drink),'free')
})

// Integration: exercise the actual single mounted shop, not isolated mock carry.
// Keep references across every room transfer to prove no duplication or loss.
test('R5–R7 integrated mounted shop: coffee, real books and tea share the same hand and table slots',async t=>{
 const f=fixture(t);await io()
 f.seed(3.75,-4.17);f.click('r6-mug');f.step(18);f.click('r6-gooseneck-kettle');f.step(75);f.click('r6-mug')
 const coffee=f.shop.heldItem;assert.equal(coffee.id,'r6-coffee')
 f.seed(4.45,-1.33);f.click('drink-spot-living');assert.equal(f.shop.heldItem,null)
 f.click('book-cover-living-house');const book=f.shop.heldItem;assert.equal(book.id,'book-living-house')
 f.click('drink-spot-living');assert.equal(f.shop.heldItem,book)
 f.shop.heldItem.use();f.step(3);assert.ok(f.obj('book-open-living-house').visible)
 f.click('book-close-living-house');f.click('book-return-living-house');assert.equal(f.shop.heldItem,null)
 f.click('drink-spot-living');assert.equal(f.shop.heldItem,coffee)
 f.seed(10.19,-.30);f.click('drink-spot-courtyard');assert.equal(f.shop.heldItem,null)
 f.seed(-3.09,-.07,3.30);f.click('book-cover-r7-west-fieldnotes');assert.equal(f.shop.heldItem.id,'book-r7-west-fieldnotes');f.click('book-return-r7-west-fieldnotes');assert.equal(f.shop.heldItem,null)
 f.seed(5.27,-4.17,3.394);f.click('r7-rest-zabuton-west');f.click('r7-tea-tin');f.click('r7-tea-pot');f.step(53);f.click('r7-tea-pot');f.step(39);f.click('r7-tea-cup')
 const tea=f.shop.heldItem;assert.equal(tea.id,'washitsu-sencha');assert.notEqual(tea,coffee)
 f.click('drink-spot-washitsu');assert.equal(f.shop.heldItem,null);f.click('drink-spot-washitsu');assert.equal(f.shop.heldItem,tea)
 f.shop.stand();f.seed(10.19,-.30);f.click('drink-spot-courtyard');assert.equal(f.shop.heldItem,tea,'occupied courtyard spot cannot replace existing coffee or tea')
 f.seed(4.45,-1.33);f.click('drink-spot-living');assert.equal(f.shop.heldItem,null)
 f.seed(10.19,-.30);f.click('drink-spot-courtyard');assert.equal(f.shop.heldItem,coffee)
 for(let i=0;i<3;i++){coffee.use();f.step(25)}
 f.seed(4.40,-4.13);f.click('r6-wash-saucer');f.step(30);assert.equal(f.shop.heldItem,null)
 f.seed(4.45,-1.33);f.click('drink-spot-living');assert.equal(f.shop.heldItem,tea)
 for(let i=0;i<2;i++){tea.use();f.step(25)}
 f.seed(5.27,-4.17,3.394);f.click('r7-rest-zabuton-west');f.click('r7-tea-cup');assert.equal(f.shop.heldItem,null)
})


// The final three-stage version still has exactly one shared carrying owner.
// Test real physical targets in all four functional zones, never manufacture
// a dummy cup/laundry or call their internal state setters.
test('R8–R10 integration: wet laundry, original book and roof coffee cannot steal each other; return the identical items',async t=>{
 const f=fixture(t);await io()
 f.seed(3.75,-4.17);f.click('r6-mug');f.step(18);f.click('r6-gooseneck-kettle');f.step(75);f.click('r6-mug')
 const coffee=f.shop.heldItem;assert.equal(coffee.id,'r6-coffee')
 f.seed(4.18,-1.20,6.545);f.click('r9-seat-roof-west',[.14,0,.10]);assert.ok(f.shop.restView)
 f.click('drink-spot-roof');assert.equal(f.shop.heldItem,null);assert.ok(coffee.tableModel.visible);f.shop.stand()
 f.seed(4.45,-1.33);f.click('book-cover-living-house');const book=f.shop.heldItem;assert.equal(book.id,'book-living-house')
 f.seed(19.31,-3.48,.094);f.click('r8-lower-basket');assert.equal(f.shop.heldItem,book,'basket cannot replace a book')
 f.seed(4.45,-1.33);f.click('book-return-living-house');assert.equal(f.shop.heldItem,null)
 f.seed(19.31,-3.48,.094);f.click('r8-lower-basket');const laundry=f.shop.heldItem;assert.equal(laundry.id,'r8-linen-load')
 f.seed(4.18,-1.20,6.545);f.click('r9-seat-roof-west',[.14,0,.10]);f.click('drink-spot-roof');assert.equal(f.shop.heldItem,laundry);assert.ok(coffee.tableModel.visible);f.shop.stand()
 f.seed(19.31,-3.48,.094);f.click('r8-lower-basket');assert.equal(f.shop.heldItem,null)
 f.click('r8-lower-basket');assert.equal(f.shop.heldItem,laundry);f.click('r8-lower-basket');assert.equal(f.shop.heldItem,null)
 f.seed(5.75,-1.20,6.545);f.click('r9-seat-roof-east',[.14,0,.10]);f.click('drink-spot-roof');assert.equal(f.shop.heldItem,coffee);assert.ok(!coffee.tableModel.visible)
 for(let i=0;i<3;i++){coffee.use();f.step(25)}
 f.shop.stand();f.seed(4.40,-4.13);f.click('r6-wash-saucer');f.step(25);assert.equal(f.shop.heldItem,null)
})
