import * as THREE from 'three';

const isTouch = matchMedia('(hover: none)').matches;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
document.body.classList.add('loading');
$('#yr').textContent = new Date().getFullYear();

/* ---------------- THREE.JS UNIVERSE ---------------- */
const canvas = $('#universe');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0a0f1e, 0.022);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 400);
camera.position.set(0, 3, 22);

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
const sprite = glowTexture();

// Spiral galaxy
const GAL = isTouch ? 18000 : 42000;
const galaxy = new THREE.Group();
{
  const pos = new Float32Array(GAL * 3), col = new Float32Array(GAL * 3);
  const inner = new THREE.Color('#c7d2fe'), mid = new THREE.Color('#6366f1'), outer = new THREE.Color('#38bdf8');
  const branches = 5, radius = 16, spin = 1.1;
  for (let i = 0; i < GAL; i++) {
    const r = Math.pow(Math.random(), 1.6) * radius;
    const b = ((i % branches) / branches) * Math.PI * 2;
    const s = r * spin;
    const rnd = () => Math.pow(Math.random(), 3) * (Math.random() < .5 ? 1 : -1) * 0.55 * (1 + r * 0.12);
    pos[i * 3] = Math.cos(b + s) * r + rnd();
    pos[i * 3 + 1] = rnd() * 0.6;
    pos[i * 3 + 2] = Math.sin(b + s) * r + rnd();
    const t = r / radius;
    const c = t < 0.5 ? inner.clone().lerp(mid, t * 2) : mid.clone().lerp(outer, (t - 0.5) * 2);
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 0.08, map: sprite, vertexColors: true, transparent: true, opacity: .45, depthWrite: false, blending: THREE.AdditiveBlending });
  galaxy.add(new THREE.Points(geo, mat));
  // glowing core
  const coreMat = new THREE.SpriteMaterial({ map: sprite, color: 0xc7d2fe, transparent: true, opacity: .35, blending: THREE.AdditiveBlending, depthWrite: false });
  const core = new THREE.Sprite(coreMat); core.scale.set(5, 5, 1); galaxy.add(core);
  const halo = new THREE.Sprite(coreMat.clone()); halo.material.color.set(0x3b82f6); halo.material.opacity = .15; halo.scale.set(18, 18, 1); galaxy.add(halo);
}
galaxy.rotation.x = 0.45;
galaxy.position.set(6, -2, -6);
scene.add(galaxy);

// Starfield
const STARS = isTouch ? 2500 : 6000;
const starGeo = new THREE.BufferGeometry();
{
  const p = new Float32Array(STARS * 3);
  for (let i = 0; i < STARS; i++) {
    const r = 60 + Math.random() * 140, th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    p[i * 3] = r * Math.sin(ph) * Math.cos(th); p[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th); p[i * 3 + 2] = r * Math.cos(ph);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
}
const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.5, map: sprite, color: 0xcfd8ff, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(stars);

// Floating wireframe crystal ("god eye")
const crystal = new THREE.Group();
const ico = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: .3 }));
const ico2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 0), new THREE.MeshBasicMaterial({ color: 0x818cf8, wireframe: true, transparent: true, opacity: .45 }));
const ringGeo = new THREE.TorusGeometry(3.4, 0.015, 8, 120);
const ring1 = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0x6366f1, transparent: true, opacity: .5 }));
const ring2 = ring1.clone(); ring2.material = ring1.material.clone(); ring2.material.color.set(0x38bdf8); ring2.scale.setScalar(1.25);
ring1.rotation.x = Math.PI / 2.4; ring2.rotation.y = Math.PI / 3;
const coreGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: sprite, color: 0x6366f1, transparent: true, opacity: .4, blending: THREE.AdditiveBlending, depthWrite: false }));
coreGlow.scale.set(5, 5, 1);
crystal.add(ico, ico2, ring1, ring2, coreGlow);
crystal.position.set(7, 1.5, 4);
scene.add(crystal);

