import * as T from './three.js';

// A seamless relief tile. Both the broken faces and the formwork use the same aggregate.
function mineral(random) {
  const size = 256;
  const tile = new Float32Array(size*size);
  for (let cells=4; cells<=size; cells*=2) {
    const grid = Float32Array.from({length:cells*cells},()=>random()-.5);
    const strength = cells<32 ? .18 : cells<128 ? .24 : .54;
    const at = (u,v) => grid[(v%cells)*cells+(u%cells)];
    for (let y=0;y<size;y++) {
      const row = y/size*cells, j = Math.floor(row), b = row-j;
      for(let x=0;x<size;x++) {
        const col = x/size*cells, i = Math.floor(col), a = col-i;
        const top = at(i,j)*(1-a)+at(i+1,j)*a;
        const bottom = at(i,j+1)*(1-a)+at(i+1,j+1)*a;
        tile[y*size+x] += strength*(top*(1-b)+bottom*b);
      }
    }
  }
  for (let k=0;k<1200;k++) {
    const cx = Math.floor(random()*size), cy = Math.floor(random()*size);
    const r = 1+Math.floor(random()**7*5);
    for(let i=-r;i<=r;i++) for(let j=-r;j<=r;j++) {
      if(i*i+j*j>r*r) continue;
      const index = ((cy+j+size)%size)*size+(cx+i+size)%size;
      tile[index] += j<r*.42 ? -.31 : .17;
    }
  }
  const bytes = Uint8Array.from(tile,n=>Math.max(0,Math.min(255,132+170*n)));
  const map = new T.DataTexture(bytes,size,size,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function buildWall(canvas,reduced,sites,project) {
  const renderer = new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(67,1,.045,76);
  const low = innerWidth<780;
  let seed = 701;
  const random = ()=>(seed=seed*16807%2147483647)/2147483647;
  const pi = Math.PI;
  const axis = d => 1.18*Math.sin(d*.39)*Math.sin(Math.max(0,Math.min(1,d/18))*pi);
  const elapsed = {value:0}, entry = {value:0};
  scene.background = new T.Color(0x989898);
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1.22:1.25,Math.sqrt(1800000/(innerWidth*innerHeight))));

  const cement = new T.ShaderMaterial({
    uniforms:{stone:{value:mineral(random)}},
    vertexShader:`
      attribute float tone;
      varying vec3 pos;
      varying vec3 wallNormal;
      varying float shade;
      void main(){
        vec4 world = instanceMatrix*vec4(position,1.);
        pos = world.xyz;
        wallNormal = normalize(mat3(instanceMatrix)*normal);
        shade = tone;
        gl_Position = projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      uniform sampler2D stone;
      varying vec3 pos;
      varying vec3 wallNormal;
      varying float shade;
      void main(){
        vec3 n=normalize(wallNormal);
        vec3 face=abs(n);
        vec2 uv=face.y>.65?pos.xz:(face.x>.65?pos.zy:pos.xy);
        float grain=texture2D(stone,uv*.29+shade).r;
        float fines=texture2D(stone,uv*1.35).r;
        float streak=texture2D(stone,uv*vec2(.65,.035)).r;
        float pits=texture2D(stone,uv*.083).r;
        float rock=clamp(.24+1.5*grain+.62*fines+.9*streak+.7*pits-1.08,.12,2.);
        float d=-pos.z;
        float light=dot(n,normalize(vec3(.35,.91,.21)))*.5+.5;
        float cut=pow(abs(cos(.68*d+pos.x*.24)),9.);
        float top=smoothstep(.15,5.4,pos.y);
        float occlusion=clamp(1.03-abs(pos.x)*.115,.11,1.);
        float skylight=(.16+.63*cut)*(.37+.72*top);
        float value=(.029+light*skylight*occlusion)*rock*shade;
        float eyeDist=length(cameraPosition-pos);
        float edgeLight=pow(1.-abs(dot(n,normalize(cameraPosition-pos))),5.);
        value+=.13*edgeLight*grain;
        float bounce=exp(-2.*length(vec2(pos.y-1.52,pos.z+18.6)));
        value+=bounce*(.21+.53*grain);
        float viewLight=exp(-.05*eyeDist*eyeDist)*.096;
        value+=viewLight*grain;
        float fog=1.-exp(-.00195*eyeDist*eyeDist);
        value=mix(value,.39+.26*top,fog);
        gl_FragColor=vec4(vec3(value),1.);
      }`
  });

  // Formwork, overhanging layers, exposed rock and the two opposing faces of the joint.
  const plates=[],chips=[],steel=[];
  const transform = new T.Object3D();
  function piece(list,x,y,d,w,h,l,shade,rx=0,ry=0,rz=0){
    transform.position.set(x,y,-d);
    transform.rotation.set(rx,ry,rz);
    transform.scale.set(w,h,l);
    transform.updateMatrix();
    list.push({matrix:transform.matrix.clone(),shade});
  }
  function batch(list,geometry,material) {
    geometry.setAttribute('tone',new T.InstancedBufferAttribute(Float32Array.from(list,o=>o.shade),1));
    const mesh = new T.InstancedMesh(geometry,material,list.length);
    list.forEach((obj,i)=>mesh.setMatrixAt(i,obj.matrix));
    scene.add(mesh);
    return mesh;
  }
  for (let i=-5;i<=8;i++) {
    const d = i*2.35;
    const x = axis(d);
    for(const side of [-1,1]) {
      const offset = side*(1.12+random()*.045);
      piece(plates,x+offset,-.23,d,2.25,.44,2.32,.68+random()*.44,0,0,(random()-.5)*.032);
      const sectionX=x+side*(4.15+random()*.98);
      for(let level=-1;level<4;level++){
        if (level>0 && random()<.23) continue;
        const depth = 1.45+random()*1.7;
        piece(plates,sectionX+side*random()*.4,level*2.53+.68,d,depth,2.51,2.3,.57+random()*.74,0,0,(random()-.5)*.085);
        if (level===0) {
          for (let j=0;j<4;j++) piece(plates,sectionX-side*(depth*.5+.03),.4+j*.34,d,.085,.029,2.3,.2);
        }
      }
      piece(plates,x+side*7.75,2,d,1,16,2.345,1);
      const reach=1.38+random()*2;
      piece(plates,x+side*(3.52-reach*.45),5.4+random()*1.7,d,reach,2.3,1.66+random()*.66,.85,0,0,side*random()*.19);
      if (i%2===0) {
        const sx=x+side*(2.45+random()*.72);
        piece(plates,sx,2.14,d,.54,6.45,.78,.89,0,side*.08);
        piece(plates,sx-side*.19,4.32,d,1.05,.64,.8,1.14);
        for(let j=0;j<4;j++)piece(steel,sx-side*.31,2.13,d-.24+.16*j,.015,4.9,.015,.42);
      }
      for(let j=0;j<(low?14:28);j++){
        const s=.03+random()**3*.47;
        const px=x+side*(1.35+random()*1.26);
        piece(chips,px,random()*.21-.06,d+random()*2.36,s,s*random(),s*.84,.35+random()*.95,random(),random(),random());
      }
      // A ragged inner surface between the slabs.
      for(let j=0;j<(low?12:22);j++) {
        const h=.14+random()**2*.79;
        piece(chips,x+side*(2.74+random()*.71),random()*5.4-.2,d+random()*2,h,h*.91,h*1.6,.68+random()*.45,random(),random(),random());
      }
    }
    if (i%3===0) {
      piece(plates,x,5.85,d,9,1.24,1.09,.97,.18,.07,.07);
      for(let j=0;j<4;j++) piece(steel,x,5.03-j*.064,d+.21,.012,8,.012,1,0,0,pi/2);
    }
  }
  // Strongest compression, at the narrow gap between the opposing concrete plates.
  for(const sign of [-1,1]){
    piece(plates,0,1.52+sign*1.63,18.62,6.4,2.94,1.17,1.3,0,.03,sign*.028);
    for(let i=0;i<80;i++) {
      const r=random()*.11+.022;
      piece(chips,random()*5.8-2.9,1.52+sign*(.19+random()*.33),17.99,r,r*.75,r*.85,.95,random(),random(),random());
    }
  }
  // The wall opens onto an abandoned industrial interchange. Its piers,
  // cantilevers, trusses and wiring share a single instanced box buffer.
  const street=[], drums=[];
  const block=(...args)=>piece(street,...args);
  const post=(x,d,y,h,r,shade)=>piece(drums,x,y,d,r,h,r,shade);
  const beam=(a,b,w,shade,h=w)=>{
    const from=new T.Vector3(a[0],a[1],-a[2]), to=new T.Vector3(b[0],b[1],-b[2]);
    transform.position.lerpVectors(from,to,.5);
    transform.scale.set(w,h,from.distanceTo(to));
    transform.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),to.sub(from).normalize());
    transform.updateMatrix();
    street.push({matrix:transform.matrix.clone(),shade});
  };
  block(0,-.34,53,110,.6,68,.44);
  // A monumental ribbed service core with an offset horizontal volume.
  function tower(x,d,w,h,l){
    block(x,h/2,d,w,h,l,.69);
    const front=d-l/2;
    for(let i=0;i<5;i++){
      const u=x+w*(i/5-.395);
      block(u,h*.5,front-.22,.34,h,.62,.45);
      block(u+.24,h*.5,front-.08,.12,h,.24,.13);
    }
    block(x+.28*w,h*.5,front-.64,w*.24,h+2.6,1.58,.85);
    for(let k=0;k<6;k++){
      const height=1+random()*5;
      post(x+(random()-.5)*w,d,h+height/2,height,.045,.18);
    }
    for(let j=1;j<h/3;j++)block(x-w*.26,3*j,front-.34,w*.43,.49,.21,.08);
  }
  tower(-12,46,9,38,12);
  tower(12.6,43,9.5,35,12);
  tower(4.2,62,7.3,25,10);
  tower(-6,72,8,36,11);
  tower(16,75,10,42,12);
  for(let i=-5;i<=5;i++)block(i*6,7,82,5,21+random()*36,7,.54);
  // Exposed skeleton on the left. Missing bays let the sky through.
  for(let i=0;i<4;i++){
    const d=29+i*5.2;
    for(const x of [-14,-8.4]){
      block(x,13,d,1.21,26,1.35,.72);
      for(let j=1;j<=6;j++){
        const y=j*4.12;
        block(x,y,d,1.8,.87,2,.82);
        if(i!==3 && !(i===1 && j===3)){
          block(x,y,d+2.6,.81,.74,5.25,.78);
          if((i+j)%3===1)beam([x,y,d],[x,y+4.12,d+5.2],.24,.45);
        }
        if(x===-14)block(-11.2,y,d,5.6,.8,1,.63);
      }
    }
  }
  // Motor hall, suspended above the ground. Horizontal ribbon glazing.
  block(11.9,10,32,12.7,7.5,9,.78);
  for(const y of [6.8,11.8,13.4]){
    block(11.65,y,32,13.43,.45,9.8,.87);
    block(5.5,y-.53,32,.16,.51,8.85,.08);
  }
  for(const d of [29,35]){
    block(8,3,d,2.4,6.6,2.25,.66);
    beam([8,1,d],[5.3,6.6,d],.95,.58);
  }
  post(13.5,53,9,18,6,.86);
  for(const y of [4,9,14,18])post(13.5,53,y,.87,6.35,.21);
  // Elevated curve, with a second, distant crossing at a different height.
  const ramp=t=>[6.1+21*Math.cos(t),7.4+.8*t,31+18*Math.sin(t)];
  for(let i=0;i<42;i++){
    const a=.27+i*.067,b=a+.067;
    const point=(t,r,h)=>{const [x,y,d]=ramp(t);return [x+r*Math.cos(t),y+h,d+r*Math.sin(t)]};
    beam(point(a,0,0),point(b,0,0),4.3,.67,1.13);
    for(const side of [-1,1]){
      beam(point(a,side*2.08,.67),point(b,side*2.08,.67),.24,.87,.32);
      beam(point(a,side*1.41,-.67),point(b,side*1.41,-.67),.54,.35,.47);
    }
    if(i%9===4){
      const [x,y,d]=ramp(a);
      block(x,y*.5,d,1.67,y,1.52,.62);
      for(const sign of [-1,1])beam([x,y-3,d],point(a,sign*1.72,-.56),.78,.76);
    }
  }
  block(-3.3,18.3,48,31,3.8,5.8,.73);
  block(-3.3,18.75,45.05,30,.8,.25,.08);
  block(-4,15.9,48,28,.46,4,.28);
  for(let i=0;i<14;i++)block(i*2-17,18.7,44.82,.15,1,.27,.54);
  // Recessed service lights, in short broken strips along the span.
  for(let i=0;i<31;i++){
    const a=1.18+i*.052;
    const [x,y,d]=ramp(a);
    if(i%7!==0)block(x,y-.574,d,.43,.045,.08,4);
  }
  block(4.69,6.55,32.48,.41,6.7,.28,.14);
  for(const x of [4.57,4.78]){
    for(let j=0;j<6;j++)if(j!==2)block(x,3.8+j*1.1,32.33,.047,.99,.048,4);
  }
  for(let j=0;j<16;j++)block(4.5,2+j*1.1,56.5,.075,.86,.06,4);
  // Foreground pylons and sagging transmission lines.
  for(const [x,d,h] of [[5.65,34,32],[-7.3,38,28],[19,49,41],[-16,58,39]]){
    block(x,h/2,d,2.4,h,2.8,.76);
    block(x-.85,h/2,d-1.42,.24,h,.18,.18);
    for(let j=1;j<h/3;j++)block(x,3*j,d,2.52,.14,2.92,.31);
    for(let j=0;j<3;j++)post(x+.52*j,d-1.44,h/2,h,.086,.25);
  }
  for(let n=0;n<8;n++){
    const cable=u=>[-7.3+12.95*u,9.3+n*.38-4*u*(1-u)*(1.65+n*.26)+1.2*u,38-4*u+n*.12];
    for(let j=0;j<16;j++)beam(cable(j/16),cable((j+1)/16),n%3?.025:.058,.16);
  }
  for(const side of [-1,1]){
    for(let i=0;i<11;i++)block(side*2.4,.02,27+i*3,.16,.13,2.98,.49);
    for(let i=0;i<145;i++){
      const size=.06+random()**3*1.3;
      block(side*(2.6+random()*5),size*.17,25+random()*22,size,.6*size,1.3*size,.4+random()*.46,random(),random(),random());
    }
  }
  // Deep directional shadows, formwork joints and vertical runoff stains.
  const facade=new T.ShaderMaterial({
    uniforms:cement.uniforms,vertexShader:cement.vertexShader,
    fragmentShader:`
      uniform sampler2D stone;
      varying vec3 pos;
      varying vec3 wallNormal;
      varying float shade;
      void main(){
        vec3 n=normalize(wallNormal);
        vec2 uv=abs(n.y)>.65?pos.xz:(abs(n.x)>.65?pos.zy:pos.xy);
        float runoff=texture2D(stone,uv*vec2(.24,.012)).r;
        float grit=texture2D(stone,uv*.15).r;
        float seams=step(.987,fract(uv.x*.47))+.6*step(.987,fract(uv.y*.43));
        float sun=max(0.,dot(n,normalize(vec3(-.72,.82,.39))));
        float sky=smoothstep(-.4,.6,pos.x+.46*pos.y-.26*pos.z-9.);
        float ao=.39+.61*smoothstep(-.1,5.,pos.y);
        float surface=clamp(.65+ .54*(runoff-.5)+.82*(grit-.5)+.42*(texture2D(stone,uv*.92).r-.5)-.14*seams,.15,1.4);
        float light=shade*surface*(.18+.48*sun+.34*sky*sun+.09*n.y)*ao;
        if(shade>3.)light=1.;
        float distanceToEye=length(pos-cameraPosition);
        float haze=1.-exp(-.00072*pow(max(0.,distanceToEye-8.),2.));
        float fog=.67+.17*smoothstep(0.,29.,pos.y);
        gl_FragColor=vec4(vec3(mix(light,fog,haze)),1.);
      }`
  });
  batch(street,new T.BoxGeometry(),facade).renderOrder=1;
  batch(drums,new T.CylinderGeometry(1,1,1,32),facade).renderOrder=1;
  const interior=[
    batch(plates,new T.BoxGeometry(),cement),
    batch(chips,new T.IcosahedronGeometry(1,0),cement),
    batch(steel,new T.CylinderGeometry(1,1,1,6),cement)
  ];

  // The floor lines are ribbons in world space with a soft fringe and a travelling pulse.
  const positions=[],params=[],indices=[];
  const strands=31, steps=164;
  const heightAt=d=>.18+1.34*Math.exp(-.085*(18.6-d)**2);
  const probe=new T.Vector3();
  for(let i=0;i<strands;i++){
    const u=(i-(strands-1)/2)/((strands-1)/2);
    const phase=random()*pi*2;
    const a=1.5+random()*2;
    for(let j=0;j<=steps;j++){
      const d=-7+27*j/steps;
      const fromJoint=Math.abs(18.6-d);
      const spread=1-Math.exp(-.145*fromJoint*fromJoint);
      const pinched=1-Math.exp(-.019*fromJoint*fromJoint);
      const squeeze=.32*Math.exp(-((d-sites[0].d)**2))+.72*Math.exp(-((d-sites[1].d)**2)*.7);
      const x=axis(d)+u*(.078+pinched*1.48)*(1-squeeze)+(.046*Math.sin(phase+d*.72)+.014*Math.cos(d*a+phase))*spread;
      const y=heightAt(d)+spread*(.065*Math.sin(phase+d*1.28)+.18*u*u+.035*Math.cos(phase+d*.45));
      const k=positions.length/3;
      for(const wing of [-1,1]) {
        positions.push(x,y,-d);
        params.push(wing,phase,i%6===0?1:0);
      }
      if(j) indices.push(k-2,k-1,k,k,k-1,k+1);
    }
  }
  const stream=new T.BufferGeometry();
  stream.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  stream.setAttribute('info',new T.Float32BufferAttribute(params,3));
  stream.setIndex(indices);
  const energy=new T.ShaderMaterial({
    uniforms:{elapsed,entry},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      uniform float elapsed;
      uniform float entry;
      attribute vec3 info;
      varying vec4 trace;
      void main(){
        vec3 p=position;
        float d=-p.z;
        // At the exit of the optic nerve, the outer filaments spiral down
        // into the same ribbon that continues all the way to the joint.
        float tail=(1.-smoothstep(.2,.94,entry))*(1.-smoothstep(0.,8.,d+6.8*(1.-entry)));
        float angle=info.y+d*.71;
        p.xy=mix(p.xy,vec2(cos(angle)*2.85,1.65+sin(angle)*2.1),tail);
        float wave=sin(info.y+d*1.4+elapsed*2.);
        p.y+=.018*wave*smoothstep(.2,3.,abs(18.6-d));
        float distanceToEye=length(cameraPosition-p);
        p.x+=info.x*(.021+.019*info.z+.003*distanceToEye);
        trace=vec4(info.xy, d, info.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform float elapsed;
      varying vec4 trace;
      void main(){
        float x=abs(trace.x);
        float power=pow(1.-x,9.)+.078*pow(1.-x,2.);
        float pulse=pow(max(0.,cos(trace.z*.96-elapsed*3.1+trace.y*.42)),14.);
        float joint = smoothstep(0.,2.8,abs(trace.z-18.6));
        float light=(.5+trace.w*.55+pulse*1.63)*(.33+.67*joint);
        gl_FragColor=vec4(vec3(1.),power*light*(1.-smoothstep(18.45,19.12,trace.z))*(1.-smoothstep(16.,18.3,-cameraPosition.z)));
      }`
  });
  energy.forceSinglePass=true;
  scene.add(new T.Mesh(stream,energy));

  const specks=new T.BufferGeometry();
  const xyz=[];
  for(let i=0;i<(low?670:1800);i++) xyz.push(random()*8-4,random()*5,6-33*random());
  specks.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  const flecks=new T.Points(specks,new T.PointsMaterial({color:0xffffff,size:.012,transparent:true,opacity:.48,depthWrite:false}));
  scene.add(flecks);
  let width=0,height=0,oldPose='';
  return (state,time) => {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if (!w || !h) return;
    if (w!==width || h!==height) {
      width=w;
      height=h;
      renderer.setSize(w,h,false);
      camera.aspect=w/h;
      camera.fov=camera.aspect<.86 ? 79 : 65;
      camera.updateProjectionMatrix();
      oldPose='';
    }
    if(reduced) {
      const pose=Object.values(state).join();
      if(pose===oldPose) return;
      oldPose=pose;
    }
    const t=reduced ? 0 : time*.001;
    elapsed.value=t;
    entry.value=state.entry;
    flecks.position.y=Math.sin(t*.34)*.064;
    flecks.position.x=Math.cos(t*.25)*.052;
    const distance=state.distance*15.65-(1-state.entry)*6.8;
    const centre=axis(distance);
    const pan=state.side*(1-.45*state.distance);
    const look=axis(distance+3.75)-centre-pan*.9;
    const lift=state.distance**3;
    const bob=reduced?0:Math.sin(distance*3.45)*.025;
    camera.position.set(centre+pan,1.47+.16*lift+bob+1.05*(1-state.entry),-distance);
    camera.rotation.set(-.159+.122*lift-state.pitch,-Math.atan2(look,4.75)-state.yaw,0,'YXZ');
    const exit=state.exit;
    if(exit>0){
      const align=T.MathUtils.smoothstep(exit,0,.24);
      const rise=T.MathUtils.smoothstep(exit,.45,1);
      camera.position.set((centre+pan)*(1-align),T.MathUtils.lerp(camera.position.y,1.52,align)+.23*rise,-distance-exit*9.5);
      camera.rotation.set(camera.rotation.x*(1-align)+ .305*rise,camera.rotation.y*(1-align)-.035*rise,0,'YXZ');
    }
    scene.background.setScalar(.52+.29*T.MathUtils.smoothstep(exit,.18,.52));
    for(const mesh of interior)mesh.visible=exit<.74;
    renderer.render(scene,camera);
    sites.forEach(({d},i)=>{
      probe.set(axis(d),heightAt(d),-d).project(camera);
      project(i,(1+probe.x)*.5*w,(1-probe.y)*.5*h,d-distance,probe.z<1&&probe.z>0);
    });
  };
}
