// ─── STARFIELD ──────────────────────────────────────────────────────
const bgCanvas = document.getElementById('bg-stars');
const bgCtx = bgCanvas.getContext('2d');
let stars = [];

function resizeBg() {
  bgCanvas.width = window.innerWidth;
  bgCanvas.height = window.innerHeight;
  stars = Array.from({length: 120}, () => ({
    x: Math.random() * bgCanvas.width,
    y: Math.random() * bgCanvas.height,
    r: Math.random() * 1.5 + 0.2,
    a: Math.random(),
    speed: Math.random() * 0.3 + 0.05,
    drift: (Math.random() - 0.5) * 0.1
  }));
}
resizeBg();
window.addEventListener('resize', resizeBg);

function animateBg() {
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  stars.forEach(s => {
    s.y += s.speed;
    s.x += s.drift;
    if (s.y > bgCanvas.height) { s.y = 0; s.x = Math.random() * bgCanvas.width; }
    bgCtx.save();
    bgCtx.globalAlpha = s.a * 0.6;
    bgCtx.fillStyle = '#fff';
    bgCtx.beginPath();
    bgCtx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    bgCtx.fill();
    bgCtx.restore();
  });
  requestAnimationFrame(animateBg);
}
animateBg();


// ─── GAME SETUP ─────────────────────────────────────────────────────
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const GW = 360, GH = 560;
canvas.width = GW;
canvas.height = GH;

function scaleCanvas() {
  const maxH = window.innerHeight - 180;
  const maxW = window.innerWidth - 40;
  const scale = Math.min(maxW / GW, maxH / GH, 1.6);
  canvas.style.width = (GW * scale) + 'px';
  canvas.style.height = (GH * scale) + 'px';
}
scaleCanvas();
window.addEventListener('resize', scaleCanvas);


// ─── GAME STATE ─────────────────────────────────────────────────────
let state = 'idle'; // idle | playing | dead
let score = 0, bestScore = parseInt(localStorage.getItem('nv_best') || '0');
let level = 1, frameCount = 0;
let playerX, playerY, playerW, playerH;
let playerVX = 0;
let walls = [];
let particles = [];
let hue = 180;

// Input
const keys = {};
document.addEventListener('keydown', e => keys[e.key] = true);
document.addEventListener('keyup', e => keys[e.key] = false);

// Touch
let touchStartX = null;
canvas.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, {passive: true});
canvas.addEventListener('touchmove', e => {
  if (touchStartX === null) return;
  const dx = e.touches[0].clientX - touchStartX;
  playerX = Math.max(playerW / 2, Math.min(GW - playerW / 2, playerX + dx * 0.6));
  touchStartX = e.touches[0].clientX;
}, {passive: true});


// ─── WALL GENERATION ────────────────────────────────────────────────
const WALL_H = 22;
let wallSpeed = 3;
let wallInterval = 90;

function getLevel(sc) { return Math.floor(sc / 8) + 1; }
function getSpeed(sc) { return 3 + Math.min(sc * 0.18, 9); }
function getInterval(sc) { return Math.max(45, 90 - sc * 2.5); }

function spawnWall() {
  const minGap = 80, maxGap = 150;
  const gap = maxGap - Math.min(score * 2, maxGap - minGap);
  const gapX = 20 + Math.random() * (GW - 40 - gap);
  const colors = [
    `hsl(${hue}, 100%, 55%)`,
    `hsl(${(hue + 60) % 360}, 100%, 55%)`,
    `hsl(${(hue + 120) % 360}, 100%, 55%)`
  ];
  const col = colors[Math.floor(Math.random() * colors.length)];

  walls.push({ x: 0, y: -WALL_H, w: gapX, h: WALL_H, side: 'left', color: col, glow: col });
  walls.push({ x: gapX + gap, y: -WALL_H, w: GW - (gapX + gap), h: WALL_H, side: 'right', color: col, glow: col });
}


// ─── PARTICLES ──────────────────────────────────────────────────────
function burst(x, y, col, n = 20) {
  for (let i = 0; i < n; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 5 + 1;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: Math.random() * 0.04 + 0.025,
      r: Math.random() * 3 + 1,
      color: col
    });
  }
}


// ─── INIT / RESET ───────────────────────────────────────────────────
function initGame() {
  score = 0;
  level = 1;
  frameCount = 0;
  playerW = 24; playerH = 24;
  playerX = GW / 2;
  playerY = GH - 80;
  playerVX = 0;
  walls = [];
  particles = [];
  hue = 180;
  wallSpeed = 3;
  wallInterval = 90;
  state = 'playing';
  updateHUD();
}


