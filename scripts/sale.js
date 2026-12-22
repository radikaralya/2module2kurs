;(()=>{
const $=q=>document.querySelector(q)
const kits={
 base:{name:'Базовый',price:14900,use:'Ровный бетон',line:'Сравнивайте нагрузку на разных участках стены. На гладком бетоне линзу держат четыре опоры.'},
 field:{name:'Полевой',price:18900,use:'Бетон и каменная кладка',line:'Сравнивайте бетон и каменную кладку. Дополнительное крепление удерживает линзу на неровном камне.'}
}
const money=n=>n.toLocaleString('ru-RU')+' ₽'
const storage='parallax.cart.1'
let counts={base:0,field:0}
function restore(){
try{
 const saved=JSON.parse(localStorage.getItem(storage))||{base:0,field:0}
 for(const k in counts)if(Number.isInteger(saved?.[k])&&saved[k]>=0&&saved[k]<=9)counts[k]=saved[k]
}catch{}
}
restore()
const count=()=>counts.base+counts.field
function header(){
 const link=$('header .order')
 if (!link) return
 link.hidden=!count()
 link.textContent='Корзина ('+count()+')'
 link.href=count()?'order.html#cart':'order.html'
}
function save(){
 try{localStorage.setItem(storage,JSON.stringify(counts))}catch{}
 header()
}
header()
window.addEventListener('pageshow',()=>{restore();header()})
window.addEventListener('storage',e=>{
 if(e.key!==storage)return
 restore();header()
 if($('#catalog')){if(!$('#bag').hidden)drawBag();else refresh()}
})
if(!$('#catalog'))return
const query=new URLSearchParams(location.search)
let kit=query.get('kit')==='field'?'field':'base'
const model=$('.product'),sel=$('#selection')
const price=()=>counts.base*kits.base.price+counts.field*kits.field.price
function refresh(){
 const k=kits[kit],field=kit==='field'
 sel.elements.kit.value=kit
 $('#promise').textContent=k.line
 $('#includes').innerHTML='<small>В защитном футляре</small><p>Линза с контактной дугой'+(field?', крепление для кладки и запасная мембрана':'')+'.</p>'
 $('#price').textContent=money(k.price)
 $('.viewbag').hidden=!count()
 $('.viewbag').textContent='Открыть корзину ('+count()+')'
 sel.querySelector('.buy').disabled=counts[kit]>=9
 if(counts[kit]>=9)$('#price').textContent='Уже 9 шт.'
 $('#more').href='order.html?kit='+kit
 model.dataset.kit=kit
 if(model.dataset.view==='case'){model.dataset.detail='';reset();controls()}
}
sel.onchange=()=>{kit=sel.elements.kit.value;refresh()}
sel.onsubmit=e=>{e.preventDefault();counts[kit]=Math.min(9,counts[kit]+1);save();location.hash='cart'}
$('.viewbag').onclick=()=>location.hash='cart'
function drawBag(){
 $('#rows').innerHTML=Object.keys(kits).filter(k=>counts[k]).map(k=>{
  const item=kits[k],n=counts[k]
  return '<div class="item" data-item="'+k+'"><img class="original" src="images/lens.webp" alt=""><div><small>'+item.use+'</small><h2>'+item.name+'</h2><p>'+money(item.price)+' за комплект</p></div><div class="counter"><button data-delta="-1" aria-label="Уменьшить количество, '+item.name+'" '+(n===1?'disabled':'')+'>−</button><output>'+n+'</output><button data-delta="1" aria-label="Увеличить количество, '+item.name+'" '+(n===9?'disabled':'')+'>+</button></div><div class="subtotal">'+money(n*item.price)+'<button data-remove aria-label="Убрать комплект '+item.name+'">Убрать</button></div></div>'
 }).join('')||'<p class="empty">В корзине пока нет линзы</p><a href="order.html" class="buy">К комплектам <b>↗</b></a>'
 $('#bill').hidden=!count()
 $('#sum').textContent=money(price())
}
$('#rows').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const k=b.closest('.item').dataset.item
 counts[k]=b.hasAttribute('data-remove')?0:Math.max(1,Math.min(9,counts[k]+Number(b.dataset.delta)))
 save();drawBag()
 const next=$('[data-item="'+k+'"] [data-delta="'+b.dataset.delta+'"]:not(:disabled)')
 if(next)next.focus({preventScroll:true})
}
$('#placeOrder').onclick=()=>{
 if(!count())return
 $('#summary').innerHTML=Object.keys(kits).filter(k=>counts[k]).map(k=>'<p>'+kits[k].name+' × '+counts[k]+' на сумму '+money(counts[k]*kits[k].price)+'</p>').join('')+'<strong>Итого '+money(price())+'</strong>'
 counts={base:0,field:0};save()
 history.replaceState(null,'','order.html#receipt');render()
}
function render(){
 const cart=location.hash==='#cart',receipt=location.hash==='#receipt'&&!!$('#summary').textContent
 document.title=(cart?'Корзина':receipt?'Заказ оформлен':'Комплекты')+' — Параллакс — Анастасия Сим'
 $('#catalog').hidden=cart||receipt;$('#receipt').hidden=!receipt;$('#bag').hidden=!cart
 if(cart)drawBag()
 else if(!receipt)refresh()
 const active=cart?$('#bag'):receipt?$('#receipt'):$('#catalog')
 if(window.glide){glide.resize();glide.scrollTo(0,{immediate:true})}
 else window.scrollTo(0,0)
 if(cart||receipt)active.focus({preventScroll:true})
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)active.animate([{opacity:.1,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:420,easing:'ease-out'})
}
window.addEventListener('hashchange',render)
window.addEventListener('pageshow',e=>{if(e.persisted)render()})
const panel=$('#plate'),rotate=$('#rotate')
function reset(){
 model.dataset.zoom=1
 model.dispatchEvent(new Event('resetview'))
}
function show(next){
 model.dataset.view=next;model.dataset.open='0';model.dataset.detail=''
 model.classList.toggle('spin',next!=='lens')
 reset()
 rotate.textContent=next==='spin'?'Фото линзы':'Вращать в 3D'
 rotate.setAttribute('aria-pressed',next==='spin')
 for(const a of document.querySelectorAll('.views [data-view]'))a.setAttribute('aria-pressed',a.dataset.view===next)
 controls()
}
function controls(){
 const {view,open,detail,kit}=model.dataset
 if(view==='lens'||view==='spin'){panel.innerHTML='';return}
 const btn=(id,label)=>{
  let state=''
  if(id==='toggle')state=' aria-expanded="'+(open==='1')+'"'
  if(['lens','mount','film'].includes(id))state=' aria-pressed="'+(detail===id)+'"'
  return '<button data-part="'+id+'"'+state+'>'+label+'</button>'
 }
 const extra=kit==='field'
 const content=view==='scale'?'<span>Размах опор 120 мм</span>':btn('toggle',open==='1'?'Закрыть':'Открыть футляр')+(open==='1'?btn('lens','Линза')+(extra?btn('film','Мембрана')+btn('mount','Крепление'):''):'')
 panel.innerHTML='<div class="zoom">'+btn('out','−')+btn('reset','Сброс')+btn('in','+')+'</div><div class="inspect">'+content+'</div>'
 panel.querySelector('[data-part=in]').setAttribute('aria-label','Увеличить')
 panel.querySelector('[data-part=out]').setAttribute('aria-label','Уменьшить')
}
$('.views').onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const view=b.dataset.view||'spin'
 show(model.dataset.view===view?'lens':view)
}
panel.onclick=e=>{
 const action=e.target.dataset.part
 if(!action)return
 const d=model.dataset
 if(action==='in'||action==='out'){
  d.zoom=Math.max(.65,Math.min(2.2,+d.zoom+(action==='in'?.2:-.2)));return
 }
 reset()
 if(action==='toggle'){d.open=d.open==='1'?'0':'1';d.detail=''}
 else d.detail=action==='reset'||action===d.detail?'':action
 controls()
 const focusTarget=panel.querySelector('[data-part="'+action+'"]')
 if(e.detail===0)focusTarget?.focus({preventScroll:true})
}
render()
})()
