const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

const menu = document.getElementById("menu");
const credits = document.getElementById("credits");
const gameOverScreen = document.getElementById("gameOver");
const ui = document.getElementById("ui");

const playBtn = document.getElementById("playBtn");
const creditsBtn = document.getElementById("creditsBtn");
const backBtn = document.getElementById("backBtn");
const restartBtn = document.getElementById("restartBtn");

const healthBar = document.getElementById("healthBar");
const scoreEl = document.getElementById("score");
const dashStatus = document.getElementById("dashStatus");
const finalScore = document.getElementById("finalScore");

let state = "menu";

let keys = {};
let mouse = { x: 0, y: 0 };

let bullets = [];
let enemies = [];
let enemyBullets = [];

let health;
let score;

let dashReady;
let lastDash;
let dashVX = 0;
let dashVY = 0;

let lastShot = 0;
let swarmReady = true;
let lastSwarm = 0;

let spawnTimer = 0;

const player = { x: 0, y: 0, speed: 3 };

playBtn.onclick = startGame;
creditsBtn.textContent = "Tips & Tricks";
creditsBtn.onclick = () => { menu.classList.add("hidden"); credits.classList.remove("hidden"); };
backBtn.onclick = () => { credits.classList.add("hidden"); menu.classList.remove("hidden"); };
restartBtn.onclick = () => location.reload();

document.addEventListener("keydown", e => {
  keys[e.key.toLowerCase()] = true;
  if (e.code === "Space") dash();
  if (e.key.toLowerCase() === "f") swarm();
});
document.addEventListener("keyup", e => keys[e.key.toLowerCase()] = false);

canvas.addEventListener("mousemove", e => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

canvas.addEventListener("mousedown", shoot);

function startGame() {
  state = "game";
  menu.classList.add("hidden");
  ui.classList.remove("hidden");
  player.x = canvas.width / 2;
  player.y = canvas.height / 2;
  bullets = [];
  enemies = [];
  enemyBullets = [];
  health = 100;
  score = 0;
  dashReady = true;
  spawnTimer = 0;
}

function shoot() {
  if (state !== "game") return;
  if (Date.now() - lastShot < 100) return;
  lastShot = Date.now();
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  bullets.push({ x: player.x, y: player.y, angle, speed: 14, damage: 1 });
}

function swarm() {
  if (!swarmReady || state !== "game") return;
  swarmReady = false;
  lastSwarm = Date.now();
  for (let i = 0; i < 24; i++) {
    const angle = (Math.PI * 2 / 24) * i;
    enemyBullets.push({ x: player.x, y: player.y, vx: Math.cos(angle) * 3, vy: Math.sin(angle) * 3, friendly: true });
  }
}

function dash() {
  if (!dashReady || state !== "game") return;
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  dashVX = Math.cos(angle) * 36;
  dashVY = Math.sin(angle) * 36;
  dashReady = false;
  lastDash = Date.now();
}

function spawnEnemy() {
  const margin = 120;
  const x = margin + Math.random() * (canvas.width - margin * 2);
  const y = margin + Math.random() * (canvas.height - margin * 2);
  let type = "red";
  const rand = Math.random();
  if (score < 5000) type = rand < 0.7 ? "red" : "blue";
  else if (score < 10000) type = rand < 0.5 ? "red" : rand < 0.85 ? "blue" : "orange";
  else if (score >= 10000) {
    if (rand < 0.3) type = "red";
    else if (rand < 0.6) type = "blue";
    else if (rand < 0.75) type = "orange";
    else if (rand < 0.85) type = "black";
    else if (rand < 0.9) type = "purple";
    else type = "green";
  }
  enemies.push({ x, y, type, hp: type === "black" ? 4 : 1, shootTimer: 0, charge: 0, visible: true, aimAngle: 0 });
}

function update() {
  if (state !== "game") return;
  if (keys["w"]) player.y -= player.speed;
  if (keys["s"]) player.y += player.speed;
  if (keys["a"]) player.x -= player.speed;
  if (keys["d"]) player.x += player.speed;
  player.x += dashVX;
  player.y += dashVY;
  dashVX *= 0.85;
  dashVY *= 0.85;
  player.x = Math.max(12, Math.min(canvas.width - 12, player.x));
  player.y = Math.max(12, Math.min(canvas.height - 12, player.y));
  const drain = 0.03 + Math.min(0.07, score / 50000);
  health -= drain;
  if (health <= 0) {
    state = "gameover";
    ui.classList.add("hidden");
    gameOverScreen.classList.remove("hidden");
    finalScore.textContent = "Score: " + score;
  }
  if (!dashReady && Date.now() - lastDash > 2000) dashReady = true;
  if (!swarmReady && Date.now() - lastSwarm > 10000) swarmReady = true;
  bullets.forEach((b, bi) => {
    b.x += Math.cos(b.angle) * b.speed;
    b.y += Math.sin(b.angle) * b.speed;
    if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) bullets.splice(bi, 1);
  });
  enemyBullets.forEach((b, bi) => {
    b.x += b.vx;
    b.y += b.vy;
    if (!b.friendly && Math.hypot(b.x - player.x, b.y - player.y) < 12) health -= 8;
    if (b.x < 0 || b.x > canvas.width || b.y < 0 || b.y > canvas.height) enemyBullets.splice(bi, 1);
  });
  enemies.forEach(enemy => {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy);
    const angle = Math.atan2(dy, dx);
    switch (enemy.type) {
      case "red": enemy.x += Math.cos(angle) * 2; enemy.y += Math.sin(angle) * 2; if (dist < 20) health -= 0.4; break;
      case "blue": if (dist < 220) { enemy.x -= Math.cos(angle) * 2; enemy.y -= Math.sin(angle) * 2; } else { enemy.shootTimer++; if (enemy.shootTimer > 90) { enemy.shootTimer = 0; enemyBullets.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * 4, vy: Math.sin(angle) * 4 }); } } break;
      case "orange": const speed = dist > 150 ? 5 : 8; enemy.x += Math.cos(angle) * speed; enemy.y += Math.sin(angle) * speed; if (dist < 22) health -= 1; break;
      case "green": const targetSpeed = 1.5; if (dist > 120) { enemy.x -= Math.cos(angle) * targetSpeed; enemy.y -= Math.sin(angle) * targetSpeed; } enemy.charge++; enemy.aimAngle = angle; if (enemy.charge > 420) { enemy.charge = 0; const px = player.x - enemy.x; const py = player.y - enemy.y; const playerAngle = Math.atan2(py, px); if (Math.abs(playerAngle - enemy.aimAngle) < 0.25) health *= 0.5; } break;
      case "black": enemy.x += Math.cos(angle) * 1; enemy.y += Math.sin(angle) * 1; if (dist < 24) health -= 0.6; break;
      case "purple": enemy.visible = dist < 140; enemy.x += Math.cos(angle) * 2; enemy.y += Math.sin(angle) * 2; if (dist < 20) health -= 0.4; break;
    }
    enemy.x = Math.max(12, Math.min(canvas.width - 12, enemy.x));
    enemy.y = Math.max(12, Math.min(canvas.height - 12, enemy.y));
  });
  bullets.forEach((b, bi) => {
    enemies.forEach((e, ei) => {
      if (Math.hypot(b.x - e.x, b.y - e.y) < 16) { e.hp--; bullets.splice(bi, 1); if (e.hp <= 0) { enemies.splice(ei, 1); score += 100; health = Math.min(100, health + 12); } } 
    });
  });
  enemyBullets.forEach((b, bi) => {
    if (b.friendly) { enemies.forEach((e, ei) => { if (Math.hypot(b.x - e.x, b.y - e.y) < 16) { enemies.splice(ei, 1); enemyBullets.splice(bi, 1); score += 100; } }); }
  });
  scoreEl.textContent = score;
  healthBar.style.width = health + "%";
  spawnTimer += 1;
  let spawnRate = Math.max(30, 120 - score / 200); 
  if (spawnTimer >= spawnRate) { spawnTimer = 0; spawnEnemy(); if (score >= 5000 && Math.random() < 0.5) spawnEnemy(); if (score >= 10000 && Math.random() < 0.4) spawnEnemy(); }
}

