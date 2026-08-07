/* ==========================================================================
   Pet-i | Motor 2D com Imagens Reais + Animações de Vida
   Dragões Pixel Art: dragon_a, dragon_b, dragon_c
   ========================================================================== */

(function () {
  'use strict';

  // ── DOM ──────────────────────────────────────────────────────────────────
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  const soundToggleBtn   = document.getElementById('soundToggleBtn');
  const fullscreenBtn    = document.getElementById('fullscreenBtn');
  const resetPosBtn      = document.getElementById('resetPosBtn');
  const dragHint         = document.getElementById('dragHint');
  const toast            = document.getElementById('toastNotification');
  const petMenuTriggerBtn= document.getElementById('petMenuTriggerBtn');
  const bottomToolbar    = document.getElementById('bottomToolbar');
  const panelsContainer  = document.getElementById('panelsContainer');
  const closeMenuBtn     = document.getElementById('closeMenuBtn');
  const happinessBar     = document.getElementById('happinessBar');
  const energyBar        = document.getElementById('energyBar');
  const hungerBar        = document.getElementById('hungerBar');
  const toolBtns         = document.querySelectorAll('.tool-btn:not(.close-btn)');
  const optionPanels     = document.querySelectorAll('.option-panel');

  // ── Dimensões ─────────────────────────────────────────────────────────────
  let W = canvas.width  = window.innerWidth;
  let H = canvas.height = window.innerHeight;
  let floorY = H - 70;

  window.addEventListener('resize', () => {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
    floorY = H - 70;
  });

  // ── Imagens dos Dragões ───────────────────────────────────────────────────
  // dragon_a → azul com asas verdes (frontal)
  // dragon_b → azul lado com chifres vermelhos
  // dragon_c → roxo/escuro com fogo (frontal)
  const CHARACTERS = [
    { key: 'dragon_a', src: 'assets/dragon_a.png', name: 'Draco Asa Verde',  emoji: '🐲' },
    { key: 'dragon_b', src: 'assets/dragon_b.png', name: 'Ignis Chamas',     emoji: '🐉' },
    { key: 'dragon_c', src: 'assets/dragon_c.png', name: 'Shadow Fogo',      emoji: '🔥' },
  ];

  const images = {};
  let imagesLoaded = 0;

  CHARACTERS.forEach(ch => {
    const img = new Image();
    img.src = ch.src;
    img.onload = () => { imagesLoaded++; };
    img.onerror = () => { imagesLoaded++; console.warn('Imagem não encontrada:', ch.src); };
    images[ch.key] = img;
  });

  // ── Áudio ─────────────────────────────────────────────────────────────────
  let audioCtx = null;
  let soundEnabled = true;

  function initAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }

  function playTone(type) {
    if (!soundEnabled) return;
    initAudio();
    if (!audioCtx) return;
    try {
      const osc  = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      const t = audioCtx.currentTime;

      if (type === 'grab') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(380, t);
        osc.frequency.exponentialRampToValueAtTime(760, t + 0.1);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.12);
        osc.start(t); osc.stop(t + 0.12);
      } else if (type === 'bounce') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(120, t);
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.18);
        gain.gain.setValueAtTime(0.22, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.2);
        osc.start(t); osc.stop(t + 0.2);
      } else if (type === 'fall') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, t);
        osc.frequency.exponentialRampToValueAtTime(160, t + 0.35);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.35);
        osc.start(t); osc.stop(t + 0.35);
      } else if (type === 'eat') {
        osc.type = 'square';
        [0, 0.07, 0.14].forEach((d, i) => {
          osc.frequency.setValueAtTime([400,250,600][i], t + d);
        });
        gain.gain.setValueAtTime(0.12, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.2);
        osc.start(t); osc.stop(t + 0.2);
      } else if (type === 'secret') {
        [261,329,392,523,659,784].forEach((freq, i) => {
          const o = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          o.type = 'sine';
          o.frequency.value = freq;
          o.connect(g); g.connect(audioCtx.destination);
          g.gain.setValueAtTime(0.09, t + i * 0.065);
          g.gain.linearRampToValueAtTime(0, t + i * 0.065 + 0.08);
          o.start(t + i * 0.065); o.stop(t + i * 0.065 + 0.1);
        });
      }
    } catch(e) {}
  }

  // ── Partículas ────────────────────────────────────────────────────────────
  const particles = [];

  function spawnParticles(x, y, count, type, color = '#fff') {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = Math.random() * 3.5 + 1;
      particles.push({
        x, y,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s - (type === 'dust' ? 1 : 0),
        size: Math.random() * 6 + 3,
        color, type,
        alpha: 1, life: 0,
        maxLife: Math.random() * 22 + 18
      });
    }
  }

  function drawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      p.alpha = 1 - p.life / p.maxLife;

      if      (p.type === 'dust')    p.vy += 0.1;
      else if (p.type === 'tear')    p.vy += 0.45;
      else if (p.type === 'heart' || p.type === 'star') p.vy -= 0.55;

      if (p.alpha <= 0 || p.life >= p.maxLife) { particles.splice(i, 1); continue; }

      ctx.save();
      ctx.globalAlpha = p.alpha;
      if (p.type === 'heart') {
        ctx.font = '18px serif'; ctx.fillText('❤️', p.x, p.y);
      } else if (p.type === 'star') {
        ctx.font = '18px serif'; ctx.fillText('⭐', p.x, p.y);
      } else if (p.type === 'sparkle') {
        ctx.font = '14px serif'; ctx.fillText('✨', p.x, p.y);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // ── Itens (comida / bola) ─────────────────────────────────────────────────
  const items = [];

  class Item {
    constructor(x, y, type) {
      this.x = x; this.y = y; this.type = type;
      this.radius = 26;
      this.vx = (Math.random() - 0.5) * 5;
      this.vy = -3;
      this.grabbed = false;
    }
    update() {
      if (this.grabbed) return;
      this.vy += 0.5;
      this.x  += this.vx; this.y  += this.vy; this.vx *= 0.98;

      if (this.y + this.radius >= floorY) {
        this.y = floorY - this.radius;
        if (Math.abs(this.vy) > 1.5) {
          this.vy *= -(this.type === 'ball' ? 0.72 : 0.28);
          playTone('bounce');
        } else { this.vy = 0; }
      }
      if (this.x - this.radius < 0)  { this.x = this.radius; this.vx *= -0.6; }
      if (this.x + this.radius > W)  { this.x = W - this.radius; this.vx *= -0.6; }
    }
    draw() {
      const map = { ball:'🎾', coxinha:'🍗', pizza:'🍕', fish:'🐟', burger:'🍔', apple:'🍎', cake:'🍰' };
      ctx.save();
      ctx.font = '36px serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(map[this.type] || '🎾', this.x, this.y);
      ctx.restore();
    }
  }

  // ── Estado e Stats ────────────────────────────────────────────────────────
  const stats = { happiness: 85, energy: 90, hunger: 70 };

  function updateStatsUI() {
    happinessBar.style.width = stats.happiness + '%';
    energyBar.style.width    = stats.energy    + '%';
    hungerBar.style.width    = stats.hunger    + '%';
  }

  // ── MASCOTE PRINCIPAL ─────────────────────────────────────────────────────
  const pet = {
    x: W / 2,
    y: H / 3,
    vx: 0,
    vy: 0,

    baseSize: 130,          // tamanho base do sprite
    drawW: 130,
    drawH: 130,

    charIndex: 0,           // qual dragão

    // física / animação
    isGrabbed: false,
    grabOX: 0, grabOY: 0,
    dragHist: [],

    tapCount: 0,
    lastTapTime: 0,

    state: 'FALLING',       // IDLE | FALLING | GRABBED | HAPPY | HUNGRY | SAD | LANDING
    facingRight: true,

    // parâmetros de animação calculados frame-a-frame
    t: 0,                   // tempo global (incrementa todo frame)
    breathScale: 1,         // escala pulsante de respiração
    scaleX: 1, scaleY: 1,   // squash & stretch
    rotation: 0,            // inclinação ao cair
    eyeClose: 0,            // 0=aberto, 1=fechado (piscar)
    blinkTimer: 0,

    // balão de fala
    speechText: null,
    speechTimer: null,

    // ─── atualização de física e estado ─────────────────────────────────
    update() {
      this.t += 0.07;
      this.blinkTimer++;

      // piscar aleatório a cada ~3-5 s @ 60fps
      if (this.blinkTimer > 180 + Math.random() * 120) {
        this.blinkTimer = 0;
        this.eyeClose = 1;
        setTimeout(() => { this.eyeClose = 0; }, 100);
      }

      // degradar stats passivamente
      if (Math.random() < 0.004) {
        stats.hunger    = Math.max(0, stats.hunger    - 1);
        stats.happiness = Math.max(0, stats.happiness - 1);
        updateStatsUI();
      }

      // suavizar squash
      this.scaleX += (1 - this.scaleX) * 0.14;
      this.scaleY += (1 - this.scaleY) * 0.14;
      this.rotation *= 0.82;

      if (this.isGrabbed) { this.state = 'GRABBED'; return; }

      // ── FÍSICA ──────────────────────────────────────────────────────────
      if (this.y + this.drawH / 2 < floorY - 2) {
        // No ar
        this.vy += 0.55;
        this.x  += this.vx;
        this.y  += this.vy;
        this.vx *= 0.99;

        if (this.vy > 2) {
          if (this.state !== 'FALLING') playTone('fall');
          this.state = 'FALLING';
          this.rotation = Math.max(-0.4, Math.min(0.4, this.vx * 0.04));
          this.scaleY = 1 + Math.sin(this.t * 10) * 0.08;
          this.scaleX = 1 / this.scaleY;
        }
      } else {
        // Impacto
        const impact = Math.abs(this.vy);
        if (impact > 2 || this.state === 'FALLING') {
          this.scaleY = Math.max(0.45, 1 - impact * 0.038);
          this.scaleX = 1 / this.scaleY;
          playTone('bounce');
          spawnParticles(this.x, floorY, Math.min(16, Math.ceil(impact * 1.4)), 'dust', '#ccc');
          if (impact > 10) spawnParticles(this.x, this.y, 4, 'star');

          if (impact > 3) {
            this.vy = -this.vy * 0.42;
            this.y  = floorY - this.drawH / 2;
            this.state = 'FALLING';
          } else {
            this.vy = 0;
            this.y  = floorY - this.drawH / 2;
            this.state = 'LANDING';
            setTimeout(() => { if (this.state === 'LANDING') this.state = 'IDLE'; }, 300);
          }
        } else {
          this.y  = floorY - this.drawH / 2;
          this.vy = 0;
          this.vx *= 0.84;
          this.groundAI();
        }
      }

      // Paredes
      if (this.x - this.drawW / 2 < 8)  { this.x = 8 + this.drawW / 2; this.vx *= -0.55; }
      if (this.x + this.drawW / 2 > W - 8) { this.x = W - 8 - this.drawW / 2; this.vx *= -0.55; }

      // Auto-estado por fome/felicidade
      if (this.state === 'IDLE') {
        if (stats.hunger < 30)      this.state = 'HUNGRY';
        else if (stats.happiness < 25) this.state = 'SAD';
      }
    },

    groundAI() {
      const food = items.find(it => it.type !== 'ball' && it.y >= floorY - 40);
      if (food) {
        const dx = food.x - this.x;
        if (Math.abs(dx) > 22) {
          this.facingRight = dx > 0;
          this.vx = dx > 0 ? 2.4 : -2.4;
          this.state = 'WALKING';
        } else {
          // Comer!
          playTone('eat');
          spawnParticles(food.x, food.y, 14, 'star', '#facc15');
          const bonus = { pizza:30, burger:35, cake:40, fish:25, apple:15, coxinha:20 }[food.type] || 20;
          items.splice(items.indexOf(food), 1);
          stats.hunger    = Math.min(100, stats.hunger    + bonus);
          stats.happiness = Math.min(100, stats.happiness + 12);
          updateStatsUI();
          this.state = 'HAPPY';
          this.scaleY = 1.25; this.scaleX = 0.85;
          this.showSpeech(`NHAC! +${bonus} 😋`);
          showToast(`Dragão comeu! +${bonus} de fome 🍗`);
          setTimeout(() => { if (this.state === 'HAPPY') this.state = 'IDLE'; }, 1400);
        }
      } else if (Math.abs(this.vx) < 0.2 && !['HAPPY','LANDING','HUNGRY','SAD'].includes(this.state)) {
        this.state = 'IDLE';
      }
    },

    showSpeech(text) {
      this.speechText = text;
      clearTimeout(this.speechTimer);
      this.speechTimer = setTimeout(() => { this.speechText = null; }, 1900);
    },

    // ─── Renderização com Imagem Real + Efeitos Canvas ───────────────────
    draw() {
      const ch  = CHARACTERS[this.charIndex];
      const img = images[ch.key];
      const cx  = Math.floor(this.x);
      const cy  = Math.floor(this.y);
      const hw  = this.drawW / 2;
      const hh  = this.drawH / 2;

      // SOMBRA 2D no chão
      ctx.save();
      const shadowDist = Math.max(0, 1 - (floorY - (this.y + hh)) / 380);
      ctx.fillStyle = `rgba(0,0,0,${0.3 * shadowDist})`;
      ctx.beginPath();
      ctx.ellipse(cx, floorY + 4, hw * 0.85 * shadowDist, 9 * shadowDist, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // SPRITE ANIMADO
      ctx.save();
      ctx.translate(cx, cy);

      // respiração: bob suave + pulsação de escala
      let bY = 0;
      let sX = this.scaleX;
      let sY = this.scaleY;

      if (this.state === 'IDLE' || this.state === 'WALKING') {
        bY  = Math.sin(this.t * 2.2) * 4;           // flutua suavemente
        sX *= 1 + Math.sin(this.t * 2.2) * 0.025;  // respira (x)
        sY *= 1 - Math.sin(this.t * 2.2) * 0.025;  // respira (y)
      }

      if (this.state === 'HAPPY') {
        bY  = Math.sin(this.t * 10) * 6;            // pulinho
        sX *= 1 + Math.sin(this.t * 10) * 0.05;
        sY *= 1 - Math.sin(this.t * 10) * 0.05;
      }

      if (this.state === 'HUNGRY') {
        bY = Math.sin(this.t * 4) * 3;
        ctx.globalAlpha = 0.9 + Math.sin(this.t * 6) * 0.1;  // pisca levemente
      }

      if (this.state === 'FALLING') {
        sX *= 0.92; sY *= 1.1;   // estica enquanto cai
      }

      if (this.state === 'GRABBED') {
        sX *= 0.88; sY *= 1.18;  // estica quando agarrado
        bY  = Math.sin(this.t * 14) * 2; // tremezinho nervoso
      }

      ctx.rotate(this.rotation);
      ctx.scale(this.facingRight ? sX : -sX, sY);
      ctx.translate(0, bY);

      // Filtro para estado triste (dessaturado + levemente azulado)
      if (this.state === 'SAD') {
        ctx.filter = 'grayscale(45%) brightness(0.85) sepia(20%)';
      } else if (this.state === 'HAPPY') {
        ctx.filter = 'brightness(1.15) saturate(1.3)';
      } else if (this.state === 'HUNGRY') {
        ctx.filter = 'brightness(0.88) sepia(30%)';
      } else {
        ctx.filter = 'none';
      }

      // Desenhar imagem centralizada
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, -hw, -hh, this.drawW, this.drawH);
      } else {
        // Fallback: placeholder enquanto carrega
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.beginPath();
        ctx.roundRect(-hw, -hh, this.drawW, this.drawH, 20);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '48px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch.emoji, 0, 0);
      }

      ctx.restore();

      // ─── SOBREPOSIÇÕES DE ESTADO ──────────────────────────────────────

      // Olhos piscando (overlay 2D sobre a imagem)
      if (this.eyeClose === 1) {
        ctx.save();
        // calcula posição aproximada dos olhos (1/3 superior do sprite)
        const eyeY = cy - hh * 0.25;
        const eyeSpan = hw * 0.30;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(cx - eyeSpan, eyeY, 7, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + eyeSpan, eyeY, 7, 4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Estado FOME → balão de pensamento 💭
      if (this.state === 'HUNGRY') {
        ctx.save();
        ctx.font = '32px serif';
        ctx.textAlign = 'left';
        ctx.fillText('💭', cx + hw - 8, cy - hh - 10);
        ctx.font = '20px serif';
        ctx.fillText('🍗', cx + hw + 16, cy - hh - 8);
        ctx.restore();
        // partícula de lágrima ocasional
        if (Math.random() < 0.04) spawnParticles(cx - 18, cy + 10, 1, 'tear');
      }

      // Estado TRISTE → nuvem + chuva
      if (this.state === 'SAD') {
        ctx.save();
        ctx.font = '36px serif';
        ctx.textAlign = 'center';
        ctx.fillText('🌧️', cx, cy - hh - 18);
        ctx.restore();
        if (Math.random() < 0.15) {
          spawnParticles(cx - 15, cy - 10, 1, 'tear');
          spawnParticles(cx + 15, cy - 10, 1, 'tear');
        }
      }

      // Estado FELIZ → corações
      if (this.state === 'HAPPY' && Math.random() < 0.12) {
        spawnParticles(cx + (Math.random() - 0.5) * 60, cy - 20, 1, 'heart');
      }

      // Balão de fala
      if (this.speechText) {
        ctx.save();
        const tx = cx, ty = cy - hh - 40;
        ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        const tw = ctx.measureText(this.speechText).width + 24;
        ctx.fillStyle = 'rgba(15,23,42,0.92)';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(tx - tw / 2, ty - 16, tw, 30, 99);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.fillText(this.speechText, tx, ty + 4);
        ctx.restore();
      }
    }
  };

  // ── Interação: Pointer ────────────────────────────────────────────────────
  let activePtrId = null;

  function ptrPos(e) {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function hitsPet(px, py) {
    return Math.hypot(px - pet.x, py - pet.y) <= pet.drawW / 2 + 18;
  }

  canvas.addEventListener('pointerdown', e => {
    initAudio();
    const p = ptrPos(e);

    // tentar pegar item primeiro
    for (let i = items.length - 1; i >= 0; i--) {
      if (Math.hypot(p.x - items[i].x, p.y - items[i].y) < items[i].radius + 10) {
        items[i].grabbed = true;
        activePtrId = e.pointerId;
        canvas.setPointerCapture(e.pointerId);
        return;
      }
    }

    if (hitsPet(p.x, p.y)) {
      // Triplo toque → menu secreto
      const now = performance.now();
      pet.tapCount = now - pet.lastTapTime < 450 ? pet.tapCount + 1 : 1;
      pet.lastTapTime = now;

      if (pet.tapCount >= 3) {
        pet.tapCount = 0;
        playTone('secret');
        petMenuTriggerBtn.style.left = Math.floor(pet.x) + 'px';
        petMenuTriggerBtn.style.top  = Math.floor(pet.y - pet.drawH / 2 - 20) + 'px';
        petMenuTriggerBtn.classList.remove('hidden');
        spawnParticles(pet.x, pet.y, 18, 'star');
        spawnParticles(pet.x, pet.y, 10, 'heart');
        showToast('⭐ Mochila Desbloqueada!');
      }

      pet.isGrabbed = true;
      pet.grabOX    = pet.x - p.x;
      pet.grabOY    = pet.y - p.y;
      pet.vx = pet.vy = 0;
      pet.dragHist  = [{ x: p.x, y: p.y, time: now }];
      pet.scaleX = 0.85; pet.scaleY = 1.22;
      playTone('grab');
      if (dragHint) dragHint.style.opacity = '0';
      stats.happiness = Math.min(100, stats.happiness + 5);
      updateStatsUI();
      spawnParticles(pet.x, pet.y - pet.drawH / 2, 1, 'heart');

      activePtrId = e.pointerId;
      canvas.setPointerCapture(e.pointerId);
    }
  });

  canvas.addEventListener('pointermove', e => {
    if (activePtrId !== e.pointerId) return;
    const p = ptrPos(e);

    items.forEach(it => {
      if (it.grabbed) { it.x = p.x; it.y = p.y; it.vx = it.vy = 0; }
    });

    if (pet.isGrabbed) {
      pet.x = p.x + pet.grabOX;
      pet.y = p.y + pet.grabOY;

      if (!petMenuTriggerBtn.classList.contains('hidden')) {
        petMenuTriggerBtn.style.left = Math.floor(pet.x) + 'px';
        petMenuTriggerBtn.style.top  = Math.floor(pet.y - pet.drawH / 2 - 20) + 'px';
      }

      const now = performance.now();
      pet.dragHist.push({ x: p.x, y: p.y, time: now });
      if (pet.dragHist.length > 6) pet.dragHist.shift();
      if (pet.dragHist.length >= 2) {
        const dx = pet.dragHist.at(-1).x - pet.dragHist[0].x;
        if (Math.abs(dx) > 2) pet.facingRight = dx > 0;
      }
    }
  });

  function release(e) {
    if (activePtrId !== e.pointerId) return;
    items.forEach(it => { if (it.grabbed) it.grabbed = false; });

    if (pet.isGrabbed) {
      pet.isGrabbed = false;
      if (pet.dragHist.length >= 2) {
        const f = pet.dragHist[0], l = pet.dragHist.at(-1);
        const dt = (l.time - f.time) / 1000;
        if (dt > 0) {
          pet.vx = Math.max(-28, Math.min(28, (l.x - f.x) / (dt * 60)));
          pet.vy = Math.max(-32, Math.min(28, (l.y - f.y) / (dt * 60)));
        }
      }
      pet.state = 'FALLING';
    }
    activePtrId = null;
  }

  canvas.addEventListener('pointerup',     release);
  canvas.addEventListener('pointercancel', release);

  // ── Loop Principal ────────────────────────────────────────────────────────
  function loop() {
    ctx.clearRect(0, 0, W, H);

    // Linha do chão
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.lineWidth = 3;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(W, floorY);
    ctx.stroke();
    ctx.restore();

    items.forEach(it => { it.update(); it.draw(); });
    pet.update();
    pet.draw();
    drawParticles();

    requestAnimationFrame(loop);
  }

  // ── UI: Menu Secreto, Painéis, Controles ─────────────────────────────────
  petMenuTriggerBtn.addEventListener('click', () => {
    playTone('secret');
    petMenuTriggerBtn.classList.add('hidden');
    bottomToolbar.classList.remove('hidden');
    panelsContainer.classList.remove('hidden');
    showToast('Mochila aberta! Escolha seu dragão 🐉');
  });

  closeMenuBtn.addEventListener('click', () => {
    bottomToolbar.classList.add('hidden');
    panelsContainer.classList.add('hidden');
  });

  soundToggleBtn.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    soundToggleBtn.querySelector('.btn-icon').textContent = soundEnabled ? '🔊' : '🔇';
    showToast(soundEnabled ? 'Som Ativado!' : 'Som Desativado');
  });

  fullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(()=>{});
    else document.exitFullscreen().catch(()=>{});
  });

  resetPosBtn.addEventListener('click', () => {
    pet.x = W / 2; pet.y = H / 3; pet.vx = 0; pet.vy = 0; pet.state = 'FALLING';
    showToast('Dragão centralizado!');
  });

  toolBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const panelId = btn.dataset.panel;
      const alreadyActive = btn.classList.contains('active');
      toolBtns.forEach(b => b.classList.remove('active'));
      optionPanels.forEach(p => p.classList.remove('active'));
      if (!alreadyActive) {
        btn.classList.add('active');
        const panel = document.getElementById(panelId);
        if (panel) panel.classList.add('active');
      }
    });
  });

  // Troca de personagem
  document.querySelectorAll('[data-character]').forEach((card, idx) => {
    card.addEventListener('click', () => {
      document.querySelectorAll('[data-character]').forEach(c => c.classList.remove('active'));
      card.classList.add('active');

      const key = card.dataset.character;
      const found = CHARACTERS.findIndex(c => c.key === key);
      if (found !== -1) {
        pet.charIndex = found;
        spawnParticles(pet.x, pet.y, 14, 'sparkle');
        playTone('grab');
        showToast(`${CHARACTERS[found].emoji} ${CHARACTERS[found].name} selecionado!`);
      }
    });
  });

  // Emoções
  document.querySelectorAll('[data-emotion]').forEach(card => {
    card.addEventListener('click', () => {
      const em = card.dataset.emotion;
      if      (em === 'falling') { pet.y = H / 4; pet.vy = 10; pet.state = 'FALLING'; showToast('🪂 Caindo!'); }
      else if (em === 'hungry')  { stats.hunger = 12; pet.state = 'HUNGRY'; updateStatsUI(); showToast('🍗 Com fome!'); }
      else if (em === 'sad')     { stats.happiness = 10; pet.state = 'SAD'; updateStatsUI(); showToast('😭 Triste...'); }
      else if (em === 'happy')   { stats.happiness = 100; stats.hunger = 100; pet.state = 'HAPPY'; pet.scaleY = 1.28; updateStatsUI(); showToast('🥰 Feliz!'); }
    });
  });

  // Comida
  document.querySelectorAll('[data-food]').forEach(card => {
    card.addEventListener('click', () => {
      items.push(new Item(pet.x + (Math.random() - 0.5) * 70, 100, card.dataset.food));
      playTone('grab');
      showToast('Comida jogada! 🍗');
    });
  });

  // Ambiente
  document.querySelectorAll('[data-env]').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('[data-env]').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      document.body.className = 'theme-' + card.dataset.env;
      showToast('Cenário alterado! 🎨');
    });
  });

  // Brinquedos
  const spawnBallBtn = document.getElementById('spawnBallBtn');
  const clearItemsBtn = document.getElementById('clearItemsBtn');
  if (spawnBallBtn) spawnBallBtn.addEventListener('click', () => {
    items.push(new Item(W / 2, 100, 'ball'));
    playTone('bounce'); showToast('Bola quicante! 🎾');
  });
  if (clearItemsBtn) clearItemsBtn.addEventListener('click', () => {
    items.length = 0; showToast('Tela limpa! 🧹');
  });

  // Toast
  let toastTimer;
  function showToast(msg) {
    document.getElementById('toastMessage').textContent = msg;
    toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add('hidden'), 2300);
  }

  loop();
})();
