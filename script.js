(() => {
  const EMOJIS = ["😘", "❤️", "🤗", "🫂", "💋", "🌹", "💘"];

  const canvas = document.getElementById("emoji-canvas");
  const ctx = canvas.getContext("2d");
  const stage = document.getElementById("stage");
  const surpriseBtn = document.getElementById("surprise-btn");

  const particles = [];
  const MAX_ACTIVE_PARTICLES = 450;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let isStreaming = false;
  let lastFrameTime = performance.now();
  let streamAccumulator = 0;
  let ambientPopAccumulator = 0;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickEmoji() {
    return EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
  }

  function spawnParticle(x, y, options = {}) {
    if (particles.length >= MAX_ACTIVE_PARTICLES) {
      particles.shift();
    }

    const angle = options.angle ?? randomBetween(0, Math.PI * 2);
    const speed = options.speed ?? randomBetween(120, 540);
    const size = options.size ?? randomBetween(26, 58);

    particles.push({
      emoji: pickEmoji(),
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (options.upwardBoost ?? 80),
      gravity: options.gravity ?? randomBetween(100, 200),
      drag: options.drag ?? 0.985,
      rotation: randomBetween(-0.4, 0.4),
      vr: randomBetween(-2.2, 2.2),
      targetScale: 1,
      scale: 0.15,
      size,
      alpha: 1,
      age: 0,
      life: options.life ?? randomBetween(2.3, 4.3)
    });
  }

  function createBurst(originX, originY, count = 48) {
    for (let i = 0; i < count; i++) {
      const spreadAngle = (Math.PI * 2 * i) / count + randomBetween(-0.25, 0.25);
      spawnParticle(originX, originY, {
        angle: spreadAngle,
        speed: randomBetween(160, 680),
        upwardBoost: randomBetween(40, 180),
        size: randomBetween(28, 60),
        life: randomBetween(2.4, 4.5)
      });
    }
  }

  function triggerSurprise(originX, originY) {
    if (isStreaming) return;
    isStreaming = true;

    // Switch to lovable theme background and remove button + any text
    document.body.classList.add("is-surprise-active");
    stage.remove();

    createBurst(originX, originY, 56);

    for (let i = 0; i < 5; i++) {
      createBurst(
        randomBetween(width * 0.1, width * 0.9),
        randomBetween(height * 0.15, height * 0.85),
        20
      );
    }
  }

  function update(dt) {
    if (isStreaming) {
      streamAccumulator += dt;
      const spawnInterval = 0.032;
      while (streamAccumulator >= spawnInterval) {
        streamAccumulator -= spawnInterval;
        spawnParticle(
          randomBetween(width * 0.05, width * 0.95),
          randomBetween(height * 0.08, height * 0.92),
          {
            speed: randomBetween(90, 340),
            upwardBoost: randomBetween(60, 150),
            gravity: randomBetween(60, 140),
            size: randomBetween(24, 54),
            life: randomBetween(2.5, 4.4)
          }
        );
      }

      ambientPopAccumulator += dt;
      if (ambientPopAccumulator >= 0.6) {
        ambientPopAccumulator = 0;
        createBurst(
          randomBetween(width * 0.1, width * 0.9),
          randomBetween(height * 0.15, height * 0.82),
          16
        );
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.age += dt;

      if (p.age >= p.life) {
        particles.splice(i, 1);
        continue;
      }

      if (p.age < 0.22) {
        const t = p.age / 0.22;
        p.scale = 0.15 + 1.05 * Math.sin((t * Math.PI) / 2);
      } else {
        p.scale += (p.targetScale - p.scale) * Math.min(1, dt * 10);
      }

      const damping = Math.pow(p.drag, dt * 60);
      p.vx *= damping;
      p.vy = p.vy * damping + p.gravity * dt;

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vr * dt;

      const remaining = 1 - p.age / p.life;
      p.alpha = remaining < 0.3 ? Math.max(0, remaining / 0.3) : 1;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.scale(p.scale, p.scale);
      ctx.font = `${p.size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      ctx.fillText(p.emoji, 0, 0);
      ctx.restore();
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  surpriseBtn.addEventListener("click", () => {
    const rect = surpriseBtn.getBoundingClientRect();
    triggerSurprise(rect.left + rect.width / 2, rect.top + rect.height / 2);
  });

  document.addEventListener("pointerdown", (event) => {
    if (!isStreaming) return;
    createBurst(event.clientX, event.clientY, 24);
  });

  window.addEventListener("resize", resizeCanvas);

  resizeCanvas();
  requestAnimationFrame(loop);
})();
