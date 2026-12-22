const menuButton=document.querySelector('#menu')
function closeMenu(){
 document.querySelector('header').classList.remove('open')
 menuButton.setAttribute('aria-expanded','false')
}
document.addEventListener('keydown', e=>{if(e.key==='Escape')closeMenu()})
menuButton.onclick=()=>menuButton.setAttribute('aria-expanded',document.querySelector('header').classList.toggle('open'))
document.querySelector('nav').onclick=()=>{document.querySelector('header').classList.remove('open');menuButton.setAttribute('aria-expanded','false')}
if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&window.Lenis){
 window.glide=new Lenis({lerp:.1,smoothWheel:true,wheelMultiplier:.9,autoRaf:true,anchors:false})
 if(window.ScrollTrigger)glide.on('scroll',()=>ScrollTrigger.update())
}
const paper=document.createElement('div')
paper.className='paper'
paper.setAttribute('aria-hidden','true')
paper.innerHTML='<i></i><b></b>'
document.body.append(paper)
const form=document.querySelector('form')
if(form){
 const pane=document.querySelector('#optics'),aim=[0,0]
 const holder=pane.parentElement
 let start=null
 holder.addEventListener('resetview',()=>{aim[0]=aim[1]=0})
 pane.onpointerdown=e=>{
  start=[e.clientX,e.clientY,...aim];pane.setPointerCapture(e.pointerId)
 }
 pane.onpointermove=e=>{
  if(!start)return
  const dx=e.clientX-start[0],dy=e.clientY-start[1]
  aim[0]=start[2]+dx*.011
  const companion=['scale','case'].includes(holder.dataset.view)
  if(companion)aim[0]=Math.max(-1.25,Math.min(1.25,aim[0]))
  aim[1]=Math.max(companion?-.57:-2.1,Math.min(companion?.5:2.1,start[3]+dy*(companion?.007:.04)))
 }
 pane.onlostpointercapture=()=>start=null
 import('./model.js?v=21').then(m=>m.run([0,0],aim,matchMedia('(prefers-reduced-motion: reduce)').matches,true)).catch(()=>{
  holder.querySelector('.views').hidden=true
  holder.classList.remove('spin')
  holder.dataset.view='lens'
  holder.querySelector('#plate').innerHTML='<span>Размах опор 120 мм. Для вращения нужен WebGL.</span>'
 })
}
if(window.glide){
 document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]')
  if(!link||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return
  const destination=document.getElementById(link.hash.slice(1))
  if(!destination)return
  closeMenu()
  e.preventDefault()
  history.replaceState(null,'',link.hash)
  glide.scrollTo(destination,{duration:1.15,force:true})
 })
}
const fine=matchMedia('(pointer:fine)'),quiet=matchMedia('(prefers-reduced-motion: reduce)')
const pointer=document.createElement('span')
pointer.hidden=true;pointer.className='pointer';document.body.append(pointer)
const targets='a,button,label,input'
addEventListener('pointermove',e=>{
 if(!fine.matches||quiet.matches)return
 pointer.style.transform='translate3d('+e.clientX+'px,'+e.clientY+'px,0)'
 pointer.classList.toggle('locked',!!e.target.closest(targets))
 pointer.hidden=false
})
document.documentElement.onpointerleave=()=>pointer.hidden=true
// A transient glyph layer leaves live labels, focus and accessible names intact.
function decode(e){
 const el=e.target.closest('a,button')
 if(!el||!el.closest('nav,.logo,#pulse,#menu,.annotation a')||quiet.matches||el.hasAttribute('data-code')||el.disabled||el.textContent.length<3||(e.relatedTarget instanceof Node&&el.contains(e.relatedTarget)))return
 const text=el.textContent,marks='ⅩØ╱#±⌖∆░01ЖШ'
 const start=performance.now()
 const named=el.hasAttribute('aria-label')
 if(!named)el.setAttribute('aria-label',text)
 function animate(t){
  const n=(t-start)/420
  if(n>=1||!el.isConnected||text!==el.textContent){el.removeAttribute('data-code');if(!named)el.removeAttribute('aria-label');return}
  el.dataset.code=Array.from(text,(c,i)=>i<text.length*n||c===' '?c:marks[Math.floor(Math.random()*marks.length)]).join('')
  requestAnimationFrame(animate)
 }
 animate(start)
}
document.addEventListener('pointerover',decode);document.addEventListener('focusin',decode)
const guide=document.querySelector('.guide')
if(guide){
 const diagram=guide.querySelector('.diagram')
 // Leave room for both ends of the wave and for the illuminated pulse.
 const lines=Array.from({length:43},(_,j)=>{
  const t=(j-21)/21, x=200+t*159, edge=13+41*t*t
  const path='M'+x+' '+edge+' C'+x+' 116 '+(200+t*12)+' 133 '+(200+t*12)+' 200 S'+x+' 282 '+x+' '+(400-edge)
  return '<path pathLength="100" d="'+path+'"/>'
 }).join('')
 const show=i=>{
  diagram.innerHTML=[
   '<img src="images/lens.webp" alt=""><div class="sweep"></div>',
   '<svg viewBox="0 0 400 400" fill="none" stroke="white"><g opacity=".36">'+lines+'</g><g class="wave">'+lines+'</g><circle cx="200" cy="200" r="34" stroke-opacity=".7"/></svg>',
   '<div class="retina"></div>'
  ][i]
  if(!quiet.matches)diagram.animate([{opacity:0,scale:'.9'},{opacity:1,scale:'1'}],{duration:700})
 }
 show(0)
 guide.querySelectorAll('details').forEach((el,i)=>{
  const summary=el.querySelector('summary')
  summary.onclick=e=>{
   e.preventDefault()
   if(el.busy)return
   const close=el.open
   const start=el.offsetHeight
   el.open=true
   if(!close){
    for(const other of guide.querySelectorAll('details'))if(other!==el)other.open=false
    show(i)
   }
   else {
    const others=[...guide.querySelectorAll('details')]
    const current=others.findIndex(item=>item!==el&&item.open)
    show(Math.max(0,current))
   }
   const end=close?summary.offsetHeight:el.offsetHeight
   el.busy=true
   el.animate([{height:start+'px'},{height:end+'px'}],{duration:quiet.matches?0:450,easing:'cubic-bezier(.22,.7,.25,1)'}).onfinish=()=>{el.open=!close;el.busy=false}
  }
 })
}
if(!quiet.matches){
 const mist=document.createElement('canvas')
 mist.className='mist';document.body.append(mist)
 const c=mist.getContext('2d'),cloud=[]
 const resize=()=>{mist.width=innerWidth/2;mist.height=innerHeight/2}
 resize();addEventListener('resize',resize)
 let next=0,frame=0
 function drift(t){
  c.clearRect(0,0,mist.width,mist.height)
  for(const a of cloud){
   const f=(t-a.t)/1300
   if(f<0||f>1)continue
   const x=a.x+f*a.v,y=a.y-34*f,r=21+72*f
   let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(224,224,224,'+.11*(1-f)+')');g.addColorStop(1,'transparent')
   c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
   if(a.glyph){c.fillStyle='rgba(255,255,255,'+.52*(1-f)+')';c.font='8px M';c.fillText(f<.3?'Ø':'╱',x,y)}
  }
  while(cloud.length&&t-cloud[0].t>1300)cloud.shift()
  frame=cloud.length?requestAnimationFrame(drift):0
 }
 addEventListener('pointermove',e=>{
  let t=performance.now()
  if(t<next||e.target.closest('button,a,summary,input,.walk,.pad'))return
  next=t+44;cloud.push({x:e.clientX/2,y:e.clientY/2,t,v:Math.random()*65-32,glyph:Math.random()<.24})
  if(!frame)frame=requestAnimationFrame(drift)
 })
}
document.body.insertAdjacentHTML('beforeend','<svg width="0" height="0" style="position:absolute"><defs><filter id="keyBlack" color-interpolation-filters="sRGB"><feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 4 4 4 1 -1"/></filter></defs></svg>')
const keyPhoto=()=>document.querySelectorAll('.original,.diagram img').forEach(el=>el.style.filter='contrast(1.34) brightness(1.45) url(#keyBlack)');keyPhoto();if(guide)new MutationObserver(keyPhoto).observe(guide.querySelector('.diagram'),{childList:true})
// Keep short Russian words attached to the following word, including dynamic captions.
function bindWords(node){
 if(node.nodeType===3){
  if(node.parentElement?.closest('p,h1,h2,h3,small,summary,button,a,output,legend,label,em,strong,span')){
   const s=node.data.replace(/(^|[\s«(„])(вдоль|сквозь|между|внутри|после|без|из-под|около|вокруг|вместо|где|пока|по|либо|подо|чтобы|ни|рядом|в|во|к|ко|и|а|от|из|на|для|с|со|о|об|по|не|за|до|но|у|под|над|без|или|как|через|при|из-за|перед|то|что|же|вы|её) +(?=\S)/giu,'$1$2\u00a0')
   if(s!==node.data)node.data=s
  }
 }else if(node.nodeType===1&&!node.matches('script,style,svg,canvas'))node.childNodes.forEach(bindWords)
}
bindWords(document.body)
new MutationObserver(records=>records.forEach(r=>r.type==="characterData"?bindWords(r.target):r.addedNodes.forEach(bindWords))).observe(document.body,{subtree:true,childList:true,characterData:true})
for(const el of document.querySelectorAll('.scope')){
 let marks=''
 for(let i=0;i<120;i++)marks+='<path transform="rotate('+i*3+' 300 300)" d="M300 15v'+(i%10?i%5?4:9:20)+'"/>'
 el.innerHTML='<svg viewBox="0 0 600 600" fill="none" stroke="currentColor" stroke-width=".8">'+marks+'<circle cx="300" cy="300" r="272" stroke-opacity=".48"/><circle cx="300" cy="300" r="232" stroke-dasharray="2 9"/><path d="M0 300H600M300 0V600" stroke-opacity=".32"/><path d="M28 306v-12m544 12v-12M294 28h12M294 572h12" stroke-width="2"/></svg>'
}