function drawTriangle(x, y, angle, size, color, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(size, 0);
  ctx.lineTo(-size, size * 0.5);
  ctx.lineTo(-size, -size * 0.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPlayer() {
  const angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
  ctx.fillStyle = "#777";
  ctx.beginPath();
  ctx.arc(player.x, player.y, 15, 0, Math.PI * 2);
  ctx.fill();
  drawTriangle(player.x, player.y, angle, 18, "#222");
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (state !== "game") return;
  drawPlayer();
  bullets.forEach(b => drawTriangle(b.x, b.y, b.angle, 14, "#333"));
  enemyBullets.forEach(b => { ctx.fillStyle = b.friendly ? "#666" : "#000"; ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); });
  enemies.forEach(e => {
    const colors = { red: "#b00020", blue: "#0077cc", green: "#00aa44", orange: "#ff8800", black: "#000000", purple: "#7a00cc" };
    const dx = player.x - e.x;
    const dy = player.y - e.y;
    const angle = Math.atan2(dy, dx);
    if (e.type !== "purple" || e.visible) { ctx.fillStyle = colors[e.type]; ctx.beginPath(); ctx.arc(e.x, e.y, e.type === "black" ? 24 : 12, 0, Math.PI * 2); ctx.fill(); drawTriangle(e.x, e.y, angle, 14, "#111", e.type === "purple" ? 0.7 : 1); }
    if (e.type === "green") { const progress = e.charge / 420; ctx.save(); ctx.strokeStyle = `rgba(0,255,0,${0.2 + progress * 0.8})`; ctx.lineWidth = 2 + progress * 4; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.aimAngle) * 2000, e.y + Math.sin(e.aimAngle) * 2000); ctx.stroke(); ctx.restore(); }
  });
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

loop();
