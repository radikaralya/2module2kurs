function vaultWalk(box,c,reduced,leave,result){
 let visited,grab,done,last,pan,look,position,trail,flash,keys
 const el=q=>box.querySelector(q),clip=(v,r)=>Math.max(-r,Math.min(r,v))
 const path=(a,f)=>[a*6.6*Math.sin(f*Math.PI/2),8*f*f-2.7*Math.sin(Math.PI*f),26*f]
 function start(){
  visited=new Set();done=false;last=flash=0
  box.classList.add('depthwalk','vaultwalk')
  box.innerHTML='<div class="mission"><small>Турист / Свод</small><h2></h2><output></output></div><div class="controls"><p></p><div><button data-back>К вершине</button><button data-out>Выйти</button></div></div>'
  el('[data-out]').onclick=leave
  el('[data-back]').onclick=reset
  reset()
 }
 function reset(){
  position=[0,0,0];grab=null;keys=new Set();trail=[];flash=0
  look=[0,0];pan=[0,0]
  box.focus({preventScroll:true})
 }
 function release(){grab=null;keys?.clear()}
 function down(e){
  if(done||e.button!==0||e.target.closest('button,a'))return
  box.focus({preventScroll:true});box.setPointerCapture(e.pointerId);grab=e.pointerId;move(e)
 }
 function move(e){
  if(done||grab===null&&(e.pointerType!=='mouse'||e.target.closest('button,a')))return
  const r=box.getBoundingClientRect(),s=Math.min(r.width,r.height)
  pan=[clip((e.clientX-r.left-r.width/2)/(.32*s),1),clip((e.clientY-r.top-r.height*.44)/(.32*s),1)]
 }
 function key(e){
  if(e.key==='Escape'){leave();return}
  if(done||!['KeyW','KeyS','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return
  e.preventDefault();keys.add(e.code)
 }
 function finish(){
  done=true;release()
  result('Вы провели свет по обеим сторонам свода. Так вес камня передаётся от вершины к опорам.')
 }
 function paint(w,h,ms,entry){
  const dt=Math.min(.09,(ms-last)/1000);last=ms
  const s=Math.min(w,h),t=reduced?0:ms*.001
  const ease=reduced?1:1-Math.exp(-dt*12)
  const flying=grab!==null||keys.size>0
  if(!done){
   const arrows=['ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].map(k=>Number(keys.has(k)))
   const aim=keys.size?[arrows[0]-arrows[1],arrows[2]-arrows[3]]:pan
   look=look.map((v,i)=>v+(aim[i]-v)*ease)
   if(flying){
    // Velocity is independent of the architectural curves and their endpoints.
    const rate=dt*5.7
    position[0]=clip(position[0]+look[0]*rate,7.8)
    position[1]=clip(position[1]+look[1]*rate,10.5)
    position[2]=Math.max(0,Math.min(26,position[2]+rate*(keys.has('KeyS')?-1:1)*.76))
    trail.push([...position])
    if(trail.length>96)trail.shift()
    for(const a of [-1,1]){
     if(visited.has(a))continue
     const dest=path(a,1)
     if(Math.hypot(...position.map((v,i)=>v-dest[i]))<2.35){
      visited.add(a);flash=ms
      if(visited.size===2)finish()
     }
    }
   }
  }
  const [X,Y,Z]=done?[0,0,0]:position
  const cx=w/2,cy=h*.44
  const yaw=done?0:look[0]*(flying?.085:.24),pitch=done?0:look[1]*(flying?.085:.24)
  function project(x,y,z){
   const depth=z-Z+8+6*(1-entry)
   const k=s*.84/Math.max(.25,depth)
   return [cx+(x-X)*k-yaw*s*.84,cy+(y-Y)*k-pitch*s*.84,k]
  }
  if(!done){
   function text(q,v){const a=el(q);if(a.textContent.replaceAll('\u00a0',' ')!==v)a.textContent=v}
   text('h2',flash&&ms-flash<1700?'Свет принят':Z<4?'Вершина свода':Z<21?'Вдоль рёбер':'У основания')
   text('output','Опоры '+visited.size+'/2')
   const dx=(visited.has(1)?-6.6:visited.has(-1)?6.6:X<0?-6.6:6.6)-X,dy=8-Y
   const dir=Math.abs(dx)>Math.abs(dy)?dx<0?'влево':'вправо':dy<0?'вверх':'вниз'
   text('p',Z>=23?'Ведите свет '+dir+(visited.size?' ко второй':' к ближайшей')+' опоре.':Z>2?'Летите к светящимся опорам. Отпустите, чтобы осмотреться.':'Зажмите кнопку мыши или коснитесь свода. Свет полетит туда, куда вы укажете.')
  }
  c.save();c.scale(1/w,1/h);c.globalAlpha=entry
  c.fillStyle='#030303';c.fillRect(0,0,w,h)
  function line(points,color,width=1){
   c.beginPath()
   for(const v of points)c.lineTo(v[0],v[1])
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  // Pointed transverse arches, bundled piers and diagonal ribs.
  function arch(a,f,z,r=0){
   const u=f*Math.PI/2
   return project(a*(8+r)*Math.sin(u),-4+r+9*(1-Math.cos(u))+.85*Math.sin(u),z)
  }
  for(let z=60;z>Z-7;z-=4){
   const opacity=.12+.76*Math.exp(-Math.abs(z-Z)*.085)
   for(const a of [-1,1]){
    for(let i=0;i<16;i++){
     const v=i/16,b=(i+1)/16
     const pts=[arch(a,v,z),arch(a,b,z),arch(a,b,z+4),arch(a,v,z+4)]
     const grey=8+Math.floor(42*opacity*(.5+.5*Math.sin(i*53+z*79+a)))
     c.beginPath()
     for(const pt of pts)c.lineTo(pt[0],pt[1])
     c.closePath();c.fillStyle='rgb('+grey+','+grey+','+grey+')';c.fill()
    }
    for(let n=-3;n<=3;n++){
     const points=[]
     for(let j=0;j<=18;j++)points.push(arch(a,j/18,z,n*.09))
     points.push(project(a*(8+n*.09),26,z))
     line(points,'rgba(255,255,255,'+opacity*(n===0?.85:.28)+')',n===0?1.6:.65)
    }
    for(let j=0;j<20;j++){
     const f=j/20
     line([arch(a,f,z),arch(a,f,z+4)],'rgba(255,255,255,'+opacity*.21+')',.7)
     line([arch(a,f,z,-.28),arch(a,f,z,.28)],'#ffffff38',.7)
    }
    for(const dir of [-1,1]){
     const points=[]
     for(let j=0;j<=24;j++)points.push(arch(a,j/24,z+2+dir*2*j/24))
     line(points,'rgba(255,255,255,'+opacity*.62+')',1.2)
    }
    for(let j=0;j<5;j++)line([project(a*8,6+j*.11,z),project(a*8,6+j*.11,z+4)],'#ffffff52')
   }
  }
  c.globalCompositeOperation='lighter'
  for(const a of [-1,1]){
   const bright=done||!visited.has(a)
   for(let j=-10;j<=10;j++){
    const points=[]
    for(let n=0;n<=64;n++){
     const f=n/64,[x,y,z]=path(a,f)
     if(z<Z-6)continue
     const twist=Math.sin(f*12+j*.2+t*.4)*.24
     points.push(project(x+j*.043,y+twist+j*.028,z))
    }
    line(points,bright?'#ffffff32':'#ffffff14',.75)
   }
   if(bright)for(let j=0;j<9;j++){
    const f=(t*.19+j/9)%1,[x,y,z]=path(a,f)
    if(z<Z-5)continue
    const [u,v,k]=project(x,y,z),r=k*.68
    const glow=c.createRadialGradient(u,v,0,u,v,r)
    glow.addColorStop(0,'white');glow.addColorStop(.14,'#ffffffaa');glow.addColorStop(1,'#fff0')
    c.fillStyle=glow;c.fillRect(u-r,v-r,r*2,r*2)
   }
  }
  for(let i=1;i<220;i++){
   const z=i*.793%42
   if(z<Z-4)continue
   const [u,v,k]=project(8*Math.sin(i*37),6+10*Math.cos(i*13+t*.025),z)
   c.fillStyle='#ffffff88';c.fillRect(u,v,.035*k,.035*k)
  }
  if(!done){
   const [u,v]=project(X,Y,Z)
   for(const a of [-1,1]){
    const [x,y,k]=project(...path(a,1))
    const r=Math.min(34,k*.86)
    c.save();c.translate(x,y)
    for(let i=0;i<4;i++){
     c.beginPath();c.ellipse(0,0,r*(.65+i*.23),r*(.65+i*.23),0,0,Math.PI*2)
     c.strokeStyle=visited.has(a)?'#ffffff26':'#ffffffae';c.lineWidth=i===0?2:1;c.stroke()
    }
    if(visited.has(a)){c.fillStyle='white';c.fillRect(-2,-2,4,4)}
    c.restore()
   }
   const history=trail.filter(q=>q[2]>Z-6).map(q=>project(...q))
   if(history.length>1){
    for(let i=0;i<7;i++){
     line(history.map(([x,y],j)=>[x+i*.75*Math.sin(t*4+j*.23),y+i*.75*Math.cos(t*4+j*.23)]),'#ffffff77',1)
    }
   }
   if(flying)line([[u,v],[u+look[0]*s*.14,v+look[1]*s*.14]],'#ffffff80',1)
   const radius=s*(flash&&ms-flash<900?.26:.067)
   const halo=c.createRadialGradient(u,v,0,u,v,radius)
   halo.addColorStop(0,'white');halo.addColorStop(.21,'#ffffffaa');halo.addColorStop(1,'#fff0')
   c.fillStyle=halo;c.fillRect(u-radius,v-radius,radius*2,radius*2)
   c.globalCompositeOperation='source-over'
   c.beginPath();c.arc(u,v,6,0,Math.PI*2);c.fillStyle='#fff';c.fill();c.strokeStyle='#000';c.lineWidth=1.5;c.stroke()
  }
  if(done){
   for(const a of [-1,1]){
    const x=w*.5+a*s*.32,y=h*.49
    for(let i=0;i<7;i++){
     c.beginPath();c.moveTo(w*.5,y-s*.21)
     c.quadraticCurveTo(x+a*i*1.6,y-s*.14,x+a*i*1.6,y+s*.09)
     c.lineTo(x+a*i*1.6,y+s*.15)
     c.strokeStyle='#ffffff91';c.lineWidth=.85;c.stroke()
    }
    for(let i=0;i<3;i++){
     c.beginPath();c.arc(x,y+s*.15,4+i*4+Math.sin(t*3),0,Math.PI*2);c.stroke()
    }
   }
  }
  c.restore()
 }
 return {start,paint,key,keyup:e=>keys.delete(e.code),down,move,release,get done(){return done},summary:()=>visited.size?'Свет дошёл до одной опоры из двух.':'Свет не успел дойти до опоры.'}
}
