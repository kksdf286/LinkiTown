import {living} from './life.js'
import {house} from './house.js'
import {contacts} from './night.js'
import {createCourtyardDoor} from './courtyard-door.js'
import {createGarage} from './garage.js'
import {createHomeCarry} from './carry.js'
import {createEntrance,ENTRY} from './entrance.js'
import {createLounge} from './lounge.js'
import {createKitchen} from './kitchen.js'
import {createBedrooms,BEDROOM_DEFAULTS} from './bedrooms.js'
import {createHouseFinish} from './finish-details.js'
import {createGarden,isGardenOutdoor,isRoofOutdoor} from './garden.js'

// All coordinates are local to hill-n2. The town owns transforms, movement and audio.
export function createShop(ctx){
  const settings={living:true,bedside:true,vanity:true,bowLit:true,closed:false,curtains:false,garageClosed:true,entryLocked:false,loungeLamp:true,readingLamp:true,...BEDROOM_DEFAULTS}
  const changed=new Set()
  let warned=false
  function fail(){
    if(warned||ctx.signal.aborted)return
    warned=true
    ctx.say('住宅偏好读写失败，本次仍可使用。')
  }
  function change(key,value){
    settings[key]=value
    changed.add(key)
    ctx.storage.transact('home',1,old=>({
      data:{...old,[key]:value},result:true
    })).catch(fail)
  }
  const model=house(ctx,settings)
  createHouseFinish(ctx,settings)
  contacts(ctx.root)

  // Mount the plaque on the street-facing nose of the canopy, not the hidden lintel.
  // Two lines stay legible; one target shows the exact full caption in the HUD.
  const title='毛坯展位房'
  const note='（plus and dog can not come in.）'
  const plaque=ctx.box(0,2.734,2.098,1.90,.384,.036,0x917453)
  ctx.box(0,2.734,2.119,1.867,.351,.012,0x292b28)
  const ink={bg:'#292b28',fg:'#f2e2be'}
  ctx.sign(title,0,2.798,2.127,1.71,.200,ink)
  ctx.sign(note,0,2.644,2.127,1.80,.100,ink)
  ctx.interact(plaque,()=>ctx.say(title+note),3.5)
  function target(x,y,z,w,h,d,action,range=2.35){
    const mesh=ctx.box(x,y,z,w,h,d,0xffffff,{opacity:0})
    ctx.interact(mesh,action,range)
  }
  const rest=(eye,look)=>()=>ctx.rest(eye,look)

  // One controller owns the four sashes, physical segments and settling.
  // An immediate command wins over a late storage read, while only the
  // fully settled target is written to the existing home@1 record.
  const door=createCourtyardDoor(ctx,{
    onCommand:()=>changed.add('closed'),
    onSettled:closed=>change('closed',closed)
  })
  const garage=createGarage(ctx,{
    onCommand:()=>changed.add('garageClosed'),
    onSettled:closed=>change('garageClosed',closed)
  })
  const carry=createHomeCarry(ctx)
  const entrance=createEntrance(ctx,settings,change,carry)
  const lounge=createLounge(ctx,settings,change,carry)
  const kitchen=createKitchen(ctx,settings,change,carry)
  const rooms=createBedrooms(ctx,settings,change,carry)
  const garden=createGarden(ctx,settings,carry)
  const life=living(ctx,settings,change,target,rest)
  // The shared fixed-furniture penumbra is baked after modular furniture.
  // Split upper-floor panels around the stair/atrium; never shadow the void.
  ctx.lighting?.floorShadow?.(.076,[-2.35,-5.45,7.3,.85])
  ctx.lighting?.floorShadow?.(3.304,[-5.45,-2.58,-2.19,.85])
  ctx.lighting?.floorShadow?.(3.304,[4.62,-2.16,7.24,.85])
  let width=0

  // User input wins if the storage backend responds after the first interaction.
  ctx.storage.read('home',1).then(data=>{
    if(ctx.signal.aborted||!data)return
    for(const key of Object.keys(settings)){
      if(!changed.has(key)&&typeof data[key]==='boolean')settings[key]=data[key]
    }
    if(!changed.has('closed'))door.restore(settings.closed)
    if(!changed.has('garageClosed'))garage.restore(settings.garageClosed)
    width=Number(settings.curtains)
    model.curtainWidth(width)
  }).catch(fail)

  let greeted=false
  return {
    rainIsolation:0,
    get heldItem(){return carry.heldItem},
    update({player:p,inside,dt,muted,resting,view}){
      door.update(p,dt)
      garage.update(p,dt,muted,resting,view)
      entrance.update(p,dt,muted)
      lounge.update(p,dt,resting,view)
      kitchen.update(p,dt,resting,view,muted)
      rooms.update(p,dt,resting,view)
      garden.update(p,dt,resting,view)
      life.update(p,dt)
      const next=Math.max(0,Math.min(1,width+(settings.curtains?1:-1)*dt*1.65))
      if(next!==width){width=next;model.curtainWidth(width)}
      const terraceRoof=!!p&&p.y>=6.49
      const outside=!inside||!p||isGardenOutdoor(p)||isRoofOutdoor(p)||
        (p.y<3.2&&((p.x< -2.51&&p.z> -3.32)||p.z>1))
      // Use actual sash progress, not a requested endpoint. The air gap
      // is outdoors; softly transition at the track without altering the
      // isolated east suite or the upper storey as the ground door moves.
      const room=.29+.27*door.closure
      let isolation=terraceRoof?.19:p?.x>12.48?.64:p?.y>=3.2?.56:room
      if(p&&p.y<3.2&&p.x>7.10&&p.x<=12.48){
        // The rear gallery remains enclosed (z<=-3.77); a 0.51m
        // veranda under the eave is outside but receives no vertical rain.
        const t=Math.max(0,Math.min(1,(p.x-7.10)/.39))
        if(p.z> -3.26)isolation=room*(1-t*t*(3-2*t))
        else if(p.z> -3.77)isolation=room*(1-t)+.14*t
      }
      if(p&&p.y<1&&Math.abs(p.x)<.90&&p.z>=ENTRY.z-.27&&p.z<1){
        const outsideVestibule=p.z>ENTRY.z
        isolation=outsideVestibule?.12+.06*entrance.openness:Math.max(isolation,.40-.14*entrance.openness)
      }
      const garageIsolation=garage.isolation(p)
      this.rainIsolation=garageIsolation!==null&&inside?garageIsolation:outside ? 0 : isolation
      if(!inside){greeted=false;return}
      if(!greeted&&Math.abs(p.x)<1&&p.z<.85&&p.z>-.7&&p.y<1){
        ctx.say('右边是客厅。玄关会自动开关门，左侧鞋柜与换鞋凳可使用。')
        greeted=true
      }
    }
  }
}
