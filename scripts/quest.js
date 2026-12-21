;(()=>{
const canvas=$('#world'),ctx=canvas.getContext('2d'),box=$('.quest')
const paths=[
 {title:'Техник',place:'Бетонная стена',task:'Пройдите сквозь бетон. Найдите три зоны сжатия и решите, где начать проверку.',points:[[20,49,32,'Левая панель'],[41,35,58,'Перемычка'],[62,56,94,'Стык плит'],[80,40,47,'Правая панель']]},
 {title:'Турист',place:'Каменный свод',task:'Летите внутри свода и зажгите обе опоры. Свет покажет, как камень держит вес арки.',points:[[17,58,86,'Левая опора'],[38,40,54,'Левое ребро'],[55,30,31,'Вершина свода'],[80,54,78,'Правая опора']]}
]
const dock=$('#dock')
 let loaded=false
 let role=0,mode='intro',point=0,gaze=[.5,.5],start=0,frame=0,last=0,vis=false
const route=()=>paths[role],data=()=>route().points[point]
const button=(id,label)=>'<button data-cmd="'+id+'">'+label+'</button>'
function choose(i){
 role=i
 $('#begin').textContent='Приложить линзу'
 $('.routes small').textContent='Обмен длится 60 секунд. Камера не нужна.'
 $('.routes p').textContent=route().task
 document.querySelectorAll('.roles button').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.role===i))
}
choose(0)
$('.roles').onclick=e=>{if(e.target.dataset.role)choose(+e.target.dataset.role)}
const retry=()=>enter('ready'),leave=()=>enter('intro')
const journeys=[concreteSurvey(box,ctx,reduced,leave,result),vaultWalk(box,ctx,reduced,leave,result)]
const clock=document.createElement('time')
clock.className='limit';clock.hidden=true;stage.append(clock)
let deadline=0,timer=0
function result(summary,timeout=false){
 clearTimeout(timer);clock.hidden=true
 mode='offer';dock.className='offer';dock.style.translate=''
 box.className='quest offer'
 const kit=role?'Полевой':'Базовый',price=role?'18 900':'14 900'
 const url=role?'order.html?kit=field&from=tourist':'order.html?kit=base&from=tech'
 const heading=timeout?'Минута истекла':role?'Обе опоры<br>зажглись':'Сильнее всего<br>сжат стык плит'
 const reason=role?'В полевом комплекте есть крепление для каменной кладки. Пригодится в следующем соборе.':'Для следующей бетонной стены хватит базового комплекта.'
 box.innerHTML=`<div class="outcome"><small>${role?'Турист':'Техник'} / ${timeout?'Время вышло':'Обмен завершён'}</small><h2>${heading}</h2><p>${summary}</p></div>
 <div class="afterimage"><img class="original" src="images/lens.png" alt="Параллакс"></div>
 <div class="offer-actions"><small>Параллакс / ${kit}</small><p>${reason}</p>
 <a class="buy" href="${url}">Выбрать комплект <b>${price} ₽</b></a>
 <div><button data-cmd="again">Новый обмен</button><button data-cmd="exit">Сменить роль</button></div></div>`
 box.focus({preventScroll:true})
 if(!reduced)box.animate([{opacity:0},{opacity:1}],{duration:680})
}
function expired(){
 if(mode!=='live'||journeys[role].done)return
 result(journeys[role].summary(),true)
}
function tick(){
 if(journeys[role].done){clock.hidden=true;clearTimeout(timer);return}
 const left=Math.ceil((deadline-performance.now())/1000)
 if(left<=0){expired();return}
 clock.hidden=false
 const stamp=left>=60?'01:00':'00:'+String(left).padStart(2,'0')
 if(clock.textContent!==stamp)clock.textContent=stamp
 clock.style.setProperty('--remaining',Math.min(1,left/60))
 clock.classList.toggle('urgent',left<=10)
}
$('#begin').onclick=()=>{point=role?2:0;retry()}
let drag=null,position=[.5,.5],target=[.5,.5],lockAt=0,armed=false
function place(){
 dock.style.translate=((position[0]-.5)*stage.clientWidth)+'px '+((position[1]-.5)*stage.clientHeight)+'px'
}
function enter(next){
 clearTimeout(timer);clock.hidden=true
 drag=null;lockAt=0;armed=false
 box.classList.toggle('aligning',next==='ready')
 if(next!=='live')dock.style.translate=''
 box.classList.remove('offer','depthwalk','vaultwalk','transmitting')
 mode=next
 if(next==='ready'&&!loaded){
  loaded=true
  import('./model.js?v=11').then(m=>m.run([0,0],[0,0],reduced,true,dock))
 }
 dock.className=next
 dock.dataset.land=next==='live'?'.78':'0'
 stage.classList.toggle('playing',next!=='intro')
 box.classList.toggle('live',next==='live')
 if(next==='intro'){box.innerHTML='';$('#begin').focus({preventScroll:true});return}
 if(next==='ready'){
  const p=data()
  target=[.22+p[0]*.0056,.24+p[1]*.0036]
  position=[target[0]<.5?.7:.3,.59]
  place()
  box.innerHTML='<div class="mission"><small>'+route().title+' / 60 секунд</small><h2>'+(role?'Вход в свод':'Вход в бетон')+'</h2></div><div class="reticle" style="left:'+target[0]*100+'%;top:'+target[1]*100+'%"><i></i><span>+</span></div><div class="controls"><p>Перетащите линзу в кольцо и задержите на секунду.</p><div>'+button('exit','К ролям')+'</div></div>'
 }
 if(next==='live'){
  if(!reduced)stage.animate([0,-3,6,-5,3,-2,0].map((x,i)=>({transform:'translate('+x+'px,'+x*.6+'px)',filter:i===2?'contrast(1.7)':'contrast(1)'})),{duration:380,delay:430})
  start=performance.now();deadline=start+65300
  timer=setTimeout(expired,65300)
  journeys[role].start()
  box.classList.add('transmitting')
 }
 box.focus({preventScroll:true})
 if(!reduced&&next!=='timeout')box.animate([{opacity:0},{opacity:1}],{duration:480})
}
box.onclick=e=>{
 if(e.target.dataset.cmd==='exit')leave()
 if(e.target.dataset.cmd==='again')retry()
}
function aimAt(e){
 const r=stage.getBoundingClientRect()
 position=[clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]
 place();armed=true
}
box.onpointerdown=e=>{
 if(mode==='live')return journeys[role].down(e)
 if(mode!=='ready'||e.target.closest('button,a')||e.button!==0)return
 const r=stage.getBoundingClientRect()
 if(Math.hypot(e.clientX-r.left-position[0]*r.width,e.clientY-r.top-position[1]*r.height)>Math.max(64,Math.min(r.width,r.height)*.17))return
 box.focus({preventScroll:true})
 drag=e.pointerId;box.setPointerCapture(drag);aimAt(e)
}
box.onpointerup=e=>{journeys[role].release();if(e.pointerId===drag)drag=null}
box.onpointercancel=()=>{journeys[role].release();drag=null;armed=false;lockAt=0}
box.onpointermove=e=>{
 if(mode==='live')return journeys[role].move(e)
 if(mode==='ready'&&drag===e.pointerId){aimAt(e);return}
}
box.onkeyup=e=>{if(mode==='live')journeys[role].keyup?.(e)}
window.addEventListener('blur',()=>{if(mode==='live')journeys[role].release()})
box.onkeydown=e=>{
 if(box.classList.contains('transmitting')){if(e.key==='Escape')leave();return}
 if(mode==='live')return journeys[role].key(e)
 if(e.key==='Escape'){leave();return}
 if(mode==='ready'&&e.key.startsWith('Arrow')){
  e.preventDefault()
  const axis=+(/Up|Down/.test(e.key))
  position[axis]=clamp(position[axis]+(/Right|Down/.test(e.key)?.035:-.035))
  place();armed=true;return
 }
}
const tau=2*Math.PI
// Two wavefronts share a bundle, with opposite transmission directions.
function nerve(w,h,elapsed){
 const t=clamp((elapsed-1250)/4050),s=Math.min(w,h)
 const alpha=fade(t,0,.2)*(1-fade(t,.83,1))
 if(alpha<=0)return
 const c=ctx
 c.save();c.scale(1/w,1/h);c.globalAlpha=alpha
 c.fillStyle='#040404';c.fillRect(0,0,w,h)
 const x=w*.5,y=h*.48
 function fiber(i,u){
  const k=i/65,a=k*6.28+u*3+(reduced?0:t*1.6)
  const r=s*(.038+.38*Math.abs(2*u-1)**2)*(.6+.4*Math.sin(i*53))
  return [x+Math.sin(a)*r+s*.072*Math.sin(u*6.28),h*(.2+.56*u)+Math.cos(a)*r*.23]
 }
 c.globalCompositeOperation='lighter'
 for(let i=0;i<130;i++){
  c.beginPath()
  for(let n=0;n<=48;n++)c.lineTo(...fiber(i,n/48))
  c.strokeStyle=i%6?'#ffffff30':'#ffffff88';c.lineWidth=i%6?.65:1.2;c.stroke()
  const u=(t-.1)*1.25-(i%10)*.008
  if(u>0&&u<1){
   const [a,b]=fiber(i,i%2?u:1-u)
   c.fillStyle='#ffffffaa';c.fillRect(a,b,1.8,1.8)
   c.fillStyle='#ffffff10';c.fillRect(a-3,b-3,8,8)
  }
 }
 const radius=s*(.05+.28*Math.abs(.5-t))
 const glow=c.createRadialGradient(x,y,0,x,y,radius*2)
 glow.addColorStop(0,'rgba(255,255,255,'+(.3+.62*Math.exp(-80*(t-.54)**2))+')')
 glow.addColorStop(1,'#fff0');c.fillStyle=glow;c.fillRect(0,0,w,h)
 c.strokeStyle='#fffa';c.beginPath();c.arc(x,y,radius,0,tau);c.stroke()
 c.textAlign='center';c.fillStyle='white';c.font='16px G, sans-serif'
 c.fillText('Ваш взгляд уходит в стену',x,.17*h)
 c.fillText('Вы чувствуете вес '+(role?'свода':'бетона'),x,.83*h)
 c.font='12px M, monospace';c.fillText('ЗРИТЕЛЬНЫЙ НЕРВ',x,.89*h)
 c.restore()
}
function draw(ms){
 frame=requestAnimationFrame(draw)
 if(current<11.5&&mode==='ready'){lockAt=0;armed=false}
 if(current<10.35||!vis||ms-last<30)return
 last=ms
 const w=stage.clientWidth,h=stage.clientHeight,d=Math.min(devicePixelRatio,1.5)
 if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){canvas.width=w*d;canvas.height=h*d}
 ctx.setTransform(w*d,0,0,h*d,0,0)
 ctx.clearRect(0,0,1,1)
 if(mode==='offer')return
 const live=mode==='live',t=live?clamp((ms-start)/12000):0
 if(mode==='ready'){
  const distance=Math.hypot((position[0]-target[0])*w,(position[1]-target[1])*h)
  const aligned=armed&&distance<Math.max(33,Math.min(w,h)*.085)
  lockAt=aligned?(lockAt||ms):0
  const charge=aligned?clamp((ms-lockAt)/900):0
  if(aligned){position=position.map((v,i)=>v+(target[i]-v)*charge*.32);place()}
  dock.dataset.land=(charge*.78).toFixed(2)
  $('.reticle').style.setProperty('--charge',charge*360+'deg')
  const hint=aligned?'Контакт '+Math.round(charge*100)+'%. Держите линзу в кольце.':drag!==null?'Совместите центр линзы с крестом.':'Перетащите линзу в кольцо и задержите на секунду.'
  const line=$('.controls p')
  if(line.textContent.replaceAll('\u00a0',' ')!==hint)line.textContent=hint
  if(charge===1){enter('live');return}
 }
 if(live){
  const approach=1-fade(t,.07,.17)
  position=[.5+(target[0]-.5)*approach,.5+(target[1]-.5)*approach]
  place()
  dock.dataset.land=(.78+.22*fade(t,0,.04)).toFixed(3)
  if(current<11.5){leave();return}
  if(ms-start<5300&&t>=.2){
   if(ms-start>4600)journeys[role].paint(w,h,ms,1)
   nerve(w,h,ms-start)
   return
  }
  if(t>=.2){
   if(box.classList.contains('transmitting')){box.classList.remove('transmitting');box.focus({preventScroll:true})}
   tick()
   if(mode==='live')journeys[role].paint(w,h,ms,1)
   return
  }
 }
 const zoom=fade(t,.07,.2),p=data()
 ctx.save()
 const z=1+zoom*1.25
 if(mode==='ready'&&!reduced)ctx.translate((.5-position[0])*.045,(.5-position[1])*.035)
 ctx.translate(.5+zoom*(.5-gaze[0])*.55,.5+zoom*(.5-gaze[1])*.55)
 ctx.scale(z,z);ctx.translate(-.5+zoom*(.5-p[0]/100),-.5+zoom*(.5-p[1]/100))
 const phase=reduced?0:ms*.00029
 function line(alpha,width=1){ctx.lineWidth=width/w;ctx.strokeStyle='rgba(236,236,236,'+alpha+')';ctx.stroke()}
 // Ribbed vault and shuttered concrete share the same perspective centre.
 for(let i=0;i<36;i++){
  const depth=i/36,span=.66*(1-depth)**2+.02
  ctx.beginPath()
  if(role){
   ctx.moveTo(.5-span,.99);ctx.lineTo(.5-span,.53)
   ctx.bezierCurveTo(.5-span,.53-span*.58,.5-span*.33,.53-span,.5,.53-span*1.17)
   ctx.bezierCurveTo(.5+span*.33,.53-span,.5+span,.53-span*.58,.5+span,.53)
   ctx.lineTo(.5+span,.99)
  }else ctx.rect(.5-span,.5-span*.67,span*2,span*1.34)
  line(i%4===0?.52:.16,i%4===0?1.6:.62)
 }
 for(let i=0;i<60;i++){
  ctx.beginPath();ctx.moveTo(.5,.51);ctx.lineTo(.5+Math.cos(i*tau/60),.51+Math.sin(i*tau/60));line(.12)
 }
 for(let j=0;j<4;j++){
  const [x,y,a]=route().points[j]
  for(let i=-16;i<=16;i++){
   ctx.beginPath()
   ctx.moveTo(.5+i*.021,-.08)
   ctx.bezierCurveTo(x/100+.23*Math.sin(j+i*.05),.19,x/100+i*.003,y/100-.09,x/100+i*(.009-a*.00008),y/100)
   ctx.quadraticCurveTo(x/100+i*.004,.77,x/100+.15*Math.sin(j+i*.03),1.1)
   line((.12+.19*(.5+.5*Math.sin(phase*5+i*.17)))*(live&&j!==point?.25:1),i%4?.6:1.55)
  }
 }
 ctx.restore()
 // Contact waves follow the same leg angles and camera span as the model.
 if(live&&!reduced&&t<.14){
  const k=Math.min(dock.clientWidth/5.82,dock.clientHeight/4.3)*.46
  ctx.save();ctx.scale(1/w,1/h)
  for(const a of [.52,Math.PI-.52,Math.PI+.61,-.61]){
   const x=w*position[0]+2.35*k*Math.cos(a),y=h*position[1]-2.35*k*Math.sin(a)
   for(let j=0;j<2;j++){
    const u=clamp((t-.034-.014*j)/.083)
    if(!u||u===1)continue
    ctx.beginPath();ctx.arc(x,y,k*(.16+1.5*Math.sqrt(u)),0,tau)
    ctx.lineWidth=1+3*(1-u)**4;ctx.strokeStyle='rgba(255,255,255,'+(1-u)+')';ctx.stroke()
   }
  }
  ctx.restore()
 }
 if(live)nerve(w,h,ms-start)
}
new IntersectionObserver(([e])=>{
 vis=e.isIntersecting
 if(vis){cancelAnimationFrame(frame);frame=requestAnimationFrame(draw)}
 else{cancelAnimationFrame(frame);if(mode==='live')leave()}
}).observe(stage)
})()