// ─── UPDATE ─────────────────────────────────────────────────────────
function update() {
  if (state !== 'playing') return;

  frameCount++;
  hue = (hue + 0.4) % 360;

  const newLevel = getLevel(score);
  if (newLevel !== level) { level = newLevel; updateHUD(); }
  wallSpeed = getSpeed(score);
  wallInterval = getInterval(score);

  // Player movement
  const moveSpeed = 5.5;
  if (keys['ArrowLeft'] || keys['a'] || keys['A']) {
    playerVX = -moveSpeed;
  } else if (keys['ArrowRight'] || keys['d'] || keys['D']) {
    playerVX = moveSpeed;
  } else {
    playerVX *= 0.75;
  }
  playerX += playerVX;
  playerX = Math.max(playerW / 2, Math.min(GW - playerW / 2, playerX));

  // Spawn walls
  if (frameCount % Math.round(wallInterval) === 0) spawnWall();

  // Move walls & score
  for (let i = walls.length - 1; i >= 0; i--) {
    const w = walls[i];
    w.y += wallSpeed;
    if (w.y > GH) {
      walls.splice(i, 1);
      if (w.side === 'left') {
        score++;
        updateHUD();
        if (score > bestScore) {
          bestScore = score;
          localStorage.setItem('nv_best', bestScore);
        }
      }
    }
  }

  // Collision detection
  const pr = playerW / 2 * 0.75;
  for (const w of walls) {
    if (
      playerX + pr > w.x &&
      playerX - pr < w.x + w.w &&
      playerY + pr > w.y &&
      playerY - pr < w.y + w.h
    ) {
      burst(playerX, playerY, w.color, 35);
      state = 'dead';
      showDead();
      return;
    }
  }

  // Update particles
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx; p.y += p.vy;
    p.vy += 0.1;
    p.life -= p.decay;
    if (p.life <= 0) particles.splice(i, 1);
  }
}


// ─── DRAW ────────────────────────────────────────────────────────────
function draw() {
  ctx.clearRect(0, 0, GW, GH);

  // Subtle grid background
  ctx.strokeStyle = `hsla(${hue},80%,50%,0.06)`;
  ctx.lineWidth = 1;
  for (let x = 0; x < GW; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, GH); ctx.stroke();
  }
  for (let y = 0; y < GH; y += 30) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(GW, y); ctx.stroke();
  }

  // Draw walls
  for (const w of walls) {
    ctx.save();
    ctx.shadowColor = w.glow;
    ctx.shadowBlur = 18;
    ctx.fillStyle = w.color;
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#fff6';
    ctx.fillRect(w.x, w.y, w.w, 2);
    ctx.restore();
  }

  // Draw particles
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 8;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw player diamond
  if (state === 'playing') {
    const pc = `hsl(${hue}, 100%, 60%)`;
    ctx.save();
    ctx.shadowColor = pc;
    ctx.shadowBlur = 20;
    ctx.fillStyle = pc;
    ctx.beginPath();
    ctx.moveTo(playerX, playerY - playerH / 2);
    ctx.lineTo(playerX + playerW / 2, playerY);
    ctx.lineTo(playerX, playerY + playerH / 2);
    ctx.lineTo(playerX - playerW / 2, playerY);
    ctx.closePath();
    ctx.fill();
    // Inner highlight
    ctx.fillStyle = '#fffb';
    ctx.beginPath();
    ctx.moveTo(playerX, playerY - playerH / 4);
    ctx.lineTo(playerX + playerW / 4, playerY);
    ctx.lineTo(playerX, playerY + playerH / 4);
    ctx.lineTo(playerX - playerW / 4, playerY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Trail effect
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.shadowColor = pc;
    ctx.shadowBlur = 10;
    ctx.fillStyle = pc;
    for (let i = 1; i <= 4; i++) {
      const ty = playerY + i * 7;
      const ts = (1 - i / 5) * playerW / 3;
      ctx.beginPath();
      ctx.arc(playerX, ty, ts, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}


// ─── HUD ─────────────────────────────────────────────────────────────
function updateHUD() {
  document.getElementById('score-num').textContent = score;
  document.getElementById('level-num').textContent = level;
}


// ─── OVERLAY ─────────────────────────────────────────────────────────
const overlay = document.getElementById('overlay');
const ovTitle = document.getElementById('ov-title');
const ovSub = document.getElementById('ov-sub');
const ovBtn = document.getElementById('ov-btn');

function showDead() {
  ovTitle.textContent = 'GAME OVER';
  ovTitle.style.color = '#ff4466';
  ovTitle.style.textShadow = '0 0 20px #f46';
  ovSub.innerHTML = `
    <span style="font-size:3rem;font-weight:900;color:#ff0;text-shadow:0 0 20px #ff0,0 0 50px #f80;display:block;margin-bottom:0.2em">${score}</span>
    <span style="color:#ff09">BEST: ${bestScore}</span><br><br>
    DODGE THE NEON WALLS<br>SURVIVE EACH PULSE
  `;
  ovBtn.textContent = 'TRY AGAIN';
  overlay.classList.remove('hidden');
}

ovBtn.addEventListener('click', () => {
  overlay.classList.add('hidden');
  ovTitle.style.color = '';
  ovTitle.style.textShadow = '';
  initGame();
});


// ─── GAME LOOP ────────────────────────────────────────────────────────
function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}
loop();