// Floating dust near camera
const DUST = 400;
const dustGeo = new THREE.BufferGeometry();
{
  const p = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) { p[i * 3] = (Math.random() - .5) * 50; p[i * 3 + 1] = (Math.random() - .5) * 40; p[i * 3 + 2] = (Math.random() - .5) * 30; }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
}
const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ size: 0.12, map: sprite, color: 0x7dd3fc, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
scene.add(dust);

const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
let scrollY = 0, scrollT = 0;
addEventListener('mousemove', e => { mouse.tx = (e.clientX / innerWidth - .5) * 2; mouse.ty = (e.clientY / innerHeight - .5) * 2; });
addEventListener('scroll', () => { scrollY = window.scrollY; }, { passive: true });
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight);
  if (innerWidth < 760) crystal.position.set(0, 4, -2); else crystal.position.set(7, 1.5, 4);
});
if (innerWidth < 760) crystal.position.set(0, 4, -2);

const clock = new THREE.Clock();
function tick() {
  const t = clock.getElapsedTime();
  mouse.x += (mouse.tx - mouse.x) * .05; mouse.y += (mouse.ty - mouse.y) * .05;
  const max = document.documentElement.scrollHeight - innerHeight || 1;
  scrollT += (scrollY / max - scrollT) * .07;

  galaxy.rotation.y = t * 0.04 + scrollT * 3;
  galaxy.position.y = -2 + scrollT * 10;
  galaxy.position.x = 6 - scrollT * 12;
  stars.rotation.y = t * 0.005 + scrollT * .6;
  dust.rotation.y = t * 0.02; dust.position.y = scrollT * 8;

  ico.rotation.x = t * .25; ico.rotation.y = t * .3;
  ico2.rotation.x = -t * .5; ico2.rotation.z = t * .4;
  ring1.rotation.z = t * .6; ring2.rotation.x = t * .4;
  crystal.position.y = (innerWidth < 760 ? 4 : 1.5) + Math.sin(t * 1.2) * .3 + scrollT * 14;
  coreGlow.material.opacity = .3 + Math.sin(t * 2) * .1;
  const fade = Math.max(.25, 1 - scrollT * 6);
  ico.material.opacity = .3 * fade; ico2.material.opacity = .45 * fade; ring1.material.opacity = ring2.material.opacity = .5 * fade;

  camera.position.x = mouse.x * 1.6;
  camera.position.y = 3 - mouse.y * 1.2 - scrollT * 4;
  camera.position.z = 22 - scrollT * 8;
  camera.lookAt(0, -scrollT * 3, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}
tick();

/* ---------------- LOADER ---------------- */
const prog = $('#loader-progress');
let p = 0;
const loadInt = setInterval(() => {
  p = Math.min(100, p + Math.random() * 18);
  prog.style.width = p + '%';
  if (p >= 100) {
    clearInterval(loadInt);
    setTimeout(() => {
      $('#loader').classList.add('done');
      document.body.classList.remove('loading');
      document.body.classList.add('ready');
      startHero();
    }, 300);
  }
}, 110);

/* ---------------- HERO ---------------- */
function scramble(el) {
  const final = el.dataset.text, chars = 'ABCDEFGHKMNOPRSTUVXZ';
  let frame = 0; const total = 28;
  const run = () => {
    el.textContent = final.split('').map((ch, i) => (frame / total > i / final.length ? ch : chars[Math.floor(Math.random() * chars.length)])).join('');
    if (frame++ < total) setTimeout(run, 40); else el.textContent = final;
  };
  run();
}
function startHero() {
  $$('.scramble').forEach((el, i) => setTimeout(() => scramble(el), 300 + i * 200));
  typeLoop();
}
const roles = ['Senior Software Developer', 'Java & Spring Boot Expert', 'Microservices Architect', 'Kafka Streaming Engineer', 'CI/CD & Kubernetes Enthusiast'];
const typedEl = $('#typed');
async function typeLoop() {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  for (let i = 0; ; i = (i + 1) % roles.length) {
    for (const ch of roles[i]) { typedEl.textContent += ch; await sleep(55); }
    await sleep(1800);
    while (typedEl.textContent.length) { typedEl.textContent = typedEl.textContent.slice(0, -1); await sleep(25); }
    await sleep(300);
  }
}

/* ---------------- CURSOR + MAGNETIC ---------------- */
if (!isTouch) {
  const dot = $('#cursor'), ring = $('#cursor-ring');
  let rx = 0, ry = 0, dx = 0, dy = 0;
  addEventListener('mousemove', e => { document.body.classList.add('cursor-on'); dx = e.clientX; dy = e.clientY; dot.style.transform = `translate(${dx}px,${dy}px) translate(-50%,-50%)`; });
  (function loop() { rx += (dx - rx) * .15; ry += (dy - ry) * .15; ring.style.transform = `translate(${rx}px,${ry}px) translate(-50%,-50%)`; requestAnimationFrame(loop); })();
  $$('a, button, .tags span, #tag-sphere span').forEach(el => {
    el.addEventListener('mouseenter', () => ring.classList.add('hover'));
    el.addEventListener('mouseleave', () => ring.classList.remove('hover'));
  });
  $$('[data-magnetic]').forEach(el => {
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .3}px,${(e.clientY - r.top - r.height / 2) * .4}px)`;
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });
  // 3D tilt + spotlight
  $$('.tilt').forEach(el => {
    el.addEventListener('mousemove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.transform = `perspective(1000px) rotateX(${(.5 - y) * 8}deg) rotateY(${(x - .5) * 8}deg) translateZ(0)`;
      el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
    });
    el.addEventListener('mouseleave', () => { el.style.transform = ''; });
  });
}

/* ---------------- REVEAL / COUNTERS ---------------- */
const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in');
  $$('[data-count]', en.target).forEach(countUp);
  if (en.target.classList.contains('about-card')) typeTerminal();
  io.unobserve(en.target);
}), { threshold: .15 });
$$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 0.08 + 's'; io.observe(el); });

function countUp(el) {
  if (el.dataset.done) return; el.dataset.done = 1;
  const target = +el.dataset.count, dur = 1600, t0 = performance.now();
  const step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

/* ---------------- TERMINAL ---------------- */
let termStarted = false;
function typeTerminal() {
  if (termStarted) return; termStarted = true;
  const lines = [
    ['<span class="c">// whoami</span>', 0],
    ['<span class="k">const</span> <span class="p">paras</span> = {', 0],
    ['  role: <span class="s">"Senior Software Developer"</span>,', 0],
    ['  experience: <span class="s">"7+ years"</span>,', 0],
    ['  stack: [<span class="s">"Java"</span>, <span class="s">"Spring Boot"</span>, <span class="s">"Kafka"</span>, <span class="s">"K8s"</span>],', 0],
    ['  companies: [<span class="s">"VlinkInfo"</span>, <span class="s">"Amdocs"</span>,', 0],
    ['              <span class="s">"Virtusa"</span>, <span class="s">"Paytm"</span>],', 0],
    ['  superpower: <span class="s">"scaling systems ⚡"</span>,', 0],
    ['  openSource: <span class="s">"PR #111, #114 merged"</span>,', 0],
    ['  status: <span class="s">"ready_to_build()"</span>', 0],
    ['};', 0],
    ['', 0],
    ['<span class="p">$</span> java -jar paras.jar --mode=<span class="s">legendary</span>', 0],
    ['<span class="s">✔ Started ParasApplication in 0.42s</span>', 0],
  ];
  const term = $('#terminal'); let i = 0;
  const next = () => { if (i >= lines.length) return; term.innerHTML += lines[i++][0] + '\n'; setTimeout(next, 140); };
  next();
}

/* ---------------- TAG SPHERE ---------------- */
(function tagSphere() {
  const box = $('#tag-sphere');
  const words = ['Java', 'Spring Boot', 'Microservices', 'Kafka', 'Vert.x', 'Kubernetes', 'Docker', 'Jenkins', 'MySQL', 'Oracle', 'Hibernate', 'Spring MVC', 'REST', 'SOAP', 'JMS', 'Jersey', 'Angular', 'JavaScript', 'HTML/CSS', 'Git', 'JIRA', 'Linux', 'WebLogic', 'Tomcat', 'Multithreading', 'DSA', 'CI/CD', 'IntelliJ', 'C', 'SDLC'];
  const colors = ['#00f0ff', '#b026ff', '#ff2e97', '#ffd166', '#e9e6ff'];
  const n = words.length;
  const items = words.map((w, i) => {
    const el = document.createElement('span'); el.textContent = w; el.style.color = colors[i % colors.length]; box.appendChild(el);
    const phi = Math.acos(-1 + (2 * i + 1) / n), th = Math.sqrt(n * Math.PI) * phi;
    return { el, x: Math.cos(th) * Math.sin(phi), y: Math.sin(th) * Math.sin(phi), z: Math.cos(phi) };
  });
  let ax = 0.003, ay = 0.004, drag = false, lx = 0, ly = 0;
  box.addEventListener('mousemove', e => {
    const r = box.getBoundingClientRect();
    if (drag) { ay = (e.clientX - lx) * 0.0008; ax = -(e.clientY - ly) * 0.0008; lx = e.clientX; ly = e.clientY; }
    else { ay = ((e.clientX - r.left) / r.width - .5) * 0.02; ax = -((e.clientY - r.top) / r.height - .5) * 0.02; }
  });
  box.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; });
  addEventListener('pointerup', () => drag = false);
  box.addEventListener('touchmove', e => { const t = e.touches[0]; ay = (t.clientX - lx) * 0.001; ax = -(t.clientY - ly) * 0.001; lx = t.clientX; ly = t.clientY; }, { passive: true });
  function frame() {
    const R = box.offsetWidth * 0.4;
    const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
    for (const it of items) {
      let y = it.y * cx - it.z * sx, z = it.y * sx + it.z * cx; it.y = y; it.z = z;
      let x = it.x * cy + it.z * sy; z = -it.x * sy + it.z * cy; it.x = x; it.z = z;
      const s = (it.z + 2) / 3;
      it.el.style.transform = `translate(-50%,-50%) translate3d(${it.x * R}px,${it.y * R}px,0) scale(${s})`;
      it.el.style.opacity = 0.25 + (it.z + 1) / 2 * 0.75;
      it.el.style.zIndex = Math.round(s * 100);
    }
    ax *= 0.995; ay *= 0.995;
    if (Math.abs(ax) < 0.002 && Math.abs(ay) < 0.002) { ay = 0.003; }
    requestAnimationFrame(frame);
  }
  frame();
})();

/* ---------------- SCROLL UI ---------------- */
const nav = $('#nav'), bar = $('#scroll-progress'), fill = $('#tl-fill'), tl = $('.timeline');
const links = $$('#nav nav a'), sections = links.map(a => $(a.getAttribute('href')));
let lastY = 0;
addEventListener('scroll', () => {
  const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
  bar.style.width = (y / max) * 100 + '%';
  nav.classList.toggle('hide', y > lastY && y > 300 && !nav.classList.contains('open'));
  lastY = y;
  const r = tl.getBoundingClientRect();
  fill.style.height = Math.max(0, Math.min(1, (innerHeight * .6 - r.top) / r.height)) * 100 + '%';
  let cur = -1; sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) cur = i; });
  links.forEach((a, i) => a.classList.toggle('active', i === cur));
}, { passive: true });
$('#menu-btn').addEventListener('click', () => nav.classList.toggle('open'));
links.forEach(a => a.addEventListener('click', () => nav.classList.remove('open')));

if (reduced) $$('.reveal').forEach(el => el.classList.add('in'));
