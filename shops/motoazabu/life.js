import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Session-only actions. Ephemeral objects stay local to the residence and are
// released by the host, except for the independent first-person cup.
export function living(ctx,settings,change,target,rest){
  const {root,say}=ctx
  const brass=0xbc9456, white=0xe6daca, dark=0x453c33
  function mesh(g,c,x,y,z,parent=root){
    const obj=new T.Mesh(g,new T.MeshBasicMaterial({color:c}))
    obj.position.set(x,y,z);parent.add(obj)
    return obj
  }
  const box=(x,y,z,w,h,d,c,parent)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z,parent)
  const cyl=(x,y,z,r,h,c,parent)=>mesh(new T.CylinderGeometry(r,r,h,22),c,x,y,z,parent)
  const toggles=[]
  function switchAt(key,x,y,z,label,side=false){
    box(x,y,z,side ? .036 : .122,.173,side ? .122 : .036,dark)
    const button=box(x,y,z,side ? .05 : .081,.116,side ? .081 : .05,brass)
    toggles.push([key,button])
    target(x,y,z,.17,.206,.17,()=>{change(key,!settings[key]);say(label+(settings[key]?'已打开。':'已关闭。'))})
  }
  switchAt('vanity',-1.044,1.19,-1.991,'客卫镜灯')
  switchAt('bedside',16.089,.768,-2.523,'床头灯')
  // A pocket panel and a brass latch on the fixed jamb. Gates are XZ-only in
  // LinkiTown, so apply the physical barrier only on its own storey.
  const privacy=[]
  function slider(x,y,z,w,side,name){
    const gate=ctx.gate(x,z,side ? .068 : w,side?w:.068)
    const panel=new T.Group()
    panel.name="panels";panel.userData.moving=true;root.add(panel)
    panel.rotation.y=side?-Math.PI/2:0
    box(0,1.161,0,w,2.32,.048,0x926647,panel)
    for(let i=0;i<8;i++)box((i-3.5)*w/8,1.161,0,w/8-.006,2.29,.057,0xb78c63,panel)
    for(const d of [-1,1])box(w*.36,1.11,d*.034,.033,.26,.018,brass,panel)
    box(x,y+2.351,z,side ? .117 : w+.09,.067,side?w+.09:.117,dark)
    const latchX=side?x:x+w*.5+.04,latchZ=side?z+w*.5+.04:z
    const latch=box(latchX,y+1.138,latchZ,side ? .194 : .082,.214,side ? .082 : .194,brass)
    let shut=false,armed=false,offset=1
    function draw(){
      panel.scale.x=1-offset*.965
      panel.position.set(x-(side?0:w*offset*.5),y,z-(side?w*offset*.5:0))
      latch.material.color.setHex(shut?0xc47048:brass)
    }
    draw()
    target(latchX,y+1.138,latchZ,.252,.33,.252,()=>{
      if(!gate(!shut)){say('请先离开门轨。');return}
      armed=shut=!shut
      say(name+(shut?'已关门。再按铜锁开门。':'已开门。'))
    },2)
    privacy.push((p,dt)=>{
      const active=!!p&&p.y>=y-.27&&p.y<y+2.35
      if(armed!== (shut&&active)){
        if(!gate(shut&&active))shut=false
        armed=shut&&active
      }
      const before=offset
      offset=shut?Math.max(0,offset-dt*3):Math.min(1,offset+dt*3)
      if(before!==offset)draw()
    })
  }
  slider(-.751,.089,-3.09,1,true,'客卫')
  slider(18.06,.094,-3.15,1.14,true,'主卫')
  slider(-1.11,3.336,-2.64,1.08,false,'二楼洗浴间')

  const streams=[],flushes=[],lids=[]
  function cover(x,y,z,s){
    const hinge=new T.Group()
    hinge.userData.moving=true
    root.add(hinge);hinge.position.set(x,y+.502,z-s*.199)
    const top=mesh(new RoundedBoxGeometry(.416,.044,.477,3,.022),0xe5dccf,0,0,s*.232,hinge)
    for(const k of [-1,1])box(k*.126,-.025,s*.373,.034,.013,.044,0xb6b8b4,hinge)
    const lid={hinge,s,v:1,open:true}
    hinge.rotation.x=-s*1.58
    ctx.interact(top,()=>{lid.open=!lid.open;say(lid.open?'打开马桶盖。':'盖好马桶盖。')},1.98)
    lids.push(lid)
  }
  const fill=mesh(new T.CylinderGeometry(1,1,.011,44),0x7ba4a7,20.618,.47,-1.008)
  fill.userData.moving=true
  fill.scale.set(.481,1,.875)
  const pour=cyl(20.357,.638,-1.729,.013,.44,0x9dd4d6)
  pour.userData.moving=true
  pour.visible=false
  let filling=true,level=1
  target(20.357,.875,-1.838,.233,.186,.295,()=>{
    filling=!filling
    say(filling?'开始放水，注满后会自动停止。':'已打开浴缸排水口。')
  },2.25)

  function tap(x,y,z,h){
    const water=cyl(x,y-h*.5,z,.007,h,0x9ec4cf)
    water.userData.moving=true
    water.visible=false
    const flow={water,time:0};streams.push(flow)
    target(x,y-.04,z,.224,.29,.311,()=>{
      flow.time=flow.time>0?0:4
      water.visible=flow.time>0
      say(water.visible?'水流将在四秒后自动停下。':'关上龙头。')
    },2)
  }
  tap(-1.747,1.115,-2.177,.218)
  tap(-1.81,4.392,-1.44,.194)
  for(let x of [19,20.35])tap(x,1.21,-5.036,.218)
  for(let x of [4.845,5.44])tap(x,1.296,-5.097,.34)
  function flush(x,y,z,s){
    cover(x,y,z,s)
    const ring=mesh(new T.TorusGeometry(.076,.006,5,26),0xc4e8ef,x,y+.238,z)
    ring.userData.moving=true
    ring.rotation.x=-Math.PI/2;ring.visible=false
    const ripple={ring,time:0};flushes.push(ripple)
    box(x+.308,y+.926,z-s*.347,.157,.113,.032,0x543e2c)
    box(x+.308,y+.926,z-s*.347,.124,.078,.045,brass)
    target(x+.308,y+.926,z-s*.347,.164,.128,.067,()=>{
      ripple.time=1.86
      say('已按下冲水键。')
    },1.91)
  }
  flush(-1.872,.089,-3.565,1)
  flush(18.653,.094,-.193,-1)
  flush(-1.57,3.336,.4,-1)
  const droplets=[]
  for(const [x,y,z] of [[20.626,2.141,-1.893],[-.43,5.48,.36]]){
    const jets=new T.Group();jets.name="spray";jets.userData.moving=true;root.add(jets)
    jets.position.set(x,y,z);jets.visible=false
    for(let j=0;j<12;j++){
      const a=j*2.4,r=.024+.006*j
      const line=cyl(r*Math.cos(a),-.83,r*Math.sin(a),.003,1.65,0xadcbd4,jets)
      line.rotation.z=.032*Math.cos(a)
    }
    const shower={jets,time:0};droplets.push(shower)
    target(x,y-1.142,z+(x>0?-.291:.326),.339,.185,.146,()=>{
      shower.time=shower.time?0:10
      say(shower.time?'打开了花洒，十秒后停水。':'关上了花洒。')
    })
    target(x,y,z,.278,.157,.265,()=>{shower.time=shower.time?0:10})
  }

  // Turn only the visible cloth inside each porthole, not the collision body.
  const machines=[]
  for(const [index,z] of [-3.86,-3.03].entries()){
    const indicator=box(20.374,.904,z+.11,.008,.024,.157,0x687471)
    const drum=new T.Group()
    drum.userData.moving=true
    root.add(drum);drum.position.set(20.337,.503,z)
    for(let i=0;i<3;i++){
      const a=i*2.094
      const bundle=mesh(new T.SphereGeometry(.097,10,7),[0xb2b5a9,0x647781,0xa2937f][i],0,.094*Math.sin(a),.094*Math.cos(a),drum)
      bundle.scale.set(.125,.807,1)
    }
    const state={time:0,indicator,drum,label:index?'烘干':'洗衣'}
    machines.push(state)
    target(20.35,.84,z,.117,.281,.682,()=>{
      state.time=state.time?0:15
      say(state.time?state.label+'机开始运行，15 秒后结束。':state.label+'机已停止。')
    })
  }
  // Batch rigid metalwork and jets within each independently moving assembly.
  for(const group of root.children.filter(o=>o.name==='panels'||o.name==='shutter'||o.name==='spray')){
    const pieces=[]
    for(const part of [...group.children]){
      part.updateMatrix()
      const g=part.geometry.index?part.geometry.toNonIndexed():part.geometry
      g.applyMatrix4(part.matrix)
      const col=new Float32Array(g.attributes.position.count*3)
      for(let i=0;i<col.length;i+=3)part.material.color.toArray(col,i)
      g.setAttribute('color',new T.BufferAttribute(col,3))
      pieces.push(g)
      if(part.geometry!==g)part.geometry.dispose()
      part.material.dispose()
      group.remove(part)
    }
    group.add(new T.Mesh(mergeGeometries(pieces),new T.MeshBasicMaterial({vertexColors:true})))
    pieces.forEach(g=>g.dispose())
  }
  return {
    update(p,dt){
      for(const tick of privacy)tick(p,dt)
      for(const lid of lids){
        lid.v=Math.min(1,Math.max(0,lid.v+dt*(lid.open?2.55:-2.55)))
        lid.hinge.rotation.x=-lid.s*1.58*(lid.v*lid.v*(3-2*lid.v))
      }
      level=Math.min(1,Math.max(0,level+dt*(filling ? .188 : -.275)))
      fill.visible=level>.01
      fill.position.y=.219+.251*level
      fill.scale.set(.447+.034*level,1,.825+.05*level)
      pour.visible=filling&&level<1
      pour.position.y=(.856+fill.position.y)*.5
      pour.scale.y=(.856-fill.position.y)/.44
      for(const machine of machines){
        if(machine.time){
          machine.time=Math.max(0,machine.time-dt)
          machine.drum.rotation.x+=dt*(2+3*Math.sin(machine.time*.6))
          if(!machine.time&&p&&Math.hypot(p.x-20.35,p.z+3.45)<4)say(machine.label+'完成。')
        }
        machine.indicator.material.color.setHex(machine.time?0x74e8bc:0x495050)
      }
      for(const [key,m] of toggles)m.material.color.setHex(settings[key]?0xffd28e:0x765c4f)
      for(const q of streams){q.time=Math.max(0,q.time-dt);q.water.visible=q.time>0}
      for(const q of droplets){q.time=Math.max(0,q.time-dt);q.jets.visible=q.time>0;if(q.time)q.jets.scale.y=.936+.063*Math.cos(q.time*37)}
      for(const q of flushes){
        q.time=Math.max(0,q.time-dt);q.ring.visible=q.time>0
        if(q.time){const r=.22+.85*((q.time*2)%1);q.ring.scale.set(r,1.26*r,1)}
      }

    }
  }
}
