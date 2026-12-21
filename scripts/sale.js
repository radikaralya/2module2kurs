;(()=>{
const $=q=>document.querySelector(q)
const kits={
 base:{name:'Базовый',price:14900,use:'Ровный бетон',line:'Сравнивайте нагрузку на разных участках стены. На гладком бетоне линзу держат четыре опоры.'},
 field:{name:'Полевой',price:18900,use:'Бетон и каменная кладка',line:'Исследуйте своды и арки. Дополнительное крепление удерживает линзу на неровном камне.'}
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
 link.textContent=count()?'Корзина ('+count()+')':'Купить линзу'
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
const from=query.get('from'),model=$('.product'),sel=$('#selection')
const price=()=>counts.base*kits.base.price+counts.field*kits.field.price
function refresh(){
 const k=kits[kit],field=kit==='field'
 sel.elements.kit.value=kit
 $('#source').textContent=from==='tourist'&&field?'Для свода / Турист':from==='tech'&&!field?'Для бетона / Техник':'Линза обмена зрением'
 $('#promise').textContent=k.line
 $('#includes').innerHTML='<small>В защитном футляре</small><p>Линза с контактной дугой'+(field?', крепление для кладки и запасная мембрана':'')+'.</p>'
 $('#price').textContent=money(k.price)
 $('.viewbag').hidden=!count()
 $('.viewbag').textContent='Открыть корзину ('+count()+')'
 sel.querySelector('.buy').disabled=counts[kit]>=9
 if(counts[kit]>=9)$('#price').textContent='Уже 9 шт.'
 $('#more').href='order.html?kit='+kit
 model.dataset.kit=kit
 if(model.dataset.view==='case')plate('case')
}
sel.onchange=()=>{kit=sel.elements.kit.value;refresh()}
sel.onsubmit=e=>{e.preventDefault();counts[kit]=Math.min(9,counts[kit]+1);save();location.hash='cart'}
$('.viewbag').onclick=()=>location.hash='cart'
function drawBag(){
 $('#rows').innerHTML=Object.keys(kits).filter(k=>counts[k]).map(k=>{
  const item=kits[k],n=counts[k]
  return '<div class="item" data-item="'+k+'"><img class="original" src="images/lens.png" alt=""><div><small>Параллакс / '+item.use+'</small><h2>'+item.name+'</h2><p>'+money(item.price)+' за комплект</p></div><div class="counter"><button data-delta="-1" aria-label="Уменьшить количество, '+item.name+'" '+(n===1?'disabled':'')+'>−</button><output>'+n+'</output><button data-delta="1" aria-label="Увеличить количество, '+item.name+'" '+(n===9?'disabled':'')+'>+</button></div><div class="subtotal">'+money(n*item.price)+'<button data-remove aria-label="Убрать комплект '+item.name+'">Убрать</button></div></div>'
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
 $('#summary').innerHTML=Object.keys(kits).filter(k=>counts[k]).map(k=>'<p>'+kits[k].name+' × '+counts[k]+' · '+money(counts[k]*kits[k].price)+'</p>').join('')+'<strong>Итого '+money(price())+'</strong>'
 counts={base:0,field:0};save()
 history.replaceState(null,'','order.html#receipt');render()
}
function render(){
 const cart=location.hash==='#cart',receipt=location.hash==='#receipt'&&!!$('#summary').textContent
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
$('.views').addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const view=b.dataset.view
 if(view&&model.classList.contains('spin'))$('#rotate').click()
 const next=view&&model.dataset.view!==view?view:'lens'
 model.dataset.view=next
 for(const a of document.querySelectorAll('.views [data-view]'))a.setAttribute('aria-pressed',a.dataset.view===next)
 $('#rotate').textContent=next==='lens'?(model.classList.contains('spin')?'Фото линзы':'Вращать в 3D'):'Вращать в 3D'
 plate(next)
})
render()
function plate(view){
 const host=$('#plate')
 if(view==='lens'){host.innerHTML='';return}
 const field=kit==='field'
 const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const hand=`<g stroke="#aaa" stroke-width="1.5" fill="url(#hatch)">
  <path d="M290 562Q310 520 268 468L200 365Q184 341 134 305C126 273 164 273 199 303L249 343L214 112C209 76 252 63 261 107L296 266Q303 281 302 252L293 62C291 17 341 12 342 60L352 248Q357 263 361 244L382 84C387 44 427 45 428 86L415 260Q416 280 426 260L468 156C482 121 520 134 510 176L476 323C465 377 493 437 434 512L435 562"/>
  <path d="M225 165l44 -6m-36 66 47 -7m16 -90 49 -2m-46 78 46 -2m32 -55 46 3m-55 66 49 6m42 -22 39 15m-62 41 46 17"/>
  <path d="M247 346Q326 381 298 477M268 325Q361 274 461 322M316 470Q384 393 465 383M302 521Q371 502 442 519" fill="none"/></g>
  <ellipse cx="378" cy="339" rx="136" ry="92" fill="#060606"/>
  <image href="images/lens.png" x="125" y="146" width="510" height="375" style="filter:contrast(1.38) brightness(1.3) url(#keyBlack);mix-blend-mode:screen"/>
  <path d="M185 184V91m390 93V91M185 106H575m-398-8 16 16m374-16 16 16" stroke="white" fill="none"/>
  <path d="M570 130V485M185 130V485" stroke="#fff6" stroke-dasharray="3 7"/>
  <rect x="310" y="81" width="140" height="48" fill="#060606"/><text x="380" y="116" fill="white" text-anchor="middle" font-size="32">120 мм</text>`
 const pack=`<g stroke-linejoin="round">
 <rect x="55" y="84" width="650" height="437" rx="43" fill="#080808" stroke="url(#steel)" stroke-width="6"/>
 <path d="M264 90V52Q264 32 284 32H476Q496 32 496 52V90" fill="none" stroke="#363636" stroke-width="21"/>
 <rect x="58" y="74" width="644" height="432" rx="42" stroke="#999" fill="#1c1c1c" stroke-width="3"/>
 <rect x="72" y="88" width="616" height="404" rx="34" stroke="#444" fill="url(#foam)" stroke-width="6"/>
 ${[140,534].map(x=>`<rect x="${x}" y="490" width="85" height="41" rx="7" stroke="#444" fill="url(#steel)"/><rect x="${x+5}" y="493" width="75" height="33" fill="#151515"/>`).join('')}
 ${[81,679].map(x=>range(3,i=>`<circle cx="${x}" cy="${140+i*150}" r="5" fill="url(#steel)"/>`)).join('')}
 <g transform="translate(${field?0:85},0)">
 <path d="M127 236L168 170L257 157V130H381V160L467 183L497 257L470 321L504 419L479 444L393 409L230 416L151 449L116 429L143 315Z" fill="#070707" stroke="#444" stroke-width="3"/>
 <image href="images/lens.png" x="74" y="92" width="468" height="360" style="filter:contrast(1.4) brightness(1.4);mix-blend-mode:screen"/>
 <text x="309" y="471" fill="#aaa" font-size="19" text-anchor="middle" letter-spacing="6">ПАРАЛЛАКС</text></g>
 ${field?`<circle cx="592" cy="210" r="77" fill="#050505" stroke="#555"/>
 <circle cx="592" cy="210" r="63" stroke="url(#steel)" stroke-width="9" fill="url(#hatch)"/>
 ${range(24,i=>`<path d="M592 151v13" stroke="white" transform="rotate(${i*15} 592 210)"/>`)}
 <circle cx="592" cy="210" r="28" fill="#111" stroke="#aaa"/>
 <rect x="530" y="304" width="126" height="144" rx="16" fill="#080808" stroke="#555"/>
 ${range(4,i=>`<g transform="translate(${562+i%2*60} ${344+Math.floor(i/2)*67})"><path d="M-21 -23H21V18H-21Z" fill="url(#steel)"/><circle r="16" fill="#181818" stroke="#999"/><circle r="7" fill="url(#steel)"/></g>`)}`:''}</g>`
 host.innerHTML=`<svg viewBox="0 0 760 572" aria-hidden="true"><defs>
 <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v5" stroke="#aaa" stroke-width="1.3"/></pattern>
 <pattern id="foam" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#222"/><circle cx="3" cy="3" r="2" fill="#111"/></pattern>
 <linearGradient id="steel"><stop stop-color="#333"/><stop offset=".24" stop-color="#ddd"/><stop offset=".48" stop-color="#505050"/><stop offset=".8" stop-color="#999"/><stop offset="1" stop-color="#262626"/></linearGradient>
 </defs>${view==='scale'?hand:pack}</svg><span>${view==='scale'?'Размах опор на ладони':field?'Полевой / Справа — мембрана и крепление':'Базовый / Дуга установлена на линзе'}</span>`
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)host.animate([{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],{duration:480})
}
})()
