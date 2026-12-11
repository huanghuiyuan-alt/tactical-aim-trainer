(() => {
  "use strict";

  const canvas = document.getElementById("range");
  const ctx = canvas.getContext("2d");
  const $ = (id) => document.getElementById(id);
  const W = canvas.width, H = canvas.height;
  const DURATION = 30;
  const STORAGE_KEY = "tactical-range-best-score";

  let state = "ready";
  let targets = [];
  let particles = [];
  let score = 0, hits = 0, shots = 0, combo = 0, bestCombo = 0;
  let remaining = DURATION, lastFrame = 0, spawnClock = 0, elapsed = 0;
  let highScore = Number(localStorage.getItem(STORAGE_KEY) || 0);
  let round = 1;

  $("highScore").textContent = String(highScore).padStart(4, "0");

  function reset() {
    score = hits = shots = combo = bestCombo = 0;
    remaining = DURATION;
    elapsed = spawnClock = 0;
    targets = [];
    particles = [];
    round = 1;
    updateHUD();
    $("round").textContent = "01";
  }

  function updateHUD() {
    $("time").innerHTML = `${remaining.toFixed(1)}<span>s</span>`;
    $("hits").textContent = hits;
    $("accuracy").textContent = shots ? `${Math.round(hits / shots * 100)}%` : "—";
    $("bestCombo").textContent = bestCombo;
    $("score").textContent = String(score).padStart(4, "0");
    $("combo").textContent = `×${Math.min(1 + Math.floor(combo / 3), 5)}`;
    $("highScore").textContent = String(highScore).padStart(4, "0");
  }

  function spawnTarget() {
    const radius = 19 + Math.random() * 8;
    const margin = radius + 25;
    targets.push({
      x: margin + Math.random() * (W - margin * 2),
      y: margin + Math.random() * (H - margin * 2),
      r: radius,
      life: 2.3 + Math.random() * .8,
      maxLife: 3.1,
      driftX: (Math.random() - .5) * 22,
      driftY: (Math.random() - .5) * 22,
      pulse: Math.random() * Math.PI * 2
    });
    if (targets.length > 5) targets.shift();
  }

  function drawBackground() {
    ctx.fillStyle = "#0b141c";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(125,158,174,.09)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= W; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y <= H; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    // Subtle range markings
    ctx.strokeStyle = "rgba(197,243,107,.10)";
    ctx.beginPath(); ctx.arc(W/2, H/2, 105, 0, Math.PI*2); ctx.stroke();
    ctx.beginPath(); ctx.arc(W/2, H/2, 175, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = "rgba(150,177,190,.35)";
    ctx.font = "10px monospace";
    ctx.fillText("RANGE // SECTOR A", 18, 22);
    ctx.fillText("DISTANCE: SIMULATED", W-190, 22);
  }

  function drawTarget(t) {
    const fade = Math.min(1, t.life / .45);
    const pulse = Math.sin(t.pulse) * 2;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(t.x, t.y);
    ctx.shadowColor = "#c5f36b";
    ctx.shadowBlur = 13;
    ctx.fillStyle = "rgba(197,243,107,.13)";
    ctx.beginPath(); ctx.arc(0, 0, t.r + pulse, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#c5f36b";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, t.r, 0, Math.PI*2); ctx.stroke();
    ctx.strokeStyle = "rgba(197,243,107,.65)";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, t.r*.68, 0, Math.PI*2); ctx.stroke();
    ctx.fillStyle = "#c5f36b";
    ctx.beginPath(); ctx.arc(0, 0, t.r*.23, 0, Math.PI*2); ctx.fill();
    ctx.strokeStyle = "rgba(197,243,107,.8)";
    ctx.beginPath();
    ctx.moveTo(-t.r-8,0); ctx.lineTo(-t.r+2,0);
    ctx.moveTo(t.r-2,0); ctx.lineTo(t.r+8,0);
    ctx.moveTo(0,-t.r-8); ctx.lineTo(0,-t.r+2);
    ctx.moveTo(0,t.r-2); ctx.lineTo(0,t.r+8);
    ctx.stroke();
    ctx.restore();
  }

  function drawParticles() {
    particles.forEach(p => {
      ctx.globalAlpha = Math.max(0, p.life / .45);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }

  function drawCrosshair() {
    if (state !== "playing") return;
    // Decorative center reticle; pointer cursor remains the actual aiming aid.
    ctx.strokeStyle = "rgba(197,243,107,.18)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W/2-10,H/2); ctx.lineTo(W/2-4,H/2);
    ctx.moveTo(W/2+4,H/2); ctx.lineTo(W/2+10,H/2);
    ctx.moveTo(W/2,H/2-10); ctx.lineTo(W/2,H/2-4);
    ctx.moveTo(W/2,H/2+4); ctx.lineTo(W/2,H/2+10);
    ctx.stroke();
  }

  function render() {
    drawBackground();
    targets.forEach(drawTarget);
    drawParticles();
    drawCrosshair();
  }

  function finish() {
    state = "finished";
    if (score > highScore) {
      highScore = score;
      localStorage.setItem(STORAGE_KEY, String(highScore));
    }
    updateHUD();
    $("overlayTitle").textContent = "训练结束";
    $("overlayText").textContent =
      `得分 ${score} · 命中 ${hits}/${shots} · 命中率 ${shots ? Math.round(hits/shots*100) : 0}% 。继续训练，挑战个人最佳成绩。`;
    $("startBtn").innerHTML = '再次训练 <span>↻</span>';
    $("overlay").classList.remove("hidden");
  }

  function start() {
    reset();
    state = "playing";
    $("overlay").classList.add("hidden");
    spawnTarget();
    lastFrame = performance.now();
    requestAnimationFrame(loop);
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      $("overlayTitle").textContent = "训练已暂停";
      $("overlayText").textContent = "按 ESC 继续训练，或重新开始本轮。";
      $("startBtn").innerHTML = '重新开始 <span>↻</span>';
      $("overlay").classList.remove("hidden");
    } else if (state === "paused") {
      state = "playing";
      $("overlay").classList.add("hidden");
      lastFrame = performance.now();
      requestAnimationFrame(loop);
    }
  }

  function loop(now) {
    if (state !== "playing") return;
    const dt = Math.min((now - lastFrame) / 1000, .05);
    lastFrame = now;
    elapsed += dt;
    remaining = Math.max(0, DURATION - elapsed);
    spawnClock += dt;

    const spawnInterval = Math.max(.42, .95 - elapsed * .012);
    if (spawnClock >= spawnInterval) {
      spawnClock = 0;
      spawnTarget();
    }

    targets.forEach(t => {
      t.life -= dt;
      t.pulse += dt * 5;
      t.x += t.driftX * dt;
      t.y += t.driftY * dt;
      if (t.x < t.r || t.x > W-t.r) t.driftX *= -1;
      if (t.y < t.r || t.y > H-t.r) t.driftY *= -1;
    });
    targets = targets.filter(t => t.life > 0);
    particles.forEach(p => {
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    });
    particles = particles.filter(p => p.life > 0);

    if (remaining <= 0) {
      remaining = 0;
      render();
      updateHUD();
      finish();
      return;
    }
    updateHUD();
    render();
    requestAnimationFrame(loop);
  }

  function burst(x, y, color) {
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 35 + Math.random() * 100;
      particles.push({x, y, vx:Math.cos(a)*speed, vy:Math.sin(a)*speed,
        r:2+Math.random()*2, life:.45, color});
    }
  }

  function pointerPosition(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * W / rect.width,
      y: (event.clientY - rect.top) * H / rect.height
    };
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (state !== "playing") return;
    const pos = pointerPosition(event);
    shots++;
    let index = -1;
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      if (Math.hypot(pos.x-t.x, pos.y-t.y) <= t.r + 5) { index = i; break; }
    }
    if (index >= 0) {
      const target = targets.splice(index, 1)[0];
      hits++;
      combo++;
      bestCombo = Math.max(bestCombo, combo);
      const multiplier = Math.min(1 + Math.floor(combo / 3), 5);
      const centerBonus = Math.max(0, Math.round((1 - Math.hypot(pos.x-target.x,pos.y-target.y)/target.r) * 20));
      score += (100 + centerBonus) * multiplier;
      burst(target.x, target.y, "#c5f36b");
    } else {
      combo = 0;
      burst(pos.x, pos.y, "#ff786b");
    }
    updateHUD();
    render();
  });

  $("startBtn").addEventListener("click", () => {
    if (state === "paused") start();
    else start();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() === "r") start();
    if (event.key === "Escape") togglePause();
  });

  render();
  updateHUD();
})();
