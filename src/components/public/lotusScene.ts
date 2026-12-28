import * as THREE from 'three';

// UVs follow each petal from its base to its tip, so the veins taper with it.
function petalTexture() {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 512;
  const ctx = surface.getContext('2d')!;
  const dye = ctx.createLinearGradient(0, 512, 0, 0);
  dye.addColorStop(0, '#7c1908');
  dye.addColorStop(.3, '#d63808');
  dye.addColorStop(.62, '#ff710b');
  dye.addColorStop(.9, '#ffb63d');
  dye.addColorStop(1, '#fff3b6');
  ctx.fillStyle = dye;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = -25; i <= 25; i++) {
    const x = 256 + i * 10;
    ctx.beginPath();
    ctx.moveTo(x, 512);
    ctx.bezierCurveTo(x + i*1.2, 315, x - i*.85, 135, x, 0);
    ctx.lineWidth = i === 0 ? 4 : 1.6;
    ctx.strokeStyle = i % 2 ? '#9f240828' : '#fff4ac46';
    ctx.stroke();
  }
  const map = new THREE.CanvasTexture(surface);
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function petalGeometry() {
  const shape = new THREE.PlaneGeometry(1, 1, 28, 32);
  const pos = shape.attributes.position;
  const colors = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 2;
    const t = pos.getY(i) + .5;
    const width = Math.sin(Math.PI * t) ** .85 * (1.17 - .36*t);
    const rib = .008*Math.cos(13*u);
    const curl = width*(.24 - .19*u*u + rib) + .11*t**7;
    pos.setXYZ(i, u * width * .42, t, curl);
    const rim = Math.abs(u)**12;
    colors.push(1 + rim*.8, .78 + rim*1.15 + .22*u*u, .85 + rim*2);
  }
  shape.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shape.computeVertexNormals();
  return shape;
}

