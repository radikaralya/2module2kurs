function createWalk(story, stage, scanner, reduced) {
  const box = document.querySelector('.walk');
  const canvas = document.querySelector('#world');
  const report = document.querySelector('.result');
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
  const camera = {distance: 0, yaw: 0, pitch: 0, side: 0, entry: 0};
  const aim = {...camera};
  const pages = () => Math.max(1, story.offsetHeight - stage.offsetHeight - entrance.offsetTop);
  let lastPaint=-100, frame = 0, previous = 0, elapsed = 0, timeLeft = 60;
  let active = false, running = false, complete = false;
  let zone = -1, hold = null, drag = null, furthest = 0, render, preparing;

  function prepareScene() {
    preparing = import('./concrete.js?v=18').then(module => module.buildWall(canvas, reduced,sites,project))
      .catch(error => {
        console.warn('Упрощённое отображение бетона', error);
        const flat = document.createElement('canvas');
        flat.id = 'wallFallback';
        canvas.after(flat);
        canvas.hidden = true;
        const ctx = flat.getContext('2d');
        return (view, time) => {
          flat.style.opacity = canvas.style.opacity;
          flat.width = flat.clientWidth;
          flat.height = flat.clientHeight;
          const w = flat.width, h = flat.height;
          ctx.fillStyle = '#080808';
          ctx.fillRect(0,0,w,h);
          ctx.translate(w*(.5-view.yaw*.2) - view.side*w*.13,h*.46-view.pitch*h*.2);
          for (let i=28; i>0; i--) {
            const z = i - ((view.distance*14)%1);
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
    {d:18.55,name:'Стык плит',level:'Сильное',note:'Плиты давят друг на друга на узкой кромке. Её стоит осмотреть первой.'}
  ];
  const readings=new Set();
  const probes=box.querySelector('.probes');
  function describe(heading,description){
    title.textContent=heading;
    copy.textContent=description;
    if(!reduced)title.parentNode.animate([{opacity:.3,translate:'0 6px'},{opacity:1,translate:'0 0'}],{duration:320});
  }
  sites.forEach((site,i)=>{
    const b=site.button=document.createElement('button');
    b.className='probe';
    b.hidden=true;
    b.setAttribute('aria-label','Измерить сжатие — '+site.name);
    b.textContent='Измерить';
    b.onclick=()=>{
      if(!running)return;
      if(site.outside){
        aim.yaw=aim.pitch=aim.side=0;
        go([0,.36,1][i]);
        return;
      }
      readings.add(i);
      b.classList.add('sampled');
      b.textContent=site.name;
      describe(site.level+' сжатие',site.note);
      finish.textContent='Итог';
      if(!reduced)b.animate([{scale:1.28},{scale:1}],{duration:450});
    };
    probes.append(b);
  });
  function project(i,x,y,gap,visible){
    const b=sites[i].button;
    const show=i===zone;
    const out=!visible || gap<1.3 || x<55 || x>innerWidth-55 || y<innerHeight*.33 || y>innerHeight*.71;
    if(show && out){x=innerWidth*.5;y=innerHeight*.54;}
    if(show && out!==sites[i].outside){
      sites[i].outside=out;
      b.classList.toggle('orient',out);
      b.textContent=out?'К замеру':readings.has(i)?sites[i].name:'Измерить';
      b.setAttribute('aria-label',(out?'Вернуться к замеру — ':'Измерить сжатие — ')+sites[i].name);
    }
    if(b.hidden===show)b.hidden=!show;
    if(show)b.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(y)+'px,0)';
  }
  function readZone(position) {
    const next=position<.14?0:position<.50?1:2;
    if(next===zone)return;
    zone=next;
    const descriptions=[
      ['Внутри бетона','Светлые линии показывают нагрузку. Нажмите на круг, чтобы измерить сжатие.'],
      ['Под опорой','Чем ближе линии, тем сильнее сжатие. Нажмите на круг и сравните замеры.'],
      ['Стык плит','Здесь линии сходятся в одну нить. Измерьте сжатие на стыке плит.']
    ];
    const s=sites[next];
    if(readings.has(next))describe(s.level+' сжатие',s.note);
    else describe(...descriptions[next]);
    finish.textContent=readings.size?'Итог':'Завершить';
    box.classList.toggle('at-seam',zone===2);
  }

  function reset() {
    release();
    elapsed = furthest = timeLeft = 0;
    zone = -1;
    running = complete = false;
    readings.clear();
    for(const s of sites)s.outside=null;
    sites.forEach(({button})=>{button.classList.remove('sampled','orient');button.textContent='Измерить';});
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

  function end() {
    if (!running || complete) return;
    running = false;
    complete = true;
    release();
    const text = report.querySelector('.finding p');
    if (readings.size) {
      text.textContent = [
        'У основания нагрузка распределена равномерно. Для сравнения измерьте сжатие под опорой и у стыка плит.',
        'Под опорой нагрузка сосредоточена на узкой полосе. Сравните её со стыком плит, чтобы выбрать место для осмотра.',
        'В первую очередь стоит осмотреть стык плит. Здесь нагрузка сосредоточена на кромке. Само сжатие ещё не означает повреждение.'
      ][Math.max(...readings)];
    } else if (furthest>.87) {
      text.textContent='У стыка линии сошлись в узкую полосу. Чтобы сравнить сжатие, пройдите ещё раз и нажимайте на круги.';
    } else if (scanner.compressed) {
      text.textContent = 'На поверхности сканер показал участок с плотными линиями. Кругом отмечено это место сжатия.';
    } else if (furthest > .32) {
      text.textContent = 'По пути линии стали ближе друг к другу. На этом участке сжатие усиливается.';
    } else {
      text.textContent = 'На входе в стену линии идут на расстоянии друг от друга. Здесь нагрузка распределена по широкому участку.';
    }
    stage.classList.add('finished');
    box.inert = true;
    report.hidden = false;
    section();
    report.focus({preventScroll:true});
  }
  finish.onclick = end;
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
    if (v < 12.02 && (running || complete)) reset();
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
      forward.disabled = aim.distance>.999;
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
      button.setPointerCapture(e.pointerId);
      hold = {since:performance.now(),direction:Number(button.dataset.dir),start:aim.distance};
    };
    button.onpointerup = () => {
      if (hold && Math.abs(aim.distance-hold.start)<.08) go(hold.start+hold.direction*.14);
      hold = null;
    };
    button.onlostpointercapture = () => {hold=null;};
    button.onclick = e => { if (!e.detail) go(aim.distance+Number(button.dataset.dir)*.14); };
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
    if (!running || box.inert || e.altKey || e.ctrlKey || e.metaKey || document.querySelector('header.open')) return;
    if (e.key==='Escape') return end();
    if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD'].includes(e.code)) return;
    if (e.code==='ArrowDown' && aim.distance===0) {e.preventDefault();return;}
    e.preventDefault();
    if (!e.repeat) {
      if (['KeyW','ArrowUp','KeyS','ArrowDown'].includes(e.code)) go(aim.distance+(['KeyW','ArrowUp'].includes(e.code)?.065:-.065));
      if (e.code==='ArrowRight'||e.code==='ArrowLeft') aim.yaw=limit(aim.yaw+(e.code==='ArrowRight'?.09:-.09),-1.12,1.12);
      if (e.code==='KeyA'||e.code==='KeyD') aim.side=limit(aim.side+(e.code==='KeyD'?.14:-.14),-1,1);
    }
    pressed.add(e.code);
  });
  document.addEventListener('keyup', e => pressed.delete(e.code));
  window.addEventListener('blur',release);
  document.querySelector('a[href="#terms"]').addEventListener('click',()=>{
    if(complete) report.querySelector('#repeat').click();
  });
  document.addEventListener('visibilitychange',() => {
    release();
    previous=performance.now();
    requestFrame();
  });
  window.addEventListener('resize',()=>{if(complete) section();});
  return {update};
}
