import * as T from './three.js'
export async function run(progress,mouse,reduce,shop=false,host=null){
 const {showcase}=shop&&!host?await import('./display.js?v=18'):{}
 const V=T.Vector3,pi=Math.PI,small=innerWidth<750
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,small?1.3:1.45,Math.sqrt(2350000/(innerWidth*innerHeight))))
 const canvas=renderer.domElement,cam=new T.PerspectiveCamera(42,1,.025,110),scene=new T.Scene(),root=new T.Group()
 scene.add(root)
 const groups=Array.from({length:7},()=>{let g=new T.Group();root.add(g);return g})
 const mat=(color,opacity=1)=>new T.MeshStandardMaterial({color,roughness:.29,metalness:.54,transparent:opacity<1,opacity,side:T.DoubleSide})
 const silver=mat(0xbbbbbb),dark=mat(0x383838),white=mat(0xffffff),glass=mat(0xffffff,.24)
 function mesh(g,geo,m,x=0,y=0,z=0){let a=new T.Mesh(geo,m);g.add(a);a.position.set(x,y,z);return a}
 const ring=(g,r,t,z,m=silver,arc=pi*2)=>mesh(g,new T.TorusGeometry(r,t,12,100,arc),m,0,0,z)
 const tube=(g,pts,r,m)=>mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(pts),36,r,7,false),m)
 // Softbox reflections on black anodised metal
 const studio=document.createElement('canvas');studio.width=1024;studio.height=512
 const ctx=studio.getContext('2d');ctx.fillStyle='#080808';ctx.fillRect(0,0,1024,512)
 for(let [x,y,w,h] of [[15,40,120,350],[255,110,24,280],[335,50,360,50],[710,135,210,90],[780,360,130,16],[295,410,370,12]]){
 ctx.fillStyle='#fff';ctx.fillRect(x,y,w,h)}
 const env=new T.CanvasTexture(studio);env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
 scene.environment=env
 silver.metalness=.96;silver.roughness=.21;dark.metalness=.83;dark.roughness=.31
 glass.metalness=.92;glass.roughness=.09;glass.opacity=.48
 dark.color.set(0x424242);dark.roughness=.38;silver.color.set(0x929292)
 glass.opacity=.39;glass.envMapIntensity=2.3;glass.side=T.FrontSide;glass.depthWrite=false
 const [feet,base,handle,bezel,dome,bundle,tree]=groups
 const box=(g,x,y,z,w,h,d,m=dark)=>mesh(g,new T.BoxGeometry(w,h,d),m,x,y,z)
 function stud(g,x,y,z,r,h,m=dark){
  const a=mesh(g,new T.CylinderGeometry(r,r,h,28),m,x,y,z);a.rotation.x=pi/2;return a
 }
 const pivot=(parent,angle,x=0,y=0,z=0)=>{
  const g=new T.Group();g.rotation.z=angle;g.position.set(x,y,z);parent.add(g);return g
 }
 const legs=[]
 for(let i=0;i<4;i++){
  const g=pivot(feet,[.52,pi-.52,pi+.61,-.61][i]),arm=pivot(g,0,1.02);legs.push(arm)
  for(const side of [-1,1]){
   const y=side*.095
   for(const [x,z,len,theta] of [[.42,.124,.89,-.29],[1.13,-.04,.87,.72],[1.48,-.53,.45,1.38]]){
    box(arm,x,y,z,len,.085,.135).rotation.y=theta
    box(arm,x,y,z-.14,len*.84,.065,.065,dark).rotation.y=theta
   }
   for(let j=0;j<4;j++)tube(arm,[new V(-.15,y,.12),new V(.25,y+j*.012,.15),new V(.79,y,.33)],.009,white)
  }
  for(const [x,z] of [[0,0],[.82,.25],[1.46,-.32]]){
   for(const [r,h,m] of [[.119,.28,dark],[.079,.308,silver],[.038,.321,dark]])
    mesh(arm,new T.CylinderGeometry(r,r,h,16),m,x,0,z)
  }
  stud(arm,1.5,0,-.78,.163,.07)
  stud(arm,1.5,0,-.715,.087,.085,silver)
  for(let side of [-1,1]){
   for(let x of [.21,.51,.73])box(arm,x,side*.098,.145+x*.235,.055,.083,.045,silver).rotation.y=-.29
   for(let [x,z] of [[0,0],[.82,.25],[1.46,-.32]]){
    const bolt=mesh(arm,new T.CylinderGeometry(.026,.026,.027,6),white,x,side*.168,z)
    bolt.rotation.y=pi/6
   }
   box(arm,1.105,side*.098,-.11,.07,.07,.19,dark).rotation.y=.72
  }
  stud(arm,1.5,0,-.686,.066,.059,white)
  const coil=Array.from({length:126},(_,k)=>new V(.12+k*.004,.057*Math.sin(k*.6),-.165+k*.0015+.057*Math.cos(k*.6)))
  mesh(arm,new T.TubeGeometry(new T.CatmullRomCurve3(coil),132,.012,5),silver)
 }
 for(let k=0;k<6;k++)ring(base,1.19+k*.012,.006,-.036,white)
 for(let i=0;i<24;i++){
  const g=pivot(base,i*pi/12)
  box(g,1.22,0,-.06,.12,.046,.09,silver)
  stud(g,1.22,0,0,.017,.022,white)
  box(g,1.02,0,-.34,.08,.066,.22,dark)
 }
 for(let i=0;i<12;i++){
  const g=pivot(base,i*pi/6)
  for(let k=0;k<6;k++)ring(g,.048,.009,-.46+k*.026,silver).position.x=1.006
  box(g,1.12,0,-.13,.37,.036,.13).rotation.z=.62
  stud(g,1.25,0,-.04,.037,.04,silver)
 }
 for(let i=0;i<20;i++){
  const g=pivot(base,i*pi/10)
  box(g,1.09,0,-.17,.48,.074,.10)
  stud(g,1.25,0,-.105,.041,.045,silver)
  box(g,.95,0,-.355,.23,.265,.16,i%2?dark:silver)
 }
 for(const z of [-.29,-.16,-.1])ring(base,1.26,.028,z)
 for(let i=0;i<8;i++)ring(base,.95+i*.038,.026,-.175,dark)
 for(let s of [-1,1]){
  const g=pivot(handle,0,s*.91,.51,.13)
  box(g,0,0,.32,.115,.124,.69).rotation.y=-s*.27
  box(g,-s*.18,0,.72,.127,.124,.33).rotation.y=-s*.94
  box(g,-s*.47,0,.875,.32,.135,.034,silver)
  stud(g,0,0,.04,.113,.09,silver)
 }
 handle.rotation.z=-.31;box(handle,0,.51,.94,1.31,.119,.078)
 for(let i=0;i<7;i++)ring(bezel,1,.030,.083+i*.03,i===6?silver:dark)
 for(let j=0;j<128;j++){
  const g=pivot(bezel,pi*j/64)
  box(g,1.028,0,.184,.023,.023,.13)
  if(j%16===0){stud(g,1.016,0,.296,.045,.03,silver);stud(g,1.016,0,.317,.022,.02)}
 }
 const cap=mesh(dome,new T.SphereGeometry(.97,80,40,0,2*pi,0,pi/2),glass,0,0,.25)
 cap.rotation.x=pi/2;cap.scale.y=.58
 ring(dome,.96,.019,.25,white)
 const tips=[],branches=[],rootMat=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.58})
 for(let i=0;i<6;i++){
  const a=i*pi/3,x=.39*Math.cos(a),y=.35*Math.sin(a)
  stud(tree,x,y,.015,.091,.2,silver);stud(tree,x,y,.13,.076,.038)
  for(let k=0;k<46;k++){
   let ang=a+(Math.floor(k/12)-1.5)*.51+.067*Math.sin(k*57.17),r=.57+.31*Math.sin(k*123)**2
   const c=new T.CubicBezierCurve3(new V(x+.035*Math.cos(k),y+.034*Math.sin(k),.13),new V(x,y,.48+.12*Math.sin(k*3)**2),new V(.68*Math.cos(ang),.68*Math.sin(ang),.74),new V(r*Math.cos(ang),r*Math.sin(ang),.12))
   const pts=c.getPoints(20)
   tips.push(pts[20])
   for(let l=0;l<20;l++)branches.push(pts[l],pts[l+1])
  }
 }
 tree.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(branches),rootMat))
 // Batch the rigid details in local coordinates, retaining the moving joints.
 function batch(g){
  g.updateWorldMatrix(true,true)
  const inv=g.matrixWorld.clone().invert(),byMaterial=new Map()
  g.traverse(o=>{
   if(!o.isMesh)return
   if(!byMaterial.has(o.material))byMaterial.set(o.material,{pos:[],norm:[],idx:[]})
   const b=byMaterial.get(o.material),offset=b.pos.length/3,geo=o.geometry
   geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld))
   b.pos.push(...geo.attributes.position.array);b.norm.push(...geo.attributes.normal.array)
   for(const i of geo.index.array)b.idx.push(offset+i)
   geo.dispose()
  })
  g.clear()
  for(let [m,b] of byMaterial){
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
   geo.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3))
   geo.setIndex(b.idx);mesh(g,geo,m)
  }
 }
 ;[...legs,base,handle,bezel].forEach(batch)
 // Project the supplied front view in the rest pose. Each component keeps
 // its own UVs during disassembly. Off-axis views use the studio lighting.
 const source=new T.TextureLoader().load('images/lens.webp',()=>{pose=''})
 source.colorSpace=T.SRGBColorSpace
 const weight={value:0}
 root.updateMatrixWorld(true)
 root.traverse(obj=>{
  if(!obj.isMesh)return
  const geo=obj.geometry,pos=geo.attributes.position,uv=[],pt=new V()
  for(let j=0;j<pos.count;j++){
   pt.fromBufferAttribute(pos,j).applyMatrix4(obj.matrixWorld).applyAxisAngle(new V(1,0,0),-.97)
   const f=303/(1-pt.z/24)
   uv.push(.5+pt.x*f/1762,.5+pt.y*f/1302)
  }
  geo.setAttribute('referenceUV',new T.Float32BufferAttribute(uv,2))
 })
 for(const material of [silver,dark,white,glass]){
  material.onBeforeCompile=shader=>{
   shader.uniforms.refPhoto={value:source}
   shader.uniforms.refWeight=weight
   shader.vertexShader='attribute vec2 referenceUV; varying vec2 refCoord;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n refCoord=referenceUV;')
   shader.fragmentShader='uniform sampler2D refPhoto; uniform float refWeight; varying vec2 refCoord;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 tex=texture2D(refPhoto,refCoord).rgb;
     float ink=smoothstep(.001,.012,abs(tex.g-.013));
     outgoingLight=mix(outgoingLight,max(tex-vec3(.008),vec3(0.))*1.65,refWeight*(.8+.2*ink));
     #include <opaque_fragment>
   `)
  }
 }
 const axis=t=>new V(1.38*Math.sin(t*14)*t,1.65*Math.sin(t*19)*t,-.35-52*t)
 const sparks=[],tubes=[]
 // The first ring of each long strand starts at a short fibre tip.
 // Reveal only the leading part of each tube during disassembly.
 const front={value:0}
 const filament=silver.clone()
 const wire=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.29})
 filament.transparent=true
 for(const material of [wire,filament]){
  material.depthWrite=false
  material.onBeforeCompile=shader=>{
   shader.uniforms.front=front
   shader.vertexShader='varying float depthAlong;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n depthAlong=.12-position.z;')
   shader.fragmentShader='varying float depthAlong; uniform float front;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',
    'diffuseColor.a*=1.-smoothstep(front-.42,front,depthAlong);\n#include <opaque_fragment>')
  }
 }
 // One indexed buffer per finish, with all fibres' first rings first,
 // so a single draw range still reveals them together as the page scrolls.
 const count=shop?0:small?78:128
 const segments=small?120:150,sides=small?4:5
 const vertices=(segments+1)*(sides+1),stride=sides*6
 function makeBatch(num,material){
  const geo=new T.BufferGeometry(),size=vertices*num
  const indices=size>65535?new Uint32Array(segments*stride*num):new Uint16Array(segments*stride*num)
  const positions=new Float32Array(size*3)
  const normals=material===filament?new Float32Array(size*3):null
  geo.setAttribute('position',new T.BufferAttribute(positions,3))
  if(normals)geo.setAttribute('normal',new T.BufferAttribute(normals,3))
  geo.setIndex(new T.BufferAttribute(indices,1))
  tubes.push({geo,perRing:stride*num})
  mesh(bundle,geo,material)
  let written=0
  return tube=>{
   const offset=written*vertices
   positions.set(tube.attributes.position.array,offset*3)
   if(normals)normals.set(tube.attributes.normal.array,offset*3)
   const source=tube.index.array
   for(let j=0;j<segments;j++){
    const start=(j*num+written)*stride
    for(let k=0;k<stride;k++)indices[start+k]=source[j*stride+k]+offset
   }
   written++
   tube.dispose()
  }
 }
 const metalCount=Math.ceil(count/4)
 const metalBatch=count&&makeBatch(metalCount,filament)
 const wireBatch=count&&makeBatch(count-metalCount,wire)
 const point=new T.Object3D()
 const dots=count&&new T.InstancedMesh(new T.SphereGeometry(.031,8,6),new T.MeshBasicMaterial(),Math.ceil(count/3))
 if(dots){
  dots.frustumCulled=false
  dots.instanceMatrix.setUsage(T.DynamicDrawUsage)
  bundle.add(dots)
 }
 for(let i=0;i<count;i++){
  const pts=Array.from({length:112},(_,j)=>{
   let t=j/111,v=axis(t),a=i*2.4+t*(i%3?7:-9)+.09*Math.sin(t*42+i)
   let r=(.44+i%15*.039+.115*Math.sin(t*31+i)+.052*Math.cos(t*95+i))*(.8+1.12*Math.min(1,6*t))+Math.max(0,t-.76)*29
   return v.add(new V(r*Math.cos(a),r*Math.sin(a),0))
  })
  const tip=tips[i*47%tips.length]
  for(let j=0;j<4;j++)pts[j].lerp(tip,(1-j/4)**2)
  let c=new T.CatmullRomCurve3(pts)
  const append=i%4?wireBatch:metalBatch
  append(new T.TubeGeometry(c,segments,.003+.002*(i%5),sides,false))
  if(i%3===0)sparks.push(c)
 }
 const panel=host||document.querySelector("#optics")
 const leader=document.createElementNS('http://www.w3.org/2000/svg','svg')
 if(!shop){
  leader.setAttribute('class','leader')
  leader.innerHTML='<path fill="none" stroke="#fff9"/><circle r="3" fill="white"/>'
  panel.append(leader)
 }
 const display=shop&&!host?showcase(scene,root,panel.parentElement,renderer):null
 const fog=new T.FogExp2(0,.044)
 let previous=0,lastPaint=0,cx=0,cy=0,pose='',active=false
 new IntersectionObserver(([e])=>active=e.isIntersecting).observe(panel)
 function draw(ms){
  requestAnimationFrame(draw)
  if(!active||panel.style.visibility==='hidden')return
  const w=panel.clientWidth,h=panel.clientHeight
  if(!w||!h)return
  if(canvas.parentElement!==panel||canvas.clientWidth!==w||canvas.clientHeight!==h){
   panel.append(canvas);renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();panel.querySelector('.fallback').style.display='none';pose=''
  }
  const dt=Math.min(.09,(ms-previous)/1000)
  const ease=reduce?1:1-Math.exp(-11*Math.min(.08,(ms-previous)/1000));previous=ms
  cx+=(mouse[0]-cx)*ease;cy+=(mouse[1]-cy)*ease
  let [p,n]=progress,step=(a,b)=>T.MathUtils.smoothstep(p,a,b)
  const extended=display?.(dt,[cx,cy],reduce)
  const landing=host?parseFloat(host.dataset.land||0):0;const state=[w,h,p,n,landing,cx.toFixed(3),cy.toFixed(3),extended,progress[2]].join()
  if(pose===state){
   if(p<.65||reduce)return
   // Only the sparks move at rest. Keep scrolling and sent pulses at full rate.
   if((!progress[2]||ms-progress[2]>1650)&&ms-lastPaint<32)return
  }
  lastPaint=ms
  pose=state
  const open=step(.69,.94),spread=1-step(.72,.93)
  // The lens housing sits entirely behind the camera inside the nerve.
  if(!shop)for(const part of [feet,base,handle,bezel,dome,...legs])part.visible=n<.075
  if(!extended)root.visible=true
  if(!extended)root.rotation.set((landing*.97-.97+cy*.15+.60*step(.49,.81))*(1-open),shop?0:cx*.27*(1-open),shop?cx:(step(0,.7)*.57)*(1-open))
  legs.forEach(arm=>arm.rotation.y=landing*.28-.22*T.MathUtils.smoothstep(landing,.78,1)-.47*step(.02,.16)*spread)
  feet.position.z=-.66*step(.08,.27)*spread
  base.position.z=-1.52*step(.17,.34)*spread
  handle.position.y=1.64*step(.28,.44)
  handle.position.x=-4*step(.68,.9)
  bezel.position.z=1.17*step(.37,.54)
  bezel.rotation.z=step(.35,.55)*pi
  dome.position.z=2.16*step(.48,.65)
  dome.position.x=5*step(.65,.87)
  tree.position.z=.42*step(.59,.72)
  tree.scale.setScalar(1+step(.71,.91)*.85)
  tree.visible=p<.94
  rootMat.opacity=.46*(1-step(.83,.94))
  bundle.visible=!shop&&p>.50
  if(bundle.visible){
   front.value=5*step(.50,.73)+49*step(.67,.92)
   bundle.position.z=tree.position.z*(1-open)
   bundle.scale.setScalar(1+(tree.scale.x-1)*(1-open))
   for(const {geo,perRing} of tubes)geo.setDrawRange(0,perRing*Math.min(segments,Math.ceil(front.value*4)+12))
  }
  const t=.95*n,origin=axis(t),aspect=w/h
  weight.value=extended?0:(source.image?1:0)*.97*(1-step(.01,.32))*(1-landing)*Math.pow(Math.max(0,Math.cos(shop?cx:cx*.4)),5)
  const narrow=1-step(.18,.69)
  glass.opacity=.31+.67*weight.value
  rootMat.opacity*=1-.88*weight.value
  const span=shop?Math.max(4.30,5.82/aspect):Math.max(5.18,5.95/aspect)
  const dist=span/(2*Math.tan(21*pi/180))+narrow*17+step(.1,.45)*1.1
  cam.fov=2*Math.atan((span/2)/(dist-step(.1,.45)*1.1))*180/pi
  cam.updateProjectionMatrix()
  root.scale.setScalar(1-.06*step(.06,.3)*(1-open))
  cam.position.set(origin.x+cx*.65*open,origin.y-cy*.65*open+.48*step(.29,.64)*(1-open),origin.z+(dist+.35)*(1-step(.7,1)))
  cam.lookAt(axis(t+.061*open))
  fog.density=.044*(1-narrow);scene.fog=shop?null:fog
  const pulse=(ms-(progress[2]||-9999))/1650
  if(bundle.visible){
   let used=0
   sparks.forEach((curve,i)=>{
    const fired=!reduce&&pulse>=0&&pulse<=1
    const u=fired?t+Math.min(.33,.98-t)*(1-pulse)+i*.00035:(reduce?i*.039:(i*.137+ms*.000115*(n>.5?1:-1)+10000)%1)
    curve.getPoint(Math.min(1,u),point.position)
    if(.12-point.position.z>=front.value-.3)return
    point.scale.setScalar(fired?2.55:1)
    point.updateMatrix()
    dots.setMatrixAt(used++,point.matrix)
   })
   dots.count=used
   dots.instanceMatrix.needsUpdate=true
  }
  renderer.render(scene,cam)
  if(!shop && p>=.83) leader.style.opacity=0
  if(!shop && p<.83){
   const i=[.14,.28,.39,.52,.67].filter(a=>p>a).length
   const positions=[[1.52,-1.08,.24],[-.94,0,-.17],[0,.42,.81],[-.96,0,.2],[0,0,.92],[-.35,0,.21]]
   const target=[feet,base,handle,bezel,dome,tree][i].localToWorld(new V(...positions[i])).project(cam)
   const x=(target.x+1)*w/2,y=(1-target.y)*h/2
   leader.style.opacity=1-step(.7,.82)
   const fromX=w*.05,fromY=h-(w<851?.04:.07)*h-document.querySelector('.annotation').offsetHeight-6
   leader.firstChild.setAttribute('d','M'+fromX+' '+fromY+'h'+w*.11+'L'+x+' '+y)
   leader.lastChild.setAttribute('cx',x);leader.lastChild.setAttribute('cy',y)
  }
 }
 requestAnimationFrame(draw)
}