export function mountLotus(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(384, 384, false);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1.28, 1.28, 1.28, -1.28, .1, 10);
  camera.position.z = 4;
  const key = new THREE.DirectionalLight(0xfff0df, 2.55);
  key.position.set(-3, 5, 4);
  const rim = new THREE.DirectionalLight(0xffde99, 2.4);
  rim.position.set(2, 3, -4);
  scene.add(key, rim, new THREE.HemisphereLight(0xfffaff, 0xffddbc, 1.6));
  const flower = new THREE.Group();
  scene.add(flower);
  const shape = petalGeometry();
  const map = petalTexture();
  const silk = new THREE.MeshStandardMaterial({ map, vertexColors: true, side: THREE.DoubleSide, roughness: .5 });
  const petals: THREE.Mesh[] = [];
  const green = new THREE.MeshStandardMaterial({
    color: 0x468633, side: THREE.DoubleSide, roughness: .52,
  });
  // The green sepals wrap the base beneath the open petals.
  for (let i = 0; i < 5; i++) {
    const pivot = new THREE.Group();
    pivot.rotation.y = i * Math.PI * 2 / 5;
    const sepal = new THREE.Mesh(shape, green);
    sepal.scale.set(.86, .87, .85);
    sepal.rotation.x = 1.38;
    sepal.position.y = -.105;
    pivot.add(sepal);
    flower.add(pivot);
  }
  for (const [layer,count] of [7,6,5].entries()) {
    for (let i=0; i<count; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.y = i * Math.PI * 2 / count + layer * .37;
      const blade = new THREE.Mesh(shape, silk);
      blade.scale.set(1 - layer*.18, 1.04 + .055*Math.sin(4*i+layer), 1);
      blade.position.z = .06;
      blade.position.y = layer*.012;
      blade.rotation.z = .055*Math.sin(i*7 + layer);
      blade.userData.layer = layer;
      pivot.add(blade);
      flower.add(pivot);
      petals.push(blade);
    }
  }
  const heart = new THREE.Mesh(new THREE.SphereGeometry(.17, 24, 16),
    new THREE.MeshStandardMaterial({ color: 0xffbd21, roughness: .35 }));
  heart.position.y = .32;
  flower.add(heart);
  heart.scale.y = .96;
  const pollen = new THREE.InstancedMesh(heart.geometry, heart.material, 52);
  const seed = new THREE.Object3D();
  for (let i = 0; i < pollen.count; i++) {
    const angle = i * 2.4;
    const radius = .14 + .102 * (i % 5) / 4;
    seed.position.set(radius*Math.cos(angle), .405+.032*Math.sin(i*8), radius*Math.sin(angle));
    seed.scale.set(.115,.39,.115);
    seed.rotation.set(.38*Math.sin(angle), 0, -.38*Math.cos(angle));
    seed.updateMatrix();
    pollen.setMatrixAt(i,seed.matrix);
    pollen.setColorAt(i,new THREE.Color(i%2 ? 0xffec9a : 0xffdf82));
  }
  flower.add(pollen);
  const main = canvas.closest('main')!;
  let frame = 0;
  let animation = 0;
  let paint: (seconds: number) => void = () => {};
  let lastTime = -100;
  function animate(now: number) {
    animation = requestAnimationFrame(animate);
    if (now - lastTime < 32) return;
    lastTime = now;
    paint(now / 1000);
  }
  let last: HTMLElement | undefined;
  // Framer Motion can translate a heading after a jump to a section.
  const transitions = new MutationObserver(schedule);
  function restore() {
    transitions.disconnect();
    if (!last) return;
    last.querySelector('img')?.style.removeProperty('opacity');
    last.querySelectorAll('div').forEach(line => line.style.removeProperty('transform'));
    last = undefined;
  }
  function draw() {
    frame = 0;
    const w = document.documentElement.clientWidth, h = innerHeight;
    const mobile = w < 1024;
    const phase = scrollY / h;
    let x = w - (mobile ? 12 : 62) - (mobile ? 3 : 12)*Math.cos(phase*4);
    let y = h * (.49 + .08*Math.sin(phase*3));
    let dock = 0;
    let target: HTMLElement | undefined;
    for (const el of main.querySelectorAll<HTMLElement>('[data-bloom]')) {
      const r = el.getBoundingClientRect();
      const cy = r.top + r.height/2;
      const distance = Math.abs(cy/h - .49);
      if (!el.offsetWidth || distance > .42) continue;
      const t = THREE.MathUtils.smoothstep(distance, .17, .42);
      if (1-t <= dock) continue;
      dock = 1-t;
      target = el;
    }
    if (last !== target) restore();
    if (target) {
      if (last !== target) {
        for (let node: HTMLElement | null = target; node && node !== main; node = node.parentElement) {
          transitions.observe(node, { attributeFilter: ['style'] });
        }
      }
      last = target;
      const r = target.getBoundingClientRect();
      // Meet the divider's height in the gutter before moving over the page.
      const origin = parseFloat(getComputedStyle(target).transformOrigin);
      const center = r.left + r.width/2 + (target.offsetWidth-r.width)*(.5-origin/target.offsetWidth);
      x += (center - x)*THREE.MathUtils.smoothstep(dock,.32,1);
      y += (r.top + r.height/2 - y)*THREE.MathUtils.smoothstep(dock,0,.32);
      const reveal = THREE.MathUtils.smoothstep(dock,.93,1);
      const icon = target.querySelector('img');
      if (icon) icon.style.opacity = String(1-reveal);
      target.querySelectorAll('div').forEach((line,i) => {
        line.style.transform = 'translateX(' + (i ? 1 : -1)*reveal*(mobile ? 16 : 24) + 'px)';
      });
    }
    const hero = main.querySelector('#hero')?.getBoundingClientRect();
    const intro = hero ? THREE.MathUtils.smoothstep(hero.top/h,-.34,0) : 0;
    const photo = mobile ? main.querySelector('#hero img')?.getBoundingClientRect() : null;
    if (photo && intro) y += (photo.bottom-54-y)*intro*(1-dock);
    const size = THREE.MathUtils.lerp(mobile ? 72 : 132, mobile ? 90 : 116, dock)
      + intro*(mobile ? 30 : 88)*(1-dock);
    const visibility = THREE.MathUtils.smoothstep(main.getBoundingClientRect().bottom/h,.48,.9);
    canvas.style.width = canvas.style.height = size+'px';
    canvas.style.opacity = String(visibility * (mobile ? .42 + .58*Math.max(dock,intro) : 1) * (1 - .38*Math.sin(dock*Math.PI)));
    canvas.hidden = false;
    // Only recompute layout when the page changes. Idle frames animate the mesh.
    paint = time => {
      if (!visibility) return;
      const free = 1-dock;
      const drift = mobile ? 6 : 16;
      const dx = free*(drift*Math.sin(time*1.15) - intro*(mobile ? 48 : 108)*(1+.35*Math.cos(time*.81)));
      const dy = (2 + free*(mobile ? 12 : 40))*Math.sin(time*1.42);
      const open = .36 + .59*Math.max(dock, intro) + .06*Math.sin(time*2);
      for (const blade of petals) {
        blade.rotation.x = .46 + open*.77 - blade.userData.layer*(.18 + open*.32) + .045*Math.cos(time*1.6 + blade.parent!.rotation.y);
      }
      flower.rotation.set(.14 + open*.10 + .045*Math.sin(time*1.28),
        phase*3.6 + time*.38 + .24*Math.sin(time*1.35),
        (.025 + .12*free)*Math.sin(phase*5 + time*1.16));
      flower.position.y = -.57 + .23*open;
      canvas.style.transform = 'translate3d('+(x+dx-size/2)+'px,'+(y+dy-size/2)+'px,0)';
      renderer.render(scene,camera);
    };
  }
  animation = requestAnimationFrame(animate);
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  const observer = new ResizeObserver(schedule);
  observer.observe(main);
  window.addEventListener('scroll',schedule,{ passive:true });
  window.addEventListener('resize',schedule);
  schedule();
  return () => {
    observer.disconnect();
    window.removeEventListener('scroll',schedule);
    window.removeEventListener('resize',schedule);
    cancelAnimationFrame(animation);
    cancelAnimationFrame(frame);
    restore();
    canvas.hidden = true;
    shape.dispose();
    pollen.dispose();
    green.dispose();
    map.dispose();
    silk.dispose();
    heart.geometry.dispose();
    heart.material.dispose();
    renderer.dispose();
  };
}
