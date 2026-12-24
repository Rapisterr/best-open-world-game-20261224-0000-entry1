// Time and weather for the vale: a full day passes in four minutes, lanterns
// and fireflies take over at dusk, rain showers drift through, and the
// lighthouse beam only matters after dark — exactly when it should.

export class SkyCycle {
  constructor(startHour = 9.5) {
    this.hour = startHour; // 0..24
    this.dayLengthSeconds = 240;
    this.weather = 'clear'; // clear | rain | mist
    this.weatherTimer = 55;
    this.rainDrops = [];
    this.fireflies = [];
    for (let i = 0; i < 70; i++) {
      this.fireflies.push({ x: Math.random(), y: Math.random(), phase: Math.random() * Math.PI * 2, speed: 0.3 + Math.random() * 0.7 });
    }
  }

  update(dt) {
    this.hour = (this.hour + (dt / this.dayLengthSeconds) * 24) % 24;
    this.weatherTimer -= dt;
    if (this.weatherTimer <= 0) {
      this.weatherTimer = 45 + Math.random() * 50;
      const roll = Math.random();
      this.weather = roll < 0.62 ? 'clear' : roll < 0.85 ? 'rain' : 'mist';
    }
  }

  // 0 at midnight, 1 at noon, smooth through dawn and dusk.
  daylight() {
    const t = (this.hour - 6) / 12; // sunrise 6, sunset 18
    if (t <= 0 || t >= 1) return 0;
    return Math.sin(t * Math.PI);
  }

  duskiness() {
    const d = this.daylight();
    return d > 0 && d < 0.45 ? 1 - d / 0.45 : 0;
  }

  darkness() {
    return 1 - Math.min(1, this.daylight() * 1.6);
  }

  clockLabel() {
    const h = Math.floor(this.hour);
    const m = Math.floor((this.hour - h) * 60);
    const names = h < 5 ? 'Deep night' : h < 7 ? 'Dawn' : h < 11 ? 'Morning' : h < 14 ? 'Midday'
      : h < 17 ? 'Afternoon' : h < 19.5 ? 'Dusk' : h < 22 ? 'Evening' : 'Night';
    return `${names} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  skyTint() {
    const d = this.daylight();
    const dusk = this.duskiness();
    // Warm amber at dusk, deep blue at night, clear at noon.
    return {
      r: Math.round(16 + dusk * 120),
      g: Math.round(22 + dusk * 52),
      b: Math.round(58 - dusk * 20),
      alpha: Math.max(0, (1 - d) * 0.52),
    };
  }

  drawWeather(ctx, view, time) {
    if (this.weather === 'rain') {
      ctx.save();
      ctx.strokeStyle = 'rgba(190,220,240,0.5)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 130; i++) {
        const x = ((i * 173 + time * 620) % (view.w + 80)) - 40;
        const y = ((i * 291 + time * 880) % (view.h + 60)) - 30;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5, y + 17);
      }
      ctx.stroke();
      ctx.restore();
    } else if (this.weather === 'mist') {
      ctx.save();
      for (let i = 0; i < 7; i++) {
        const x = ((i * 340 + time * 22) % (view.w + 420)) - 210;
        const y = 60 + ((i * 97) % Math.max(80, view.h - 120));
        const grad = ctx.createRadialGradient(x, y, 10, x, y, 210);
        grad.addColorStop(0, 'rgba(225,235,240,0.20)');
        grad.addColorStop(1, 'rgba(225,235,240,0)');
        ctx.fillStyle = grad;
        ctx.fillRect(x - 210, y - 210, 420, 420);
      }
      ctx.restore();
    }
    // Fireflies belong to dusk and night, drifting over meadows and the fen.
    const glow = this.darkness();
    if (glow > 0.25) {
      ctx.save();
      for (const f of this.fireflies) {
        const x = ((f.x + Math.sin(time * f.speed + f.phase) * 0.012) % 1) * view.w;
        const y = ((f.y + Math.cos(time * f.speed * 0.8 + f.phase) * 0.02) % 1) * view.h;
        const pulse = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.7 + f.phase));
        ctx.fillStyle = `rgba(255,230,140,${(glow * pulse * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  drawNightTint(ctx, view) {
    const tint = this.skyTint();
    if (tint.alpha <= 0.01) return;
    ctx.save();
    ctx.fillStyle = `rgba(${tint.r},${tint.g},${tint.b},${tint.alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, view.w, view.h);
    ctx.restore();
  }
}

// A warm pool of light around lanterns, the staff and lit windows at night.
export function drawGlow(ctx, sx, sy, radius, strength) {
  if (strength <= 0.02) return;
  const grad = ctx.createRadialGradient(sx, sy, 2, sx, sy, radius);
  grad.addColorStop(0, `rgba(255,205,110,${(0.42 * strength).toFixed(3)})`);
  grad.addColorStop(0.55, `rgba(255,170,80,${(0.16 * strength).toFixed(3)})`);
  grad.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
}
