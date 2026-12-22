const $=s=>document.querySelector(s), reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const stage=$('.stage'),story=$('#home'),progress=[0,0],mouse=[0,0]
const clamp=v=>Math.min(1,Math.max(0,v))
const fade=(v,a,b)=>{let x=clamp((v-a)/(b-a));return x*x*(3-2*x)}
const layers=[
 ['.opening',-2,-1,.12,.66],['.palm',-2,-1,0,1.08],
 ['.concrete',0,1.02,1.35,2.52],['.survey',.44,.94,1.43,1.96],
 ['#scanField',.45,.95,1.55,2.15],['#optics',1.45,2.27,10.95,12.24],
 ['.parts',1.76,2.16,5.56,6.12],['.axon',5.95,6.46,10.6,11.3],
 ['#world',10.72,11.86,21,22],['.walk',11.85,12.39,21,22]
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
 ['Зрительный нерв','Линза переводит сжатие бетона в свет. Отправьте сигнал, чтобы увидеть показание сканера.'],
 ['Входящий сигнал','Чем сильнее сжатие, тем плотнее линии.'],
 ['Обратный сигнал','Стена получает ваш взгляд.'],
 ['Минута обмена','Внутри стены сравните сжатие бетона в трёх точках. На замеры есть минута.']
]
const scanner = createScanner(reduced)
const wall = createWalk(story, stage, scanner.stats, reduced)
const links = Array.from(document.querySelectorAll('nav a[href^="#"]'))
stage.onpointermove=e=>{mouse[0]=e.clientX/innerWidth-.5;mouse[1]=e.clientY/innerHeight-.5
 if (!reduced && current < 1) {
  $('.grip').style.translate = (mouse[0]*12)+'px '+(mouse[1]*9)+'px'
  $('.scope').style.translate = (-mouse[0]*21)+'px '+(-mouse[1]*18)+'px'
 }
}
const pulse=$('#pulse')
const signal=$('.signal')
let receipt
function clearSignal(){
 clearTimeout(receipt)
 signal.replaceChildren()
 pulse.disabled=false
 progress[2]=0
}
pulse.onclick=()=>{
 const {seen,level=1}=scanner.stats
 const result=['Слабое сжатие','Среднее сжатие','Сильное сжатие'][level]
 const detail=['Линии далеко друг от друга.','Линии сближаются.','Линии почти слились.'][level]
 const caption=document.createElement('small')
 const reading=document.createElement('strong')
 const explain=document.createElement('span')
 caption.textContent=seen?'Последняя точка сканера':'Пример сигнала'
 reading.textContent='Сигнал идёт к глазу'
 signal.replaceChildren(caption,reading)
 pulse.disabled=true
 progress[2]=performance.now()
 receipt=setTimeout(()=>{
  reading.textContent=result
  explain.textContent=detail
  signal.append(explain)
  pulse.disabled=false
  if(!reduced)signal.animate([{opacity:.4,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:320})
 },reduced?0:1650)
}
const revealGroups=['.survey','.parts','.axon']
function lift(nodes){
 if(reduced)return
 Array.from(nodes).forEach((el,i)=>{
  el._arrival?.cancel()
  el._arrival=el.animate([{opacity:0,translate:'0 24px',filter:'blur(6px)'},{opacity:1,translate:'0 0',filter:'blur(0px)'}],{duration:680,delay:i*85,easing:'cubic-bezier(.19,.8,.24,1)',fill:'backwards'})
 })
}
lift(document.querySelectorAll('.headline h1,.headline p,.explore'))
let current=-1,part=-1,packet=-1
function advance(){
 const v = Math.max(0,-story.getBoundingClientRect().top / (stage.offsetHeight*.75))
 if(current===v)return
 if(v>=12.4 && current>=12.4){current=v;wall.update(v);return}
 current=v
 if(progress[2] && (v<5.95 || v>11.3))clearSignal()
 const section = v<.76?-1:v<2?0:v<6.2?1:v<11.95?2:3
 for (const [i,link] of links.entries()) {
  if (i===section) link.setAttribute('aria-current','location')
  else link.removeAttribute('aria-current')
 }
 for(let [el,a,b,c,d] of layers){
  let alpha=fade(v,a,b)*(1-fade(v,c,d))
  if(!reduced&&alpha&&revealGroups.some(q=>el.matches(q))){
   const reveal=fade(v,a,b)
   el.querySelectorAll('h2,.reading,.trace,.annotation').forEach((node,i)=>{
    const amount=fade(reveal,.07*i,.75+.07*i)
    node.style.transform='translateY('+((1-amount)*31)+'px)'
    node.style.opacity=amount
    node.style.filter=amount>=1?'none':'blur('+((1-amount)*5)+'px)'
   })
  }
  el.style.opacity=alpha
  el.style.visibility=alpha?'visible':'hidden'
  el.inert=alpha<.45
  if(!reduced&&alpha&&el.matches('.opening,.parts,.axon,.survey'))el.style.translate='0 '+((1-fade(v,a,b)-fade(v,c,d))*10)+'svh'
 }
 if(!reduced){
  $('.palm').style.transform='scale('+(1+1.15*fade(v,0,1.1))+')'
  $('.concrete').style.transform='scale('+(1+.6*fade(v,1,2.45))+')'
 }
 scanner.update(v>.45&&v<2.15)
 wall.update(v)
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
  $('.trace small').textContent=['Линза → Глаз','Стена → Человек','Человек → Стена','Вход в бетон'][i]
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
function loadLens(){return import('./model.js?v=21').then(m=>m.run(progress,mouse,reduced)).catch(console.warn)}
// The opening is entirely 2D. Start WebGL on the way to the scanner.
if(scrollY || (location.hash && location.hash!=='#home'))loadLens()
else addEventListener('scroll',loadLens,{once:true,passive:true})
