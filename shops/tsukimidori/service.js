import menu from './menu.json' with {type:'json'}
import {plateFood} from './food.js'

// One party at the serving counter. Preserve only the ticket when unloaded.
export function serve(ctx,h,works){
  const {shop,batch,b,solid,board,label,PI,host}=h
  const state=ctx.state
  state.selection??=0
  state.total??=0
  state.left??=0
  let dish,clock=0,display,action
  const z=-3.43
  const current=()=>menu[state.selection]
  function render(){
    const item=current()
    const map=display.material.map
    if(map){
      const c=map.image.getContext('2d')
      const {width:w,height:t}=map.image
      c.save()
      c.resetTransform()
      host.paint(c,'#222035',0,0,w,t)
      label(c,'月 見 鳥    /    '+(state.selection+1)+' · 15',w/2,t*.19,t*.14,'#efbc71')
      label(c,item.zh+'   ¥'+item.priceJPY,w/2,t*.51,t*.24,'#fff1ce',w*.93)
      const line=state.left?'剩余 '+state.left+' 口':'本席合计  ¥'+state.total
      label(c,line,w/2,t*.82,t*.16,'#f8ce95')
      c.restore()
      map.needsUpdate=true
    }
    const button=action.material.map
    if(button){
      const c=button.image.getContext('2d')
      c.save()
      c.resetTransform()
      host.paint(c,'#a93622',0,0,button.image.width,button.image.height)
      label(c,state.left?'享用':'点单',button.image.width/2,button.image.height/2,50)
      c.restore()
      button.needsUpdate=true
    }
  }
  function plate(){
    dish?.remove()
    dish=state.left?plateFood(h,{...current(),left:state.left,picked:clock}):null
    render()
  }
  function browse(step){
    if(state.left)return ctx.say('请先享用面前的料理。')
    state.selection=(state.selection+step+menu.length)%menu.length
    render()
    ctx.say(current().ja+' · '+current().zh+'  ¥'+current().priceJPY)
  }
  function order(){
    const item=current()
    if(state.left){
      state.left--
      ctx.say(state.left?'还剩 '+state.left+' 口。':'多谢款待！可以继续选菜，或点击「结账」。')
    }else{
      state.left=['draft_beer','highball','oolong_tea','yaki_onigiri'].includes(item.id)?2:
        ['assorted_yakitori','chicken_shoyu_ramen','edamame'].includes(item.id)?3:4
      state.total+=item.priceJPY
      ctx.say(item.zh+'上桌了！按「享用」尝一口。')
    }
    plate()
  }
  function pay(){
    if(state.left)return ctx.say('请先享用完这份料理。')
    ctx.say(state.total?'本席共计 ¥'+state.total+'，已结账。下次再见！':'还没有点单，按「下一道」翻看菜单。')
    state.total=0
    render()
  }
  batch(shop,()=>{
    solid(-.17,.55,z,.49,1.08,1.18,0x84452b)
    b(-.16,1.075,z,.54,.06,1.23,0xe2a262)
    for(const side of [-1,1])b(.03,1.64,z+side*.566,.07,1.12,.055,0x703525)
    b(.03,1.92,z,.078,.59,1.23,0xb17845)
    display=board(.073,1.92,z,1.17,.54,'#222035',()=>{},PI/2)
    display.name='菜牌'
    function button(title,offset,width,fn){
      const face=board(.09,1.495,z+offset,width,.192,'#3e2930',
        (c,w,t)=>label(c,title,w/2,t/2,44,'#ffe5b4',w*.88),PI/2)
      face.name=title
      ctx.interact(face,fn,2.3)
      return face
    }
    button('上一道',.451,.289,()=>browse(-1))
    action=button('点单',.145,.28,order)
    button('下一道',-.162,.289,()=>browse(1))
    button('结账',-.46,.259,pay)
    ctx.interact(display,()=>browse(1),2.3)
    const hint=board(-.756,1.21,-1.436,.74,.257,'#2c2635',
      (c,w,t)=>label(c,'点餐处在右侧走道',w/2,t/2,42,'#fbd593',w*.93))
    ctx.interact(hint,()=>ctx.say('从右侧走入，面向左边的电子菜牌，点击「点单」。'))
    const tap=board(-1.478,1.42,-7.14,.39,.158,'#273554',
      (c,w,t)=>label(c,'开关水龙头',w/2,t/2,35,'#ffe1ab',w*.9))
    ctx.interact(tap,()=>ctx.say(works.toggleTap()?'水流打开了。':'水龙头关好了。'),1.65)
  })
  plate()
  return {tick(time){clock=time;dish?.tick(time,false)}}
}
