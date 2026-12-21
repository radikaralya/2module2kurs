import * as T from './three.js'
export function showcase(scene,lens,product,renderer){
 const pi=Math.PI
 function group(parent,x=0,y=0,z=0){
  const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g
 }
 const stage=group(scene),body=group(stage),lid=group(body,0,2.14,.22),hand=group(stage)
 stage.add(lens)
 const foam=document.createElement('canvas');foam.width=foam.height=256
 const pen=foam.getContext('2d')
 for(let i=0;i<65536;i++){const v=Math.floor(Math.random()*255);pen.fillStyle='rgb('+v+','+v+','+v+')';pen.fillRect(i%256,i>>8,1,1)}
 const grain=new T.CanvasTexture(foam)
 grain.wrapS=grain.wrapT=T.RepeatWrapping
 grain.repeat.set(2,2)
 const mat=(color,m=.35,r=.38,b=0)=>new T.MeshStandardMaterial({color,metalness:m,roughness:r,envMapIntensity:1.55,...b?{bumpMap:grain,bumpScale:b}:{}})
 const shell=mat(0x232323,.68,.31,.012),edge=mat(0x676767,.78,.26),inset=mat(0x171717,.06,.89,.036),al=mat(0xbdbdbd,.92,.19),rubber=mat(0x171717,.2,.47,.003),black=mat(0x040404,.08,.8)
 function mesh(g,geo,m,x,y,z){
  const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=true;g.add(obj);return obj
 }
 function outline(w,h,r){
  r=Math.min(r,h*.47,w*.47)
  const s=new T.Shape(),a=w/2,b=h/2
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r)
  s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r)
  s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
  return s
 }
 function slab(g,x,y,z,w,h,d,m,r=.055,hole=null){
  const s=outline(w,h,r)
  if(hole)s.holes.push(hole)
  const e=Math.min(.028,d*.23,r*.4)
  return mesh(g,new T.ExtrudeGeometry(s,{depth:d-2*e,bevelSegments:3,bevelThickness:e,bevelSize:e,curveSegments:5}),m,x,y,z-d/2+e)
 }
 function disc(g,x,y,z,r,d,m,n=48){
  const a=mesh(g,new T.CylinderGeometry(r,r,d,n),m,x,y,z);a.rotation.x=pi/2;return a
 }
 const ring=(g,x,y,z,r,d,m)=>mesh(g,new T.TorusGeometry(r,d,10,68),m,x,y,z)
 const light=new T.DirectionalLight(0xffffff,2.35)
 light.position.set(-4,6,9)
 light.castShadow=true
 light.shadow.mapSize.set(1024,1024)
 Object.assign(light.shadow.camera,{left:-3.8,right:3.8,top:3.8,bottom:-3.8,near:1,far:22})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.bias=-.00015
 light.shadow.normalBias=.007
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 lens.traverse(obj=>{
  if(obj.isMesh && !obj.material.transparent) obj.castShadow=true
 })
 scene.add(light)
 const rim=new T.DirectionalLight(0xffffff,1.8);rim.position.set(6,5,-4);scene.add(rim)
 const ambient=new T.AmbientLight(0xffffff,.15);scene.add(ambient)
 const accent=[light,rim,ambient]
 // Lower tray and machined sealing lip
 slab(body,0,0,-1.05,7.88,4.32,.23,shell,.4)
 slab(body,0,0,-.43,7.88,4.32,1.06,shell,.4,outline(7.5,3.98,.31))
 slab(body,0,0,.1,7.96,4.4,.12,edge,.41,outline(7.42,3.91,.25))
 slab(body,0,0,.16,7.79,4.21,.06,rubber,.34,outline(7.4,3.87,.25))
 slab(body,0,0,-.92,7.46,3.94,.09,inset,.3)
 // Removable, recessed foam inserts differ between kits.
 function liner(field) {
  const shape=outline(7.39,3.86,.24)
  const cavity=new T.Path()
  for(let i=0;i<180;i++){
   const angle=i*pi/90
   const gap=Math.min(...[.52,pi-.52,pi+.61,2*pi-.61].map(a=>Math.abs(a-angle)))
   const radius=1.44+1.31*Math.exp(-((gap/.185)**2))
   const x=(field?-1.03:0)+radius*Math.cos(angle)
   const y=radius*Math.sin(angle)
   if(i)cavity.lineTo(x,y)
   else cavity.moveTo(x,y)
  }
  cavity.closePath()
  shape.holes.push(cavity)
  if(field){
   const circle=new T.Path()
   circle.absarc(2.63,.88,.918,0,2*pi)
   shape.holes.push(circle)
   const guide=new T.Path()
   guide.moveTo(1.7,-1.72)
   guide.lineTo(3.54,-1.72)
   guide.lineTo(3.54,-.22)
   guide.lineTo(1.7,-.22)
   guide.closePath()
   shape.holes.push(guide)
  }
  const geo=new T.ExtrudeGeometry(shape,{depth:.96,bevelSize:.02,bevelThickness:.018,bevelSegments:2})
  return mesh(body,geo,inset,0,0,-.87)
 }
 const standardLiner=liner(false),fieldLiner=liner(true)
 const latches=[]
 slab(lid,0,-2.14,1.27,7.9,4.31,.27,shell,.4)
 slab(lid,0,-2.14,.59,7.88,4.3,1.16,shell,.4,outline(7.43,3.9,.26))
 slab(lid,0,-2.14,.052,7.92,4.34,.073,edge,.4,outline(7.48,3.94,.22))
 for(const a of [-1,1]){
  for(const x of [2.4,2.78,3.16])slab(lid,a*x,-2.14,1.44,.19,3.65,.12,shell)
  for(const y of [-.47,-3.81]){
   disc(lid,3.57*a,y,1.409,.09,.032,al)
   disc(lid,3.57*a,y,1.426,.05,.009,black,6)
  }
  const pivot=group(body,a*2.39,2.19,.22)
  for(let i=-1;i<2;i++)disc(pivot,i*.36,0,0,.13,.34,i?edge:al).rotation.z=pi/2
  const clip=group(body,a*2.46,-2.22,-.38)
  latches.push(clip)
  slab(body,a*2.46,-2.21,-.23,.86,.21,.76,black)
  slab(lid,a*2.46,-4.32,.36,.78,.15,.44,black)
  slab(clip,0,-.13,.45,.68,.14,.95,edge)
  slab(clip,0,-.2,.51,.51,.04,.65,rubber)
  for(let i=-2;i<=2;i++)slab(clip,i*.09,-.24,.5,.033,.021,.42,al)
  disc(clip,0,-.125,.025,.095,.8,al).rotation.z=pi/2
  slab(body,a*1.12,-2.47,-.53,.21,.76,.22,edge)
  for(let i=0;i<4;i++){
   slab(body,a*3.95,i*.87-1.3,-.56,.19,.28,1.14,shell)
   slab(lid,a*3.95,i*.87-3.44,.68,.19,.28,1.14,shell)
  }
 }
 slab(body,0,-2.81,-.53,2.48,.29,.26,rubber,.13)
 for(let i=-8;i<=8;i++)slab(body,i*.115,-2.81,-.53,.028,.31,.29,edge)
 // Textured acoustic foam in the lid
 const pad=new T.PlaneGeometry(7.21,3.64,144,72),points=pad.attributes.position
 for(let i=0;i<points.count;i++)points.setZ(i,-.18-.095*Math.cos(points.getX(i)*15)*Math.cos(points.getY(i)*15))
 pad.computeVertexNormals();inset.side=T.DoubleSide
 mesh(lid,pad,inset,0,-2.14,1.125)
 const stamp=document.createElement('canvas');stamp.width=1024;stamp.height=256
 const label=stamp.getContext('2d')
 label.fillStyle='#111';label.fillRect(0,0,1024,256)
 label.fillStyle='#eee';label.font='bold 112px sans-serif';label.fillText('ПАРАЛЛАКС',36,145)
 label.font='38px monospace';label.fillText('ЛИНЗА ОБМЕНА ЗРЕНИЕМ',44,211)
 for(let i=0;i<34;i++)label.fillRect(824+i*5,42,i%3+1,174)
 const brand=new T.MeshBasicMaterial({map:new T.CanvasTexture(stamp)})
 slab(lid,0,-2.14,1.425,3.96,1.04,.04,edge)
 mesh(lid,new T.PlaneGeometry(3.92,.98),brand,0,-2.14,1.452)
 const extras=group(stage)
 const film=group(extras,2.63,.88,.34),mount=group(extras,2.63,-.96,.32)
 const filmSlot=disc(body,2.63,.88,-.36,.91,.92,black)
 const mountSlot=slab(body,2.63,-.96,-.44,1.8,1.42,.88,black,.14)
 disc(film,0,0,0,.86,.095,edge)
 disc(film,0,0,.065,.79,.07,rubber)
 for(let i=0;i<14;i++)ring(film,0,0,.115,.22+i*.042,.011,i%4?edge:al)
 ring(film,0,0,.11,.84,.038,al)
 disc(film,0,0,.11,.18,.09,black)
 for(const x of [-.46,.46])for(const y of [-.36,.36]){
  slab(mount,x,y,.08,.76,.58,.13,edge)
  disc(mount,x,y,.22,.25,.19,rubber)
  ring(mount,x,y,.31,.2,.022,al)
  disc(mount,x,y,.34,.103,.08,al,6)
  disc(mount,x,y,.385,.052,.025,black,6)
 }
 // The four feet span about 4.45 model units (120 mm), the palm about 3.2.
 // Curved sections share a local frame from the wrist to each fingertip.
 const leather=mat(0x282828,.14,.56,.035)
 const stitch=mat(0x6a6a6a,.23,.55)
 const fabric=mat(0x171717,.15,.68,.018)
 const suede=mat(0x373737,.06,.75,.029)
 function seam(g,points,radius,m){
  const curve=new T.CatmullRomCurve3(points)
  mesh(g,new T.TubeGeometry(curve,points.length,radius,6),m,0,0,0)
 }
 function skin(profile,material,steps=64,folds=[],seams=false) {
  const centre=new T.CatmullRomCurve3(profile.map(p=>new T.Vector3(...p.slice(0,3))))
  const sizes=new T.CatmullRomCurve3(profile.map(p=>new T.Vector3(p[3],p[4],0)),false,'catmullrom')
  const pos=[],uv=[],idx=[],rows=[[],[]],N=36
  const side=new T.Vector3()
  const across=new T.Vector3()
  const up=new T.Vector3(0,0,1)
  for(let j=0;j<=steps;j++){
   const t=j/steps
   const c=centre.getPoint(t)
   const tangent=centre.getTangent(t)
   side.crossVectors(tangent,up).normalize()
   across.crossVectors(side,tangent).normalize()
   const size=sizes.getPoint(t)
   for(let i=0;i<=N;i++){
    const angle=2*pi*i/N
    const k=j*(N+1)+i
    const a=Math.sin(angle), b=Math.cos(angle)
    let f=1
    for(const joint of folds){
     const dt=t-joint+.013*b
     f+=Math.exp(-dt*dt*450)*(.057*Math.sin(dt*224)-.061)
    }
    const v=c.clone().addScaledVector(side,b*size.x*f).addScaledVector(across,a*size.y*f)
    pos.push(v.x,v.y,v.z)
    uv.push(i/N,t)
    if(i&&j)idx.push(k-N-2,k-1,k,k-N-2,k,k-N-1)
    if(i===2||i===16)rows[i===2?0:1].push(v)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  material.side=T.DoubleSide
  mesh(hand,geo,material,0,0,0)
  if(seams) for(const row of rows) seam(hand,row,.012,stitch)
 }
 skin([
  [.18,-6.3,-.25,1.21,.75],[.14,-4.65,-.16,1.14,.67],
  [.08,-3.47,-.08,1.04,.59],[0,-2.88,-.03,.96,.53],
  [-.07,-2.34,.04,1.22,.55],[-.11,-1.7,.075,1.46,.57],
  [-.12,-1.1,.07,1.59,.48],[-.08,-.32,.06,1.63,.43],
  [-.02,.37,.09,1.58,.42],[-.08,.82,.16,1.39,.33],
  [-.09,1.02,.21,1.05,.075],[0,1.05,.2,.4,.001]
 ],leather,94,[.205,.34,.405,.765],true)
 // Cupped thenar pad and thumb. The thumb bends toward the index finger.
 skin([
  [-.45,-2.65,.03,.35,.3],[-.75,-2.05,.15,.68,.49],
  [-1.12,-1.58,.22,.71,.52],[-1.53,-1.22,.34,.57,.45],
  [-1.95,-.91,.54,.49,.42],[-2.29,-.48,.77,.437,.406],
  [-2.49,.05,1.03,.407,.38],[-2.52,.38,1.27,.372,.335],
  [-2.49,.56,1.41,.295,.25],[-2.45,.7,1.51,.01,.01]
 ],leather,84,[.47,.655],true)
 function finger(x,y,spread,length,r,curl,rise) {
  const cross=(t,radius,depth)=>[
   x+spread*t+.082*Math.sin(t*pi),y+t*length,
   .08+rise*t+curl*t*t*t,r*radius,r*depth
  ]
  const sections=[cross(0,1.09,.92),cross(.17,1.04,1),
    cross(.35,.91,.86),cross(.46,.93,.91),cross(.62,.85,.82),
    cross(.74,.82,.83),cross(.85,.823,.78),cross(.925,.75,.72),
    cross(.976,.52,.45),cross(1,.01,.01)]
  skin(sections,leather,90,[.306,.545],true)
  // Subtle grip ridges on the fingertips, following the arc of the glove.
  for(let j=0;j<7;j++){
   const t=.76+j*.021
   const [px,py,pz]=cross(t,1,1)
   const arc=Array.from({length:15},(_,i)=>{
    const theta=(i-7)*.146
    const front=.78*r*Math.cos(theta)
    const pitch=Math.atan((rise+3*curl*t*t)/length)
    return new T.Vector3(px+.815*r*Math.sin(theta),py-front*Math.sin(pitch),pz+front*Math.cos(pitch))
   })
   seam(hand,arc,.013,fabric)
  }
 }
 finger(-1.145,.5,-.285,3.13,.438,.46,.12)
 finger(-.385,.64,-.08,3.28,.431,.55,.13)
 finger(.391,.595,.087,3.07,.407,.72,.15)
 finger(1.09,.342,.245,2.52,.359,.82,.14)
 skin([[.12,-4.21,-.12,1.17,.73],[.11,-4.1,-.12,1.23,.77],[.06,-3.19,-.065,1.144,.715],[.06,-3.11,-.06,1.06,.665]],fabric,32)
 for(let i=0;i<13;i++){
  const y=-4.14+i*.077,w=1.23-i*.007,z=-.117+i*.004
  skin([[.09,y,z,w,.761],[.09,y+.034,z,w+.023,.775],[.09,y+.072,z,w,.754]],rubber,4)
 }
 skin([[0,-3.87,-.08,1.235,.779],[0,-3.83,-.08,1.257,.795],[0,-3.46,-.08,1.225,.793],[0,-3.425,-.08,1.203,.779]],suede,16)
 slab(hand,-.39,-3.645,.689,.84,.475,.13,edge,.09)
 slab(hand,-.39,-3.645,.765,.667,.315,.042,fabric)
 for(const x of [-.65,-.13])disc(hand,x,-3.645,.796,.038,.03,al,6)
 for(let i=0;i<7;i++)slab(hand,-.52+i*.044,-3.645,.794,.018,.22,.011,edge)
 hand.rotation.z=-.315
 let opening=0,focus=0,selected='',magnification=1,lastKit=''
 const slide=new T.Vector3(),inverse=new T.Quaternion()
 return function update(delta,mouse,reduce){
  const {view,kit,open,detail,zoom}=product.dataset
  const scale=view==='scale',pack=view==='case',field=kit==='field'
  body.visible=pack;hand.visible=scale
  accent.forEach(l=>l.visible=pack||scale)
  stage.rotation.set(0,0,0);stage.position.set(0,0,0);stage.scale.setScalar(1)
  lens.position.set(0,0,0)
  if(!pack&&!scale){opening=focus=0;magnification=1;return ''}
  if(kit!==lastKit || scale){
   selected=''
   focus=0
   lastKit=kit
  }
  const k=reduce?1:1-Math.exp(-delta*6.2)
  magnification+=(Number(zoom||1)-magnification)*k
  // Let a raised part settle into its socket before swinging the lid shut.
  if(open==='1' || focus<.015)opening+=((open==='1'?1:0)-opening)*k
  if(reduce||focus<.015)selected=detail
  focus+=((detail&&detail===selected&&open==='1'?1:0)-focus)*k
  if(focus<.015&&!detail)selected=''
  const spin=mouse[0],pitch=mouse[1]
  lens.rotation.set(0,0,0)
  if(scale){
   lens.position.set(-.06,-.32,1.105)
   lens.rotation.z=-.19
   stage.rotation.set(-.69+pitch,spin-.16,0,'YXZ')
   stage.scale.setScalar(.534*magnification);stage.position.y=-.16
  }else{
   const offset=field?-1.03:0,lifting=selected==='lens'?focus:0
   const angle=T.MathUtils.smoothstep(opening,.11,.93)
   const rise=T.MathUtils.smoothstep(opening,.46,1)
   lid.rotation.x=-angle*2.08
   for(const clip of latches)clip.rotation.x=T.MathUtils.smoothstep(opening,0,.18)*1.95
   extras.visible=filmSlot.visible=mountSlot.visible=field
   fieldLiner.visible=field
   standardLiner.visible=!field
   lens.position.set(offset,0,-.055+.97*rise+lifting*1.94)
   lens.visible=opening>.1
   film.position.set(2.63,.88,.15+(selected==='film'?focus*2:0))
   mount.position.set(2.63,-.96,.055+(selected==='mount'?focus*2:0))
   const part=selected==='film'?film:selected==='mount'?mount:lens
   stage.rotation.set(-.61+.11*opening+pitch,spin,0,'YXZ')
   const baseScale=.58-.167*angle
   const detailScale=selected==='lens'?1.02:1.75
   const factor=T.MathUtils.lerp(baseScale,detailScale,focus)*magnification
   stage.scale.setScalar(factor)
   // Keep the selected object in place as the tray drops away in camera space.
   const separation=T.MathUtils.smoothstep(focus,.3,.92)
   slide.set(0,-8*separation,-3*separation).applyQuaternion(inverse.copy(stage.quaternion).invert())
   body.position.copy(slide)
   for(const item of [lens,film,mount])if(item!==part)item.position.add(slide)
   const shift=part.position.clone().multiplyScalar(-factor*focus).applyEuler(stage.rotation)
   stage.position.copy(shift);stage.position.y-=(.22+angle*.34)*(1-focus)
  }
  if(scale)lens.visible=true
  return [view,kit,detail,selected,magnification.toFixed(3),opening.toFixed(3),focus.toFixed(3),spin.toFixed(3),pitch.toFixed(3)].join()
 }
}
