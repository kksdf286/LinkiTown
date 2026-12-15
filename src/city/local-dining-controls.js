// Private offline preview host adapter. The LinkiTown v1 shop remains portable.
export function createDiningMenu({releasePointer,restorePointer}){
  const css=document.createElement('style')
  css.textContent=`
    .yakitori-menu{box-sizing:border-box;margin:auto;border:1px solid #ad8758;border-radius:8px;padding:0;width:min(826px,95vw);max-width:96vw;max-height:92dvh;background:#f6ead1;color:#39241b;box-shadow:0 18px 75px #14090bbb;font:15px "Microsoft YaHei",system-ui,sans-serif;overflow:hidden}
    .yakitori-menu[open]{display:flex;flex-direction:column}
    .yakitori-menu [hidden]{display:none!important}
    .yakitori-menu::backdrop{background:#101321a8}
    .yakitori-menu header,.yakitori-menu footer,.yakitori-menu .qty,.yakitori-menu nav{display:flex;align-items:center;gap:9px}
    .yakitori-menu header{padding:12px 20px;background:#19253c;color:#ffedc1}
    .yakitori-menu h2{font:600 25px/1.3 KaiTi,"Yu Mincho",serif;letter-spacing:.08em;margin-right:auto}
    .yakitori-menu button{color:inherit;background:#b7885414;border:1px solid #ae834a77;border-radius:5px;cursor:pointer;font:inherit;padding:7px 13px}
    .yakitori-menu button:hover:not(:disabled){background:#bc895533}
    .yakitori-menu button:disabled{opacity:.38;cursor:default}
    .yakitori-menu button:focus-visible{outline:3px solid #da8d32;outline-offset:-3px}
    .yakitori-menu .close{font-size:22px;padding:0;width:34px;height:34px}
    .yakitori-menu nav{padding:10px 18px;flex-wrap:wrap}
    .yakitori-menu nav button{padding:5px 20px;border-radius:20px;font-size:14px}
    .yakitori-menu button[aria-pressed=true],.yakitori-menu .primary{background:#a43925;color:#fff8ea}
    .yakitori-menu button[aria-pressed=true]:hover:not(:disabled),.yakitori-menu .primary:hover:not(:disabled){background:#872d1c}
    .yakitori-menu .cards{overflow:auto;overscroll-behavior:contain;display:grid;grid-auto-rows:max-content;align-content:start;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding:0 17px 15px;scrollbar-color:#b38b61 transparent;scrollbar-width:thin}
    .yakitori-menu .card{display:flex;flex-direction:column;gap:8px;padding:0 0 10px;overflow:hidden;border-radius:6px;border:1px solid #dac597;background:#fff8e9}
    .yakitori-menu .chosen{border-color:#a43925;box-shadow:inset 0 0 0 1px #a43925}
    .yakitori-menu .shot,.yakitori-menu .shot:hover:not(:disabled){flex-shrink:0;overflow:hidden;padding:0;border:0;border-radius:0;background:radial-gradient(ellipse at 45% 35%,#966040,#563126 85%);cursor:zoom-in}
    .yakitori-menu .shot img{display:block;width:100%;height:clamp(102px,16vh,154px);object-fit:contain;transition:transform .2s}
    .yakitori-menu .shot:hover img{transform:scale(1.07)}
    .yakitori-menu .name{padding:0 12px;font-size:16px;font-weight:600}
    .yakitori-menu small{display:block;font:13px/1.55 "Yu Mincho",serif;color:#785944}
    .yakitori-menu .qty{padding:0 12px;margin-top:auto}
    .yakitori-menu .qty strong{margin-right:auto;font:600 20px Georgia,serif;color:#9c381d}
    .yakitori-menu .qty button{width:34px;height:32px;padding:0;color:#832f20;font-size:19px}
    .yakitori-menu .qty span{min-width:15px;text-align:center}
    .yakitori-menu footer{padding:11px 18px;background:#edd9b5;flex-wrap:wrap;font-size:14px}
    .yakitori-menu footer p{margin-right:auto;font-size:13px}
    .yakitori-menu footer button{white-space:nowrap}
    .yakitori-menu .detail{grid-template-columns:minmax(0,1fr)}
    .yakitori-menu .detail .shot{cursor:zoom-out}
    .yakitori-menu .detail .shot img{height:min(44dvh,390px)}
    .yakitori-menu .detail .qty strong{margin-right:12px}
    @media(max-width:700px){
      .yakitori-menu .cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;padding:0 8px 9px}
      .yakitori-menu .detail{grid-template-columns:minmax(0,1fr)}
      .yakitori-menu header,.yakitori-menu nav,.yakitori-menu footer{padding:8px 10px;gap:6px}
      .yakitori-menu h2{font-size:20px}
      .yakitori-menu nav button,.yakitori-menu footer button{padding:6px 9px;font-size:13px}
      .yakitori-menu footer p{width:100%}
      .yakitori-menu .qty,.yakitori-menu .name{padding:0 6px;gap:4px;font-size:14px}
      .yakitori-menu .qty strong{font-size:16px}
      .yakitori-menu .qty button{width:29px;height:32px}
      .yakitori-menu .shot img{height:102px}
    }
    @media(max-width:330px){.yakitori-menu .cards{grid-template-columns:minmax(0,1fr)}}
  `
  document.head.append(css)
  const dialog=document.createElement('dialog')
  dialog.className='yakitori-menu'
  dialog.setAttribute('aria-labelledby','yakitori-menu-title')
  document.body.append(dialog)
  let previous=null,options=null,back=null
  function close({restore=true}={}){
    if(!dialog.open)return false
    dialog.close();dialog.replaceChildren()
    const callback=options?.onClose,saved=previous
    options=previous=back=null
    callback?.()
    if(restore)restorePointer(saved)
    return true
  }
  dialog.addEventListener('cancel',event=>{event.preventDefault();if(back)back();else close()})
  dialog.addEventListener('click',event=>{if(event.target===dialog){
    const r=dialog.getBoundingClientRect()
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close()
  }})
  const el=(tag,text,klass)=>{
    const n=document.createElement(tag);if(text)n.textContent=text;if(klass)n.className=klass;return n
  }
  const button=(label,action,klass)=>{
    const n=el('button',label,klass);n.type='button';n.addEventListener('click',action);return n
  }
  function open(config){
    if(dialog.open)close({restore:false})
    options=config;previous=releasePointer()
    const title=el('h2',config.title??'月見鳥 · お品書き')
    title.id='yakitori-menu-title'
    const summary=el('p',typeof config.note==='string'?config.note:'先选择数量，再确认；餐点会送到这张桌上。')
    summary.setAttribute('role','status')
    const header=el('header'),nav=el('nav'),cards=el('section',null,'cards'),footer=el('footer')
    const closeButton=button('×',()=>close(),'close')
    closeButton.setAttribute('aria-label','关闭菜单')
    header.append(title,closeButton)
    nav.setAttribute('aria-label','菜品分类')
    dialog.append(header,nav,cards,footer)
    const qty=new Map(),entries=[]
    const submit=button('确认点单',()=>{
      const cart=[...qty].filter(([,q])=>q>0).map(([id,quantity])=>({id,quantity}))
      if(!cart.length)return
      if(config.onConfirm(cart)===false){
        summary.textContent='本桌已满，请先点击桌上餐点享用。'
        return
      }
      close()
    },'primary')
    function refresh(){
      const count=[...qty.values()].reduce((n,q)=>n+q,0)
      const available=config.capacity?.()??4
      const amount=config.items.reduce((n,it)=>n+it.priceJPY*(qty.get(it.id)??0),0)
      for(const entry of entries){
        const n=qty.get(entry.it.id)??0
        entry.row.classList.toggle('chosen',n>0)
        entry.plus.disabled=count>=available
        entry.minus.disabled=!n
        entry.number.textContent=String(n)
      }
      submit.textContent=`确认点单　${count} 份　¥${amount}`
      submit.disabled=!count||count>available
    }
    let category='全部'
    const tags=['全部',...new Set(config.items.map(it=>it.group))]
    function filter(tag){
      category=tag
      for(const tab of nav.children)tab.setAttribute('aria-pressed',String(tab.textContent===tag))
      for(const {it,row} of entries)row.hidden=tag!=='全部'&&tag!==it.group
      cards.scrollTop=0
    }
    for(const tag of tags)nav.append(button(tag,()=>filter(tag)))
    function enlarge(it,shot){
      if(back){back();return}
      const scroll=cards.scrollTop
      cards.classList.add('detail')
      for(const e of entries)e.row.hidden=e.it!==it
      cards.scrollTop=0
      shot.setAttribute('aria-label','缩小图片')
      back=()=>{
        back=null
        cards.classList.remove('detail')
        nav.replaceChildren(...tabs)
        filter(category)
        cards.scrollTop=scroll
        shot.setAttribute('aria-label','放大 '+it.label)
        shot.focus({preventScroll:true})
      }
      nav.replaceChildren(button('‹  返回菜单',back))
      nav.firstChild.focus()
    }
    const tabs=[...nav.children]
    for(const it of config.items){
      const row=el('article',null,'card'),name=el('div',it.label,'name'),controls=el('div',null,'qty')
      const image=el('img'),shot=button('',()=>enlarge(it,shot),'shot')
      image.src=it.image;image.alt=it.label
      shot.setAttribute('aria-label','放大 '+it.label)
      shot.append(image)
      name.append(el('small',it.detail))
      const adjust=delta=>{qty.set(it.id,Math.max(0,(qty.get(it.id)??0)+delta));refresh()}
      const minus=button('−',()=>adjust(-1)),plus=button('＋',()=>adjust(1)),number=el('span','0')
      minus.setAttribute('aria-label','减少 '+it.label);plus.setAttribute('aria-label','添加 '+it.label)
      controls.append(el('strong','¥'+it.priceJPY),minus,number,plus)
      row.append(shot,name,controls)
      cards.append(row)
      entries.push({it,row,minus,plus,number})
    }
    filter(category)
    refresh()
    footer.append(summary)
    if(config.onPay)footer.append(button('结账',()=>{
      summary.textContent=config.onPay()?'已虚拟结账。':'还没有待结账的订单。'
    }))
    if(config.onStand)footer.append(button('起身',()=>{close();config.onStand()}))
    footer.append(submit)
    dialog.showModal()
    return true
  }
  return {open,close,get active(){return dialog.open}}
}
