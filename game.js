const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const crosshair = document.getElementById('crosshair');
const scoreEl = document.getElementById('score');
const ammoEl = document.getElementById('ammo');
const waveEl = document.getElementById('wave');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');

let W, H, DPR;

function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const state = {
  running: false,
  score: 0,
  wave: 1,
  ammo: 30,
  maxAmmo: 30,
  reloading: false,
  reloadT: 0,
  spawnT: 0,
  spawnInterval: 1.1,
  enemies: [],
  particles: [],
  shake: 0,
  time: 0,
};

class Enemy {
  constructor() {
    this.r = 26 + Math.random() * 10;
    const side = Math.random();
    if (side < 0.5) {
      this.x = Math.random() * W;
      this.y = -this.r * 2;
    } else {
      this.x = Math.random() < 0.5 ? -this.r * 2 : W + this.r * 2;
      this.y = Math.random() * H * 0.5;
    }
    const tx = W * 0.5 + (Math.random() - 0.5) * W * 0.6;
    const ty = H * 0.55 + (Math.random() - 0.5) * H * 0.3;
    const dx = tx - this.x, dy = ty - this.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = 60 + Math.random() * 40 + state.wave * 8;
    this.vx = (dx / d) * speed;
    this.vy = (dy / d) * speed;
    this.alive = true;
    this.hue = 0 + Math.random() * 30;
    this.wobble = Math.random() * Math.PI * 2;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.wobble += dt * 4;
  }
  draw() {
    const bob = Math.sin(this.wobble) * 4;
    ctx.save();
    ctx.translate(this.x, this.y + bob);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, this.r * 1.4);
    g.addColorStop(0, `hsla(${this.hue}, 90%, 60%, .9)`);
    g.addColorStop(1, `hsla(${this.hue}, 90%, 40%, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, this.r * 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a24';
    ctx.strokeStyle = `hsl(${this.hue}, 90%, 60%)`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, this.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = `hsl(${this.hue}, 100%, 70%)`;
    ctx.beginPath();
    ctx.arc(-this.r * 0.32, -this.r * 0.15, this.r * 0.16, 0, Math.PI * 2);
    ctx.arc( this.r * 0.32, -this.r * 0.15, this.r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class Particle {
  constructor(x, y, color) {
    this.x = x; this.y = y;
    const a = Math.random() * Math.PI * 2;
    const s = 80 + Math.random() * 220;
    this.vx = Math.cos(a) * s;
    this.vy = Math.sin(a) * s;
    this.life = 0.5 + Math.random() * 0.4;
    this.max = this.life;
    this.color = color;
    this.size = 2 + Math.random() * 3;
  }
  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.94;
    this.vy *= 0.94;
    this.life -= dt;
  }
  draw() {
    const a = Math.max(0, this.life / this.max);
    ctx.globalAlpha = a;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function spawnEnemy() {
  state.enemies.push(new Enemy());
}

function shoot(x, y) {
  if (state.reloading || state.ammo <= 0) return;
  state.ammo--;
  ammoEl.textContent = `${state.ammo} / ${state.maxAmmo}`;
  state.shake = 6;

  let hit = null;
  for (const e of state.enemies) {
    if (!e.alive) continue;
    const d = Math.hypot(e.x - x, e.y - y);
    if (d < e.r) { hit = e; break; }
  }
  if (hit) {
    hit.alive = false;
    state.score += 10;
    scoreEl.textContent = state.score;
    for (let i = 0; i < 14; i++) {
      state.particles.push(new Particle(hit.x, hit.y, `hsl(${hit.hue}, 90%, 65%)`));
    }
  } else {
    for (let i = 0; i < 4; i++) {
      state.particles.push(new Particle(x, y, '#ffd34d'));
    }
  }

  if (state.ammo === 0) startReload();
}

function startReload() {
  if (state.reloading) return;
  state.reloading = true;
  state.reloadT = 1.4;
}

function endGame() {
  state.running = false;
  overlayTitle.textContent = 'Игра окончена';
  overlayText.textContent = `Счёт: ${state.score}`;
  startBtn.textContent = 'ЕЩЁ РАЗ';
  overlay.classList.remove('hidden');
}

function startGame() {
  state.running = true;
  state.score = 0;
  state.wave = 1;
  state.ammo = state.maxAmmo;
  state.reloading = false;
  state.reloadT = 0;
  state.spawnT = 0;
  state.spawnInterval = 1.1;
  state.enemies = [];
  state.particles = [];
  state.shake = 0;
  state.time = 0;
  scoreEl.textContent = '0';
  ammoEl.textContent = `${state.maxAmmo} / ${state.maxAmmo}`;
  waveEl.textContent = 'Волна 1';
  overlay.classList.add('hidden');
  crosshair.style.display = 'block';
}

function handleTap(x, y) {
  if (!state.running) return;
  crosshair.style.left = x + 'px';
  crosshair.style.top = y + 'px';
  shoot(x, y);
}

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    handleTap(t.clientX, t.clientY);
  }
}, { passive: false });

canvas.addEventListener('mousedown', (e) => {
  handleTap(e.clientX, e.clientY);
});

startBtn.addEventListener('click', startGame);

let last = performance.now();

function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  state.time += dt;

  if (state.running) {
    const newWave = 1 + Math.floor(state.time / 15);
    if (newWave !== state.wave) {
      state.wave = newWave;
      waveEl.textContent = `Волна ${state.wave}`;
      state.spawnInterval = Math.max(0.35, 1.1 - state.wave * 0.08);
    }

    state.spawnT -= dt;
    if (state.spawnT <= 0) {
      spawnEnemy();
      state.spawnT = state.spawnInterval * (0.7 + Math.random() * 0.6);
    }

    for (const e of state.enemies) e.update(dt);
    for (const p of state.particles) p.update(dt);
    state.particles = state.particles.filter(p => p.life > 0);

    if (state.reloading) {
      state.reloadT -= dt;
      if (state.reloadT <= 0) {
        state.reloading = false;
        state.ammo = state.maxAmmo;
        ammoEl.textContent = `${state.ammo} / ${state.maxAmmo}`;
      } else {
        ammoEl.textContent = '...';
      }
    }

    const cx = W / 2, cy = H / 2;
    for (const e of state.enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - cx, e.y - cy) < 60) {
        endGame();
        break;
      }
    }

    state.enemies = state.enemies.filter(e => e.alive);
    state.shake *= 0.85;

    if (state.ammo === 0 && !state.reloading) startReload();
  }

  ctx.save();
  if (state.shake > 0.5) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }

  const bg = ctx.createRadialGradient(W/2, H*0.55, 40, W/2, H/2, Math.max(W, H) * 0.75);
  bg.addColorStop(0, '#15151f');
  bg.addColorStop(1, '#05050a');
  ctx.fillStyle = bg;
  ctx.fillRect(-20, -20, W + 40, H + 40);

  ctx.strokeStyle = 'rgba(255,80,80,.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(W/2, H/2, 60, 0, Math.PI * 2);
  ctx.stroke();

  for (const p of state.particles) p.draw();
  for (const e of state.enemies) if (e.alive) e.draw();

  ctx.restore();

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
