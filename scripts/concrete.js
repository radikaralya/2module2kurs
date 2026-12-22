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
  // Beyond the joint the two faces frame a sunlit street. Keep the same
  // world coordinates, concrete grain and camera through the whole crossing.
  const street=[];
  piece(street,0,-.25,44,78,.48,49,.92);
  for(let i=0;i<14;i++)piece(street,0,.002,26+i*3,.095,.01,1.3,1.75);
  for(const sign of [-1,1]){
    piece(street,sign*5.6,.02,43,3.8,.18,47,1.05);
    for(let i=0;i<5;i++){
      const d=26+i*9, floors=3+Math.floor(random()*6);
      const x=sign*(6.1+random()*2);
      piece(street,x+sign*3,floors*1.23,d,6,floors*2.46,8.35,.76);
      for(let j=0;j<floors;j++){
        const y=j*2.46;
        piece(street,x-sign*.45,y+.15,d,1.45,.29,8.55,1.2);
        piece(street,x-sign*.05,y+1.29,d,.14,1.78,7.9,.12);
        for(let k=-2;k<=2;k++)
          piece(street,x-sign*.32,y+1.24,d+k*1.95,.72,2.4,.15,1);
      }
    }
    for(let i=0;i<6;i++){
      const d=28+i*7;
      piece(street,sign*3.94,1.77,d,.075,3.55,.075,.32);
      piece(street,sign*3.48,3.54,d,1,.065,.065,.32);
      piece(street,sign*3.09,3.5,d,.43,.09,.19,.68);
    }
  }
  for(let i=-6;i<=6;i++){
    const h=5+random()*16;
    piece(street,i*5,h/2,67+random()*8,4.7,h,7,.55);
  }
  // Fade the far skyline into morning haze. Recessed windows stay dark.
  const facade=cement.clone();
  facade.uniforms=cement.uniforms;
  facade.fragmentShader=cement.fragmentShader.replace('gl_FragColor=vec4(vec3(value),1.);', `
    float tint=shade;
    float sun=.65+.35*dot(n,normalize(vec3(-.6,.9,.45)));
    float shadow=smoothstep(-.2,.2,pos.x+.32*pos.z+10.-pos.y*.85);
    if(shade<.15){
      vec2 pane=fract(pos.zy*vec2(1.02564,.813));
      float frame=step(.96,pane.x)+step(.94,pane.y);
      float glass=.09+.16*fract(sin(dot(floor(pos.zy*vec2(1.02564,.813)),vec2(28.1,14.4)))*389.);
      tint=mix(glass+.18*shade,1.,min(1.,frame));
    }
    float v=(.23+.62*grain+.21*fines)*tint*sun*(.47+.53*shadow);
    if(pos.y<.14) v*=.65+.35*smoothstep(0.,3.,5.-abs(pos.x));
    gl_FragColor=vec4(vec3(mix(v,.9,smoothstep(6.,53.,eyeDist))),1.);
  `);
  batch(street,new T.BoxGeometry(),facade);
  batch(plates,new T.BoxGeometry(),cement);
  batch(chips,new T.IcosahedronGeometry(1,0),cement);
  batch(steel,new T.CylinderGeometry(1,1,1,6),cement);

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
        gl_FragColor=vec4(vec3(1.),power*light*(1.-smoothstep(18.45,19.12,trace.z)));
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
      camera.rotation.set(camera.rotation.x*(1-align)+.17*rise,camera.rotation.y*(1-align)-.12*rise,0,'YXZ');
    }
    scene.background.setScalar(.52+.43*T.MathUtils.smoothstep(exit,.18,.52));
    renderer.render(scene,camera);
    sites.forEach(({d},i)=>{
      probe.set(axis(d),heightAt(d),-d).project(camera);
      project(i,(1+probe.x)*.5*w,(1-probe.y)*.5*h,d-distance,probe.z<1&&probe.z>0);
    });
  };
}
