function createWalk(story, stage, scanner, reduced) {
  const box = document.querySelector('.walk');
  const canvas = document.querySelector('#world');
  const report = document.querySelector('.result');
  const passage = stage.querySelector('.passage');
  const outside = passage.querySelector('.outside');
  const tally = box.querySelector('#tally');
  const title = box.querySelector('h2');
  const copy = box.querySelector('.walk-copy p');
  const hint = box.querySelector('.hint');
  const clock = box.querySelector('time');
  const finish = document.querySelector('#finish');
  const back = box.querySelector('[data-dir="-1"]');
  const forward = box.querySelector('[data-dir="1"]');
  const entrance = document.querySelector('#terms');
  const pressed = new Set();
  const limit = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
  const camera = {distance: 0, yaw: 0, pitch: 0, side: 0, entry: 0, exit: 0};
  const aim = {...camera};
  const pages = () => Math.max(1, story.offsetHeight - stage.offsetHeight - entrance.offsetTop);
  let lastPaint=-100, frame = 0, previous = 0, elapsed = 0, timeLeft = 60;
  let active = false, running = false, complete = false;
  let crossing = false, flight = 0, atEnd = false;
  let zone = -1, hold = null, drag = null, furthest = 0, render, preparing;

  function prepareScene() {
    preparing = import('./concrete.js?v=19').then(module => module.buildWall(canvas, reduced,sites,project))
      .catch(error => {
        console.warn('Упрощённое отображение бетона', error);
        const flat = document.createElement('canvas');
        flat.id = 'wallFallback';
        canvas.after(flat);
        canvas.hidden = true;
        const ctx = flat.getContext('2d');
        return (view, time) => {
          flat.style.opacity = canvas.style.opacity;
          flat.style.filter = view.exit ? 'brightness('+(1+view.exit*3)+')' : '';
          flat.width = flat.clientWidth;
          flat.height = flat.clientHeight;
          const w = flat.width, h = flat.height;
          ctx.fillStyle = '#080808';
          ctx.fillRect(0,0,w,h);
          ctx.translate(w*(.5-view.yaw*.2) - view.side*w*.13,h*.46-view.pitch*h*.2);
          for (let i=28; i>0; i--) {
            const z = i - ((view.distance*14+view.exit*4)%1);
            const size = h * 2.4/z;
            ctx.strokeStyle = 'rgba(255,255,255,'+(.34-i*.011)+')';
            ctx.strokeRect(-size,-size*.7,size*2,size*1.4);
          }
          sites.forEach((s,i)=>project(i,w*.5,h*.56,s.d-view.distance*15.65,i===zone));
          ctx.rotate(-Math.PI/2);
          ctx.translate(-h*(.86-view.distance*.34),-w*.45);
          drawSection(ctx,h*1.28,w*.9,false,reduced?0:time/1000);
        };
      }).then(paint => { render = paint; requestFrame(); });
  }

  function go(distance) {
    const top = entrance.offsetTop + limit(distance) * pages();
    if (window.glide) window.glide.scrollTo(top, {immediate:true,force:true});
    else window.scrollTo(0, top);
  }

  function release() {
    pressed.clear();
    hold = drag = null;
  }

  // Distances correspond to the three constrictions of the ribbon in concrete.js.
  const sites=[
    {d:4.5,name:'Основание',level:'Слабое',note:'Линии далеко друг от друга. Нагрузка распределена по широкой полосе.'},
    {d:10,name:'Под опорой',level:'Среднее',note:'Под опорой линии сходятся. Та же нагрузка приходится на меньшую площадь.'},
    {d:18.55,name:'Стык плит',level:'Сильное',note:'Здесь плиты соприкасаются узкими кромками. Через щель между ними можно выйти наружу.'}
  ];
  const readings=new Set();
  const probes=box.querySelector('.probes');
  function describe(heading,description){
    title.textContent=heading;
    copy.textContent=description;
    if(!reduced)title.parentNode.animate([{opacity:.3,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:320});
  }
  function setLabel(i) {
    const site=sites[i], b=site.button;
    const label=b.querySelector('span');
    const sampled=readings.has(i);
    b.classList.toggle('sampled',sampled);
    b.classList.toggle('orient',!!site.outside);
    label.textContent=site.outside?'К замеру':sampled?site.level+' сжатие':'Измерить сжатие';
    if(sampled && !site.outside){
      const detail=document.createElement('em');
      detail.textContent=['Линии далеко друг от друга','Под опорой линии сходятся','Линии сливаются на стыке'][i];
      label.append(detail);
    }
    b.setAttribute('aria-label',site.name+'. '+(sampled&&!site.outside?site.level+' сжатие. '+site.note:label.textContent));
  }
  sites.forEach((site,i)=>{
    const b=site.button=document.createElement('button');
    b.className='probe';
    b.hidden=true;
    b.append(document.createElement('span'));
    b.style.setProperty('--spacing',[13,7,3][i]+'px');
    setLabel(i);
    b.onclick=()=>{
      if(!running)return;
      if(site.outside){
        aim.yaw=aim.pitch=aim.side=0;
        go([0,.36,1][i]);
        return;
      }
      readings.add(i);
      setLabel(i);
      tally.textContent='Замеры '+readings.size+' / 3';
      describe(site.name,site.note);
      if(!reduced){
        b.querySelector('span').animate([{opacity:0,translate:'0 9px'},{opacity:1,translate:'0 0'}],{duration:380});
        b.animate([{outline:'2px solid white',outlineOffset:'0px'},{outline:'1px solid transparent',outlineOffset:'34px'}],{duration:700});
      }
    };
    probes.append(b);
  });
  function project(i,x,y,gap,visible){
    const b=sites[i].button;
    const show=running && i===zone;
    if(b.hidden === show) b.hidden = !show;
    if(!show)return;
    const w=box.clientWidth,h=box.clientHeight;
    const out=!visible || gap<1 || x<30 || x>w-30 || y<0 || y>h;
    if(out){x=w*.5;y=h*.54;}
    if(out!==sites[i].outside){
      sites[i].outside=out;
      setLabel(i);
    }
    x=limit(x,36,w-36);
    y=limit(y,h*.44,h*.68);
    b.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
    b.style.setProperty('--offset',(limit(x,130,w-130)-x)+'px');
    b.classList.toggle('above',y>h*.59 && h>520);
  }
  function readZone(position) {
    const next=position<.14?0:position<.50?1:2;
    if(next===zone)return;
    zone=next;
    const s=sites[next];
    const instructions=[
      'Сравните сжатие бетона в трёх точках. Через минуту вы выйдете наружу. Точки можно пропускать.',
      'Здесь на плиту давит опора. Нажмите на круг и сравните сжатие с основанием.',
      'Измерьте сжатие на стыке. Через щель между плитами можно пройти наружу.'
    ];
    describe(s.name,readings.has(next)?s.note:instructions[next]);
    box.classList.toggle('at-seam',zone===2);
    finish.textContent=zone===2?'Сквозь стену':'Выйти раньше';
  }

  function reset() {
    release();
    elapsed = furthest = timeLeft = 0;
    zone = -1;
    running = complete = crossing = false;
    flight = camera.exit = aim.exit = 0;
    passage.hidden = outside.hidden = true;
    stage.classList.remove('crossing');
    tally.textContent='Замеры 0 / 3';
    readings.clear();
    for(const s of sites)s.outside=null;
    sites.forEach((s,i)=>{s.button.hidden=true;setLabel(i);});
    aim.yaw = aim.pitch = aim.side = 0;
    stage.classList.remove('finished');
    report.hidden = true;
    box.inert = true;
    hint.classList.remove('quiet');
    clock.textContent = '1:00';
    box.classList.remove('at-seam');
  }

  function section() {
    const plot = report.querySelector('canvas');
    const width = plot.clientWidth, height = plot.clientHeight;
    const ratio = Math.min(2,devicePixelRatio);
    plot.width = width * ratio;
    plot.height = height * ratio;
    const ctx = plot.getContext('2d');
    ctx.scale(ratio,ratio);
    if(readings.size){
      const size=Math.max(11,Math.min(15,height*.19,width/25));
      ctx.font=size+'px G, sans-serif';
      ctx.textBaseline='middle';
      sites.forEach(({name,level},i)=>{
        const y=height*(i+.5)/3,seen=readings.has(i);
        ctx.fillStyle=seen?'white':'#aaa';
        ctx.fillText(name,0,y);
        ctx.fillText(seen?level:'Нет замера',width*.68,y);
        for(let j=0;j<(seen?[4,9,18][i]:1);j++)ctx.fillRect(width*.32+j*width*.016,y-size*.5,2,size);
      });
      plot.setAttribute('aria-label',sites.map((s,i)=>s.name+' — '+(readings.has(i)?s.level:'нет замера')).join('. '));
      return;
    }
    const showSeam = scanner.compressed || furthest>.87;
    const viewed = Math.min(furthest,.86);
    const length = showSeam ? width : width/(.34+.26*viewed);
    drawSection(ctx, length, height, showSeam, 0);
    plot.setAttribute('aria-label',showSeam?'Схема стены. Кругом отмечена область, где линии сходятся.':furthest>.32?'Промежутки между линиями сужаются.':'Участок с широкими промежутками между линиями.');
  }

  // The trip through the joint and the report are two separate states.
  function end() {
    if(!running)return;
    release();
    running=false;
    crossing=true;
    flight=0;
    stage.classList.add('crossing');
    box.inert=true;
    passage.hidden=false;
    passage.querySelector('button').textContent='Пропустить пролёт';
    passage.focus({preventScroll:true});
    previous=performance.now();
    outside.querySelector('p').textContent=readings.size
      ? 'Пока вы измеряли сжатие бетона, стена смотрела вашими глазами. Теперь вы видите улицу с её стороны.'
      : 'Пока вы шли сквозь бетон, стена смотрела вашими глазами. Теперь вы видите улицу с её стороны.';
    requestFrame();
  }

  function showReport() {
    if(!crossing)return;
    crossing=false;
    complete=true;
    passage.hidden=true;
    stage.classList.remove('crossing');
    const text=report.querySelector('.finding p');
    const measured=sites.filter((_,i)=>readings.has(i));
    const strongest=measured.at(-1);
    if(!strongest){
      text.textContent='Замеров нет. Пройдите ещё раз и нажмите на круг в каждой точке, чтобы узнать, где бетон сжат сильнее.';
    }else if(measured.length===1){
      text.textContent=(strongest===sites[2]?'На стыке вся нагрузка приходится на узкую кромку.':strongest.note)+' Для сравнения нужен ещё один замер.';
    }else{
      const where=strongest===sites[2]?'на стыке плит':'под опорой';
      text.textContent='Из '+(measured.length===3?'трёх':'двух')+' участков сильнее всего бетон сжат '+where+'. '+
        (strongest===sites[2]?'Плиты давят друг на друга узкими кромками. Осмотр стоит начать здесь.':'Под опорой вес здания приходится на меньшую площадь, чем у основания.');
    }
    stage.classList.add('finished');
    box.inert = true;
    report.hidden = false;
    section();
    report.focus({preventScroll:true});
  }
  finish.onclick = end;
  passage.querySelector('button').onclick=showReport;
  report.querySelector('#repeat').onclick = () => {
    reset();
    camera.distance = aim.distance = 0;
    go(0);
    update(12.4);
    box.focus({preventScroll:true});
  };

  function update(v) {
    if (v>5.9 && !preparing) prepareScene();
    active = v>10.7;
    aim.entry = limit((v-10.72)/1.68);
    const travelled = limit((window.scrollY - entrance.offsetTop)/pages());
    if (!drag && travelled > aim.distance && travelled > .5) {
      // Reorient gently while moving forward after looking away from the seam.
      const backToPath = Math.exp(-7*(travelled-aim.distance));
      aim.yaw *= backToPath;
      aim.pitch *= backToPath;
    }
    aim.distance = travelled;
    if (v < 12.02 && (running || complete || crossing)) reset();
    if (crossing) {box.inert=true;requestFrame();return;}
    if (complete) {
      box.inert = true;
      return;
    }
    if (v>=12.29 && !running) {
      running = true;
      previous = performance.now();
      timeLeft = 60;
      readZone(aim.distance);
    }
    box.inert = !running || v < 12.06;
    if (!active) {
      camera.entry = camera.distance = 0;
      return;
    }
    if (reduced) Object.assign(camera, aim);
    requestFrame();
  }

  function requestFrame() {
    if (!frame && active && !complete && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function draw(now) {
    frame = 0;
    if (!active || complete || document.hidden) return;
    const passed = Math.max(0, (now - previous) / 1000);
    const dt = Math.min(passed, .07);
    previous = now;
    if(crossing){
      flight=reduced?1:Math.min(1,flight+passed/4.2);
      const ease=t=>t*t*(3-2*t);
      const approach=ease(limit(flight/.5));
      const travel=ease(limit((flight-.42)/.58));
      const view={entry:1,distance:camera.distance+(1-camera.distance)*approach,
        yaw:camera.yaw*(1-approach),pitch:camera.pitch*(1-approach),side:camera.side*(1-approach),exit:travel};
      render?.(view,now);
      if(flight>=.86 && outside.hidden){
        outside.hidden=false;
        passage.querySelector('button').textContent='К отчёту';
      }
      if(flight<1)requestFrame();
      return;
    }
    if (running && render) {
      elapsed += passed;
      const seconds = Math.max(0,Math.ceil(60-elapsed));
      if (timeLeft !== seconds) {
        timeLeft = seconds;
        clock.textContent = seconds === 60 ? '1:00' : '0:' + String(seconds).padStart(2,'0');
      }
      if (!seconds) return end();
      const direction = (hold && now-hold.since>220 ? hold.direction : 0) + Number(pressed.has('KeyW') || pressed.has('ArrowUp')) - Number(pressed.has('KeyS') || pressed.has('ArrowDown'));
      if (direction && !box.inert) go(aim.distance + dt * direction * .19);
      const side = Number(pressed.has('KeyD')) - Number(pressed.has('KeyA'));
      const turn = Number(pressed.has('ArrowRight')) - Number(pressed.has('ArrowLeft'));
      aim.side = limit(aim.side + side*dt*1.55,-1,1);
      aim.yaw = limit(aim.yaw + turn*dt, -1.12,1.12);
      hint.classList.toggle('quiet',aim.distance>.045);
      back.disabled = aim.distance<.001;
      const reached=aim.distance>.998 && camera.distance>.97;
      if(reached!==atEnd){
        atEnd=reached;
        forward.innerHTML=reached?'Выйти ↑':'<span aria-hidden="true">↑</span> Вперёд';
      }
    }
    for (const key of Object.keys(camera)) {
      camera[key] += (aim[key]-camera[key])*(reduced ? 1 : 1-Math.exp(-dt*(key==='distance'?10:15)));
    }
    if (running && render) {
      furthest = Math.max(furthest,camera.distance);
      readZone(camera.distance);
    }
    const moving=Object.keys(aim).some(k=>Math.abs(camera[k]-aim[k])>.0001);
    if(moving || reduced || now-lastPaint>40){
      render?.(camera,now);
      lastPaint=now;
    }
    if (running || !reduced) requestFrame();
  }

  for (const button of box.querySelectorAll('[data-dir]')) {
    button.onpointerdown = e => {
      if(button===forward && atEnd)return end();
      button.setPointerCapture(e.pointerId);
      hold = {since:performance.now(),direction:Number(button.dataset.dir),start:aim.distance};
    };
    button.onpointerup = () => {
      if (hold && Math.abs(aim.distance-hold.start)<.08) go(hold.start+hold.direction*.14);
      hold = null;
    };
    button.onlostpointercapture = () => {hold=null;};
    button.onclick = e => {
      if(e.detail)return;
      if(button===forward && atEnd)return end();
      go(aim.distance+Number(button.dataset.dir)*.14);
    };
  }
  box.onpointerdown = e => {
    if (e.target.closest('button')) return;
    box.setPointerCapture(e.pointerId);
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,yaw:aim.yaw,pitch:aim.pitch};
  };
  box.onpointermove = e => {
    if (drag?.id !== e.pointerId) return;
    aim.yaw = limit(drag.yaw+(drag.x-e.clientX)*2/box.clientWidth,-1.12,1.12);
    aim.pitch = limit(drag.pitch+(drag.y-e.clientY)*1.5/box.clientHeight,-.57,.56);
  };
  box.onlostpointercapture = () => {drag=null;};
  box.ondblclick = e => {if(!e.target.closest('button')) aim.side=aim.yaw=aim.pitch=0;};
  document.addEventListener('keydown',e => {
    if(crossing && e.key==='Escape')return showReport();
    if (!running || box.inert || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('header.open')) return;
    if (e.key==='Escape') return end();
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD'].includes(e.code)) return;
    if (e.code==='ArrowDown' && aim.distance===0) {e.preventDefault();return;}
    e.preventDefault();
    if (!e.repeat) {
      if(atEnd && ['KeyW','ArrowUp'].includes(e.code))return end();
      if (['KeyW','ArrowUp','KeyS','ArrowDown'].includes(e.code)) go(aim.distance+(['KeyW','ArrowUp'].includes(e.code)?.065:-.065));
      if (e.code==='ArrowRight'||e.code==='ArrowLeft') aim.yaw=limit(aim.yaw+(e.code==='ArrowRight'?.09:-.09),-1.12,1.12);
      if (e.code==='KeyA'||e.code==='KeyD') aim.side=limit(aim.side+(e.code==='KeyD'?.14:-.14),-1,1);
    }
    pressed.add(e.code);
  });
  document.addEventListener('keyup', e => pressed.delete(e.code));
  window.addEventListener('blur',release);
  document.querySelector('a[href="#terms"]').addEventListener('click',()=>{
    if(complete || crossing) report.querySelector('#repeat').click();
  });
  document.addEventListener('visibilitychange',() => {
    release();
    previous=performance.now();
    requestFrame();
  });
  window.addEventListener('resize',()=>{if(complete) section();else if(crossing)requestFrame();});
  return {update};
}
