// The same section is seen through the glass and in the final reading.
function drawSection(ctx, width, height, point, time) {
  const centre = .59;
  for (let i = -29; i <= 29; i++) {
    const row = i / 29;
    ctx.beginPath();
    for (let j = 0; j <= 112; j++) {
      const t = j / 112;
      const bend = Math.exp(-((t - centre) ** 2) * 28);
      const offset = (.13 * Math.sin(t * 7.4) + .065 * Math.cos(t * 11)) * (1 - bend);
      const ripple = .009 * Math.sin(t * 26 + row * 9 + time) * (1 - bend);
      const gap = .57 - bend * .515;
      const y = height * (.5 + offset + row * gap + ripple);
      ctx.lineTo(width * t, y);
    }
    ctx.lineWidth = i % 6 === 0 ? 1.45 : .75;
    ctx.strokeStyle = i % 3 === 0 ? '#ffffffbd' : '#ffffff66';
    ctx.stroke();
    if (i % 3 === 0 && time) {
      ctx.setLineDash([width * .038, width * .7]);
      ctx.lineDashOffset = -time * width * .21 + i * 7;
      ctx.strokeStyle = 'white';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  if (point) {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(width * centre, height / 2, height * .175, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function createScanner(reduced) {
  const pad = document.querySelector('.pad');
  const output = document.querySelector('.reading output');
  const canvas = document.querySelector('#scanField');
  const ctx = canvas.getContext('2d');
  const bound = n => Math.min(1, Math.max(0, n));
  let x = .59, y = .5, targetX = x, targetY = y;
  let active = false, frame = 0, last = 0, previous = '';
  let width, height, left, top, radius, areaWidth, areaHeight;
  const stats = {seen: false, compressed: false};

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(1.35, devicePixelRatio);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    areaWidth = pad.offsetWidth;
    areaHeight = pad.offsetHeight;
    left = pad.offsetLeft;
    top = pad.offsetTop;
    radius = Math.min(areaWidth * .28, areaHeight * .42);
    schedule();
  }

  function paint(ms) {
    frame = 0;
    if (!active) return;
    const ease = reduced ? 1 : 1 - Math.exp(-Math.min(60, ms - last) * .014);
    last = ms;
    x += (targetX - x) * ease;
    y += (targetY - y) * ease;
    const cx = left + Math.max(radius*.91,Math.min(areaWidth-radius*.91, x*areaWidth));
    const cy = top + Math.max(radius*.88,Math.min(areaHeight-radius*.88, y*areaHeight));
    const r = radius;
    const distance = Math.hypot((x - .59) * areaWidth, (y - .5) * areaHeight) / r;
    const signal = Math.exp(-1.6 * distance ** 2);
    const text = distance < .52 ? 'Здесь бетон сжат сильнее' : distance < 1 ? 'Линии сближаются' : 'Здесь сжатие слабее';
    if (text !== previous) {
      previous = text;
      output.textContent = text;
      if (!reduced) output.animate([{opacity:.4,translate:'0 4px'},{opacity:1,translate:'0 0'}],{duration:270});
    }
    if (Number(canvas.style.opacity) > .85) {
      stats.seen = true;
      stats.level = distance < .52 ? 2 : distance < 1 ? 1 : 0;
      if (distance < .52) stats.compressed = true;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(cx, cy);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.1);
    shade.addColorStop(0, '#171717d2');
    shade.addColorStop(.8, '#090909ed');
    shade.addColorStop(.91, '#070707');
    shade.addColorStop(1, 'transparent');
    ctx.fillStyle = shade;
    ctx.fillRect(-1.11*r,-1.11*r,2.22*r,2.22*r);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r * .93, 0, Math.PI * 2);
    ctx.clip();
    ctx.rotate(-.43);
    ctx.translate(-r * 3.2 + (.59-x) * areaWidth, -r * 1.58 + (.5-y) * areaHeight * .56);
    drawSection(ctx, r * 3.2 / .59, r * 3.16, false, reduced ? 0 : ms / 1000);
    ctx.restore();
    const gloss = ctx.createRadialGradient(-r*.34,-r*.49,r*.08,0,0,r);
    gloss.addColorStop(0,'#ffffff0c');
    gloss.addColorStop(.74,'#9991');
    gloss.addColorStop(.85,'#ffffff2e');
    gloss.addColorStop(.96,'#0009');
    gloss.addColorStop(1,'#2220');
    ctx.fillStyle = gloss;
    ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fill();
    const metal = ctx.createLinearGradient(-r, -r, r*.8, r*.9);
    ['#050505','#fafafa','#323232','#141414','#aaa','#151515','#fff','#272727'].forEach((col,i)=>metal.addColorStop(i/7,col));
    for (const [size,weight,color] of [[1,2,metal],[.98,5,metal],[.95,1,'#aaa'],[.93,2,metal],[.89,1,'#ffffff3d']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.beginPath();ctx.arc(0,0,r*size,0,Math.PI*2);ctx.stroke();
    }
    for (let i=0; i<120; i++) {
      ctx.rotate(Math.PI/60);
      ctx.strokeStyle = i%10 ? '#fffa' : 'white';
      ctx.lineWidth = i%10 ? .6 : 1.2;
      ctx.beginPath();ctx.moveTo(0,r*1.04);ctx.lineTo(0,r*(i%10?1.055:1.095));ctx.stroke();
    }
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();ctx.arc(0,0,r*1.04,-Math.PI/2, -Math.PI/2+signal*6.28);ctx.stroke();
    ctx.restore();
    if (!reduced) schedule();
  }
  function schedule() {
    if (active && !frame) frame = requestAnimationFrame(paint);
  }
  function move(e) {
    const rect = pad.getBoundingClientRect();
    targetX = bound((e.clientX-rect.left)/rect.width);
    targetY = bound((e.clientY-rect.top)/rect.height);
    schedule();
  }
  pad.addEventListener('pointerdown', e => {
    pad.setPointerCapture(e.pointerId);
    move(e);
  });
  pad.addEventListener('pointermove', move);
  pad.addEventListener('keydown', e => {
    if (!e.key.startsWith('Arrow')) return;
    e.preventDefault();
    targetX = bound(targetX + .055*((e.key==='ArrowRight')-(e.key==='ArrowLeft')));
    targetY = bound(targetY + .055*((e.key==='ArrowDown')-(e.key==='ArrowUp')));
    schedule();
  });
  addEventListener('resize',resize);
  resize();
  return {stats, update(visible) {
    active = visible;
    schedule();
  }};
}
