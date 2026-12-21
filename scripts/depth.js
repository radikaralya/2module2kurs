// Orthographic controls, perspective projection. Coordinates in centimetres.
function concreteSurvey(box,ctx,reduced,leave,result){
 const stops=[[-4,2,5,32,'Панель'],[3,-3,15,94,'Стык плит'],[-2,-4,25,58,'Перемычка']]
 const limit=(v,min,max)=>Math.max(min,Math.min(v,max))
 let cam,goal,found,grab,active,done,last,echo
 let seed=783
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 const layers=Array.from({length:60},(_,j)=>Array.from({length:41},(_,i)=>{
  const a=i%40*Math.PI/20,r=10+rand()*4+Math.sin(3*a+j*.24)
  return [r*Math.cos(a),r*Math.sin(a),j-6,rand()]
 }))
 layers.forEach(l=>l[40]=l[0])
 const dust=Array.from({length:780},()=>[rand()*28-14,rand()*22-11,rand()*48,rand()])
 const el=name=>box.querySelector(name)
 function start(){
  goal=[0,0,0];cam=[...goal];found=[];grab=null;active=-1;done=false;last=echo=0
  box.classList.add('depthwalk')
  box.innerHTML='<div class="mission"><small>Техник / Поиск сжатия</small><h2>Внутри бетона</h2><output></output></div><div class="controls"><p></p><div><button data-depth="5">Глубже +5</button><button data-depth="-5">Назад −5</button><button data-out>Выйти</button></div><button class="measure" hidden>Замерить</button></div>'
  el('[data-out]').onclick=leave
  for(const b of box.querySelectorAll('[data-depth]'))b.onclick=()=>depth(+b.dataset.depth)
  el('.measure').onclick=measure
  box.focus({preventScroll:true})
 }
 function depth(delta){goal[2]=limit(goal[2]+delta,0,30)}
 function measure(){
  if(active<0||done)return
  found.push(active);active=-1;echo=performance.now()
  if(found.length===3){
   done=true
   const sorted=found.map(i=>stops[i]).sort((a,b)=>b[3]-a[3])
   result(sorted.map(p=>p[4]+': '+p[2]+' см — '+p[3]+'/100').join('<br>'))
  }
 }
 function down(e){
  if(done||e.target.closest('button,a'))return
  grab=[e.pointerId,e.clientX,e.clientY,...goal];box.setPointerCapture(e.pointerId)
 }
 function move(e){
  if(grab?.[0]!==e.pointerId)return
  const k=16/Math.min(box.clientWidth,box.clientHeight)
  goal[0]=limit(grab[3]+(e.clientX-grab[1])*k,-7,7)
  goal[1]=limit(grab[4]+(e.clientY-grab[2])*k,-6,6)
 }
 function key(e){
  if(e.key==='Escape'){leave();return}
  if(done)return
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(delta){goal[0]=limit(goal[0]+delta[0],-7,7);goal[1]=limit(goal[1]+delta[1],-6,6)}
  else if(e.code==='KeyW'||e.code==='KeyS')depth(e.code==='KeyW'?5:-5)
  else if(e.code==='Space'&&!e.target.closest('button,a'))measure()
  else return
  e.preventDefault()
 }
 function paint(w,h,ms,entry){
  const c=ctx,s=Math.min(w,h),cx=w*.5,cy=h*.46
  const ease=reduced?1:1-Math.exp(-Math.min(65,ms-last)*.009);last=ms
  cam=cam.map((v,i)=>v+(goal[i]-v)*ease)
  const [X,Y,Z]=cam,time=reduced?0:ms*.001
  const eye=Z-10-10*(1-entry)
  function project(x,y,z){
   const k=s*.72/Math.max(.5,z-eye)
   return [cx+(x-X)*k,cy+(y-Y)*k,k]
  }
  c.save();c.scale(1/w,1/h);c.globalAlpha=entry
  c.fillStyle='#030303';c.fillRect(0,0,w,h)
  function stroke(col,width){c.strokeStyle=col;c.lineWidth=width;c.stroke()}
  // Draw fractured mineral faces from the back to the near plane.
  let back
  for(let j=layers.length-1;j>=0&&j-6>eye+1;j--){
   const layer=layers[j],front=layer.map(p=>project(...p))
   if(back)for(let i=0;i<40;i++){
    const a=front[i],b=front[i+1],m=back[i],n=back[i+1]
    if([a,b,m,n].every(p=>p[0]<0)||[a,b,m,n].every(p=>p[0]>w)||[a,b,m,n].every(p=>p[1]<0)||[a,b,m,n].every(p=>p[1]>h))continue
    const light=Math.exp(-Math.abs(j-6-Z)*.105)
    const v=Math.floor(5+light*(14+layer[i][3]**4*93))
    c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...n);c.lineTo(...m);c.closePath()
    c.fillStyle='rgb('+v+','+v+','+v+')';c.fill();stroke('#ffffff22',.6)
    c.beginPath();c.moveTo(...a);c.lineTo(...n);c.lineTo(...m);c.fillStyle='#0006';c.fill()
   }
   back=front
  }
  for(const [x,y,z,r] of dust){
   if(z<=eye+2)continue
   const [u,v,k]=project(x,y+.13*Math.sin(time+r*20),z)
   c.fillStyle='rgba(255,255,255,'+(.65*r)+')';c.fillRect(u,v,.07*k*r,.07*k*r)
  }
  let nearest,dist=Infinity
  for(let i=2;i>=0;i--){
   const [x,y,z]=stops[i],known=found.includes(i)
   const d=Math.hypot(X-x,Y-y,(Z-z)*.85)
   if(!known&&(nearest===undefined||Math.abs(z-Z)<Math.abs(stops[nearest][2]-Z)||Math.abs(z-Z)===Math.abs(stops[nearest][2]-Z)&&d<dist)){dist=d;nearest=i}
   if(z-eye<2)continue
   const [u,v,k]=project(x,y,z),strength=Math.exp(-Math.abs(z-Z)*.16)
   c.save();c.translate(u,v);c.rotate([.37,-.34,.12][i])
   for(let j=-19;j<=19;j++){
    const gap=j*.24*k,neck=gap*(.04+.04*Math.sin(time*2))
    c.beginPath();c.moveTo(gap*1.7,-13*k)
    c.bezierCurveTo(gap,-4*k,neck,-k,neck,0)
    c.bezierCurveTo(neck,k,gap,4*k,gap*1.7,13*k)
    stroke('rgba(255,255,255,'+(.045+strength*(known?.1:.53))+')',j%5?.7:1.55)
    if(!known){c.setLineDash([.2*k,3*k]);c.lineDashOffset=-time*2*k+j*.9;stroke('rgba(255,255,255,'+strength+')',1.25);c.setLineDash([])}
   }
   const r=k*(1+.2*Math.sin(time*4))
   const glow=c.createRadialGradient(0,0,0,0,0,r)
   glow.addColorStop(0,'rgba(255,255,255,'+(known?.2:strength)+')');glow.addColorStop(1,'#fff0')
   c.fillStyle=glow;c.fillRect(-r,-r,r*2,r*2);c.restore()
  }
  if(!done){
   const [x,y,z]=stops[nearest]
   const signal=Math.round(100*Math.exp(-dist*.17))
   active=dist<1.32&&goal[2]===z?nearest:-1
   const a=Math.atan2(y-Y,x-X),r=s*.087
   c.save();c.translate(cx,cy)
   c.beginPath();c.arc(0,0,r,0,Math.PI*2);stroke('#fff9',1)
   c.beginPath();c.arc(0,0,r+5,-Math.PI/2,signal*.06283-Math.PI/2);stroke('white',2)
   c.fillStyle='white';c.fillRect(-7,-1,14,2);c.fillRect(-1,-7,2,14)
   if(active<0&&Math.abs(z-Z)<2){c.rotate(a);c.beginPath();c.moveTo(r+10,-5);c.lineTo(r+18,0);c.lineTo(r+10,5);stroke('white',2)}
   c.restore()
   const recent=echo&&ms-echo<1400
   function write(sel,val){const node=el(sel);if(node.textContent.replaceAll('\u00a0',' ')!==val)node.textContent=val}
   write('output','Глубина: '+Math.round(Z)+' см. Сигнал: '+signal+'%. Замеры: '+found.length+'/3.')
   write('.controls p',recent?'Замер сохранён: '+stops[found.at(-1)][3]+' из 100.':active>=0?'Сжатие в прицеле. Сохраните замер.':Math.abs(z-Z)>2?(z>Z?'Идите глубже':'Вернитесь назад')+' до усиления сигнала.':'Ведите прицел по стрелке мышью или пальцем.')
   el('.measure').hidden=active<0
  }
  c.restore()
 }
 return {start,paint,key,down,move,release:()=>grab=null,get done(){return done},summary:()=>found.length?'Замеров за минуту — '+found.length+' из 3. '+found.map(i=>stops[i][4]+' — '+stops[i][3]+'/100').join(', ')+'.':'Нет замеров. На следующей попытке следуйте за стрелкой на прицеле.'}
}
