const $=s=>document.querySelector(s), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function field(arch=false,side=0){
 let paths=''
 for(let i=-48;i<=48;i++){
 let d=''
 for(let j=0;j<=80;j++){
 let t=j/80,x=arch?500+(330+i*3)*Math.sin((t-.5)*Math.PI):500+side*220+i*(4+7*Math.abs(t-.45))+65*Math.sin(t*7+i*.02),y=arch?850-(700+i*3)*Math.cos((t-.5)*Math.PI)+side*x*.18:t*900
 d+=(j?'L':'M')+Math.round(x)+' '+Math.round(y)
 }
 paths+='<path d="'+d+'" stroke-width="'+(i%8?1:3)+'"/>'
 }
 return '<svg viewBox="0 0 1000 900" preserveAspectRatio="none" fill="none" stroke="white">'+paths+'</svg>'
}
const stage=$('.stage'),story=$('#home'),progress=[0,0],mouse=[0,0]
const clamp=v=>Math.min(1,Math.max(0,v))
const fade=(v,a,b)=>{let x=clamp((v-a)/(b-a));return x*x*(3-2*x)}
const layers=[
 ['.opening',-2,-1,.12,.66],['.palm',-2,-1,0,1.08],
 ['.concrete',0,1.02,1.35,2.52],['.survey',.44,.94,1.43,1.96],
 ['.pressure',.45,.95,1.55,2.24],['#optics',1.45,2.27,10.45,11.98],
 ['.parts',1.76,2.16,5.56,6.12],['.axon',5.95,6.46,10.6,11.3],
 ['#world',10.38,11.73,15,16],['.routes',11.1,11.88,15,16],
 ['.quest',11.1,11.88,15,16]
].map(([q,...t])=>[$(q),...t])
const captions=[
 ['Опоры','Четыре лапы цепляются за неровности бетона.'],
 ['Контактное кольцо','Считывает сжатие в точке касания.'],
 ['Дуга','Замыкает связь между глазом и стеной.'],
 ['Обод','Поворачивается и освобождает мембрану.'],
 ['Купол','Защищает оптические волокна.'],
 ['Волокна','Собирают давление в световой сигнал.']
]
const messages=[
 ['Зрительный нерв','Сигнал идёт по волокнам к глазу.'],
 ['Входящий сигнал','Чем сильнее сжатие, тем плотнее линии.'],
 ['Обратный сигнал','Стена получает ваш взгляд.'],
 ['Минута обмена','У каждого здания свой взгляд. Какой вы откроете следующим?']
]
const pad=$('.pad'),sample=$('#sample'),read=$('.reading output')
let x=.32,y=.48,last=null,value
$('.pressure').innerHTML=field()
function inspect(){
 const px=pad.offsetLeft+x*pad.offsetWidth,py=pad.offsetTop+y*pad.offsetHeight
 stage.style.setProperty('--pos',px+'px');stage.style.setProperty('--py',py+'px')
 value=Math.round(12+82*Math.exp(-((px/stage.clientWidth-.5-.065*Math.sin(py/stage.clientHeight*7))**2*65+(py/stage.clientHeight-.45)**2*12)))
 read.textContent='Сжатие: '+value+' / 100. '+(last===null?'Ведите линзу по бетону.':value===last?'Сдвиньте линзу для сравнения.':(value>last?'Сильнее':'Слабее')+' на '+Math.abs(value-last))
}
sample.onclick=()=>{last=value;inspect();sample.textContent='Обновить отклик'}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);pad.onpointermove(e)}
pad.onpointermove=e=>{
 const b=pad.getBoundingClientRect()
 x=clamp((e.clientX-b.left)/b.width);y=clamp((e.clientY-b.top)/b.height);inspect()
}
pad.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault();x=clamp(x+.05*((e.key==='ArrowRight')-(e.key==='ArrowLeft')));y=clamp(y+.05*((e.key==='ArrowDown')-(e.key==='ArrowUp')));inspect()
}
addEventListener('resize',inspect);inspect()
stage.onpointermove=e=>{mouse[0]=e.clientX/innerWidth-.5;mouse[1]=e.clientY/innerHeight-.5}
$('#pulse').onclick=()=>{
 progress[2]=performance.now()
 $('#pulse').textContent='Импульс идёт по нерву'
 clearTimeout(window.reply)
 window.reply=setTimeout(()=>{$('#pulse').textContent='Повторить импульс'},1650)
}
const revealGroups=['.survey','.parts','.axon','.routes']
function lift(nodes){
 if(reduced)return
 Array.from(nodes).forEach((el,i)=>{
  el._arrival?.cancel()
  el._arrival=el.animate([{opacity:0,translate:'0 24px',filter:'blur(6px)'},{opacity:1,translate:'0 0',filter:'blur(0px)'}],{duration:680,delay:i*85,easing:'cubic-bezier(.19,.8,.24,1)',fill:'backwards'})
 })
}
lift(document.querySelectorAll('.headline small,.headline h1,.compact,.purchase,.intro'))
let current=-1,part=-1,packet=-1
function advance(){
 const v=clamp(-story.getBoundingClientRect().top/(story.offsetHeight-stage.offsetHeight))*12.4
 if(current===v)return
 current=v
 $('.thread i').style.transform='scaleX('+v/12.4+')'
 for(let [el,a,b,c,d] of layers){
  let alpha=fade(v,a,b)*(1-fade(v,c,d))
  if(!reduced&&alpha&&revealGroups.some(q=>el.matches(q))){
   const reveal=fade(v,a,b)
   el.querySelectorAll('h2,.reading,.roles,.routes p,#begin,.trace,.annotation').forEach((node,i)=>{
    const amount=fade(reveal,.07*i,.75+.07*i)
    node.style.transform='translateY('+((1-amount)*31)+'px)'
    node.style.opacity=amount
    node.style.filter=amount>=1?'none':'blur('+((1-amount)*5)+'px)'
   })
  }
  el.style.opacity=alpha
  el.style.visibility=alpha?'visible':'hidden'
  el.inert=alpha<.45
  if(!reduced&&alpha&&el.matches('.opening,.parts,.axon,.survey,.routes'))el.style.translate='0 '+((1-fade(v,a,b)-fade(v,c,d))*10)+'svh'
 }
 if(!reduced){
  $('.palm').style.transform='scale('+(1+.92*fade(v,0,1.1))+')'
  $('.concrete').style.transform='scale('+(1+.6*fade(v,1,2.45))+')'
 }
 progress[0]=clamp((v-2.27)/3.93);progress[1]=clamp((v-6.2)/5.65)
 const k=[.14,.28,.39,.52,.67].filter(x=>progress[0]>x).length
 if(part!==k){
  part=k
  $('.annotation small').textContent='0'+(k+1)+' / 06'
  $('.annotation strong').textContent=captions[k][0]
  $('.annotation p').textContent=captions[k][1]
  lift(document.querySelectorAll('.annotation small,.annotation strong,.annotation p'))
 }
 const i=Math.min(3,Math.floor(progress[1]*4.7))
 if(i!==packet){
  packet=i
  $('.trace small').textContent=['Линза → Глаз','Стена → Человек','Человек → Стена','Разрыв связи'][i]
  $('.trace h2').textContent=messages[i][0];$('.trace p').textContent=messages[i][1]
  const wave=$('.trace path')
  wave.setAttribute('d',Array.from({length:301},(_,x)=>(x?'L':'M')+x+' '+(22+Math.sin(x*.45+i)*Math.cos(.05*x)*Math.exp(-((x-55-i*56)**2)/2100)*21)).join(''))
  if(!reduced){
   lift(document.querySelectorAll('.trace small,.trace h2,.trace p'))
   wave.animate([{strokeDashoffset:750},{strokeDashoffset:0}],{duration:950})
  }
 }
}
addEventListener('scroll',advance,{passive:true});addEventListener('resize',advance);addEventListener('pageshow',advance);advance()
import('./model.js?v=10').then(m=>m.run(progress,mouse,reduced)).catch(console.warn)
