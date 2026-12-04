/* VAR Room — top-down replay renderer.
 * Coordinates are metres on a 105 x 68 pitch. x = 0 is the left goal line,
 * x = 105 the right goal line; y = 0 is the top touchline. Replays are authored
 * with the attacking team going left-to-right.
 */
(function (g) {
  'use strict';

  const L = 105;
  const W = 68;

  function sample(track, t) {
    if (!track || !track.length) return null;
    if (t <= track[0][0]) return { x: track[0][1], y: track[0][2] };
    for (let i = 1; i < track.length; i++) {
      const a = track[i - 1];
      const b = track[i];
      if (t <= b[0]) {
        const span = b[0] - a[0] || 1;
        const u = (t - a[0]) / span;
        // ease-in-out between keyframes so movement doesn't look robotic
        const e = u * u * (3 - 2 * u) * 0.35 + u * 0.65;
        return { x: a[1] + (b[1] - a[1]) * e, y: a[2] + (b[2] - a[2]) * e };
      }
    }
    const l = track[track.length - 1];
    return { x: l[1], y: l[2] };
  }

  function heading(track, t) {
    const a = sample(track, t - 0.08);
    const b = sample(track, t + 0.08);
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (Math.abs(dx) + Math.abs(dy) < 1e-3) return 0;
    return Math.atan2(dy, dx);
  }

  function textOn(hex) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    const r = (n >> 16) & 255;
    const gg = (n >> 8) & 255;
    const b = n & 255;
    return 0.299 * r + 0.587 * gg + 0.114 * b > 150 ? '#0b1020' : '#ffffff';
  }

  class PitchView {
    constructor(canvas, opts) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.onTime = (opts && opts.onTime) || function () {};
      this.t = 0;
      this.speed = 1;
      this.playing = true;
      this.linesOn = false;
      this.raf = 0;
      this.last = 0;
      this._loop = this._loop.bind(this);
      this._onResize = () => this.resize();
      window.addEventListener('resize', this._onResize);
    }

    load(replay, clubs, match) {
      this.r = replay;
      this.clubs = clubs;
      this.match = match;
      this.t = 0;
      this.speed = 1;
      this.playing = true;
      this.linesOn = false;
      this.resize();
      this.start();
    }

    get view() {
      if (this.linesOn && this.r.offsideCheck && this.r.offsideCheck.zoom) return this.r.offsideCheck.zoom;
      return this.r.view;
    }

    resize() {
      if (!this.r) return;
      const base = this.r.view;
      const cssW = this.canvas.clientWidth || this.canvas.parentElement.clientWidth || 640;
      const cssH = Math.round((cssW * base.h) / base.w);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.style.height = cssH + 'px';
      this.canvas.width = Math.round(cssW * dpr);
      this.canvas.height = Math.round(cssH * dpr);
      this.cssW = cssW;
      this.cssH = cssH;
      this.dpr = dpr;
      this.draw();
    }

    start() {
      cancelAnimationFrame(this.raf);
      this.last = performance.now();
      this.raf = requestAnimationFrame(this._loop);
    }

    destroy() {
      cancelAnimationFrame(this.raf);
      window.removeEventListener('resize', this._onResize);
    }

    restart() {
      this.linesOn = false;
      this.t = 0;
      this.playing = true;
    }

    setSlow(on) {
      this.speed = on ? 0.4 : 1;
    }

    togglePlay() {
      if (this.linesOn) {
        this.linesOn = false;
        this.playing = true;
        return;
      }
      this.playing = !this.playing;
    }

    seek(t) {
      this.linesOn = false;
      this.t = Math.max(0, Math.min(this.r.duration, t));
      this.draw();
    }

    showLines(on) {
      if (!this.r.offsideCheck) return;
      this.linesOn = on;
      if (on) {
        this.t = this.r.offsideCheck.t;
        this.playing = false;
      } else {
        this.playing = true;
      }
      this.draw();
    }

    _loop(now) {
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      if (this.playing && !this.linesOn) {
        this.t += dt * this.speed;
        const hold = 1.2; // pause on the final frame before looping
        if (this.t > this.r.duration + hold) this.t = 0;
      }
      this.draw();
      this.raf = requestAnimationFrame(this._loop);
    }

    // ---- drawing -------------------------------------------------------

    draw() {
      if (!this.r) return;
      const ctx = this.ctx;
      const v = this.view;
      const s = (this.cssW / v.w) * this.dpr;
      this.s = s;
      const T = Math.min(this.t, this.r.duration);
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      // world transform: metres -> device px
      ctx.setTransform(s, 0, 0, s, -v.x * s, -v.y * s);
      this._pitch(ctx);
      this._links(ctx, T);
      this._entities(ctx, T);
      this._ball(ctx, T);
      if (this.linesOn) this._offsideLines(ctx);
      ctx.restore();
      this._chrome(ctx, T);
      this.onTime(T, this.r.duration);
    }

    _px(n) {
      // n device-independent pixels expressed in metres
      return (n * this.dpr) / this.s;
    }

    _pitch(ctx) {
      // grass stripes
      const stripes = 20;
      const sw = L / stripes;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 ? '#2f7a3f' : '#2a7039';
        ctx.fillRect(i * sw, -6, sw, W + 12);
      }
      // run-off
      ctx.fillStyle = '#24622f';
      ctx.fillRect(-6, -6, L + 12, 6);
      ctx.fillRect(-6, W, L + 12, 6);
      ctx.fillRect(-6, 0, 6, W);
      ctx.fillRect(L, 0, 6, W);

      ctx.strokeStyle = 'rgba(255,255,255,0.88)';
      ctx.lineWidth = Math.max(0.12, this._px(1.6));
      ctx.lineJoin = 'round';
      const line = (x1, y1, x2, y2) => {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      };
      ctx.strokeRect(0, 0, L, W);
      line(L / 2, 0, L / 2, W);
      ctx.beginPath();
      ctx.arc(L / 2, W / 2, 9.15, 0, Math.PI * 2);
      ctx.stroke();
      const dot = (x, y, r) => {
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      };
      dot(L / 2, W / 2, 0.25);

      const paW = 40.32;
      const gaW = 18.32;
      const goalW = 7.32;
      [0, 1].forEach((side) => {
        const gx = side ? L : 0;
        const dir = side ? -1 : 1;
        const pa = 16.5 * dir;
        const ga = 5.5 * dir;
        ctx.strokeRect(Math.min(gx, gx + pa), (W - paW) / 2, 16.5, paW);
        ctx.strokeRect(Math.min(gx, gx + ga), (W - gaW) / 2, 5.5, gaW);
        const spotX = gx + 11 * dir;
        dot(spotX, W / 2, 0.22);
        // penalty arc: the part of the 9.15 m circle outside the area
        const edge = gx + pa;
        const dx = Math.abs(edge - spotX); // 5.5
        const ang = Math.acos(dx / 9.15);
        ctx.beginPath();
        if (side) ctx.arc(spotX, W / 2, 9.15, Math.PI - ang, Math.PI + ang);
        else ctx.arc(spotX, W / 2, 9.15, -ang, ang);
        ctx.stroke();
        // goal frame + net
        const gy = (W - goalW) / 2;
        const depth = 2 * -dir;
        ctx.save();
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(Math.min(gx, gx + depth), gy, 2, goalW);
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.lineWidth = Math.max(0.15, this._px(2.2));
        ctx.strokeRect(Math.min(gx, gx + depth), gy, 2, goalW);
        ctx.restore();
      });
      // corner arcs
      [
        [0, 0, 0, Math.PI / 2],
        [L, 0, Math.PI / 2, Math.PI],
        [L, W, Math.PI, Math.PI * 1.5],
        [0, W, Math.PI * 1.5, Math.PI * 2],
      ].forEach(([x, y, a0, a1]) => {
        ctx.beginPath();
        ctx.arc(x, y, 1, a0, a1);
        ctx.stroke();
      });
    }

    _entityPos(id, T) {
      const e = this.r.entities.find((en) => en.id === id);
      return e ? sample(e.track, T) : null;
    }

    _links(ctx, T) {
      (this.r.links || []).forEach((lk) => {
        if (T < lk.t0 || T > lk.t1) return;
        const a = this._entityPos(lk.a, T);
        const b = this._entityPos(lk.b, T);
        if (!a || !b) return;
        ctx.save();
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = this._px(3);
        ctx.setLineDash([this._px(6), this._px(4)]);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
        if (lk.label) {
          this._tag(ctx, (a.x + b.x) / 2, (a.y + b.y) / 2 - this._px(18), lk.label, '#fde047', '#1a1400');
        }
      });
    }

    _entities(ctx, T) {
      const zoomed = this.linesOn;
      const R = zoomed ? 0.32 : Math.max(0.85, this._px(9));
      this.r.entities.forEach((e) => {
        const p = sample(e.track, T);
        let fill;
        let stroke = 'rgba(0,0,0,0.55)';
        let num = e.num || '';
        if (e.role === 'ref') {
          fill = '#0b0b0b';
          stroke = '#a3e635';
        } else {
          const club = this.clubs[this.match[e.side]];
          fill = e.role === 'gk' ? club.gk : club.color;
          if (e.role !== 'gk' && club.trim) stroke = club.trim;
        }
        const down = e.down != null && T >= e.down;
        ctx.save();
        // shadow
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath();
        ctx.ellipse(p.x + R * 0.25, p.y + R * 0.3, R * (down ? 1.9 : 1), R * (down ? 0.9 : 1), 0, 0, Math.PI * 2);
        ctx.fill();

        if (e.highlight && !zoomed) {
          const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 220);
          ctx.strokeStyle = `rgba(253, 224, 71, ${0.45 + 0.4 * pulse})`;
          ctx.lineWidth = this._px(2.5);
          ctx.beginPath();
          ctx.arc(p.x, p.y, R * 1.65, 0, Math.PI * 2);
          ctx.stroke();
        }

        ctx.translate(p.x, p.y);
        if (down) {
          ctx.rotate(heading(e.track, e.down - 0.1));
          ctx.fillStyle = fill;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = this._px(2);
          ctx.beginPath();
          ctx.ellipse(0, 0, R * 1.8, R * 0.75, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = fill;
          ctx.strokeStyle = stroke;
          ctx.lineWidth = this._px(2);
          ctx.beginPath();
          ctx.arc(0, 0, R, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // facing notch
          if (!zoomed) {
            const h = heading(e.track, T);
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.beginPath();
            ctx.arc(Math.cos(h) * R * 0.7, Math.sin(h) * R * 0.7, R * 0.22, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (num && !zoomed) {
          ctx.fillStyle = textOn(fill);
          ctx.font = `700 ${R * 1.05}px ui-sans-serif, system-ui, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(num, 0, R * 0.06);
        }
        ctx.restore();
        if (e.tag && !zoomed) this._tag(ctx, p.x, p.y + R + this._px(12), e.tag, 'rgba(8,12,24,0.82)', '#e5e7eb');
        if (zoomed && e.zoomTag) this._tag(ctx, p.x, p.y - 0.55, e.zoomTag, 'rgba(8,12,24,0.82)', '#e5e7eb');
      });
    }

    _ball(ctx, T) {
      const p = sample(this.r.ball, T);
      if (!p) return;
      const R = this.linesOn ? 0.11 : Math.max(0.42, this._px(5));
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.arc(p.x + R * 0.35, p.y + R * 0.45, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = this._px(1.5);
      ctx.beginPath();
      ctx.arc(p.x, p.y, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    _offsideLines(ctx) {
      const v = this.view;
      const lines = this.r.offsideCheck.lines;
      const colors = { defender: '#38bdf8', attacker: '#f43f5e', ignored: '#a1a1aa' };
      lines.forEach((ln, i) => {
        ctx.save();
        ctx.strokeStyle = colors[ln.kind] || '#fff';
        ctx.lineWidth = this._px(ln.kind === 'ignored' ? 2 : 3);
        if (ln.kind === 'ignored') ctx.setLineDash([this._px(7), this._px(5)]);
        ctx.beginPath();
        ctx.moveTo(ln.x, v.y);
        ctx.lineTo(ln.x, v.y + v.h);
        ctx.stroke();
        ctx.restore();
        // numbered badge near the bottom, staggered so close lines stay readable
        const y = v.y + this._px(20 + (i % 2) * 22);
        this._tag(ctx, ln.x, y, String(i + 1), colors[ln.kind] || '#fff', '#0b1020');
      });
    }

    _legend(ctx) {
      const lines = this.r.offsideCheck.lines;
      const colors = { defender: '#38bdf8', attacker: '#f43f5e', ignored: '#a1a1aa' };
      ctx.font = '600 12px ui-sans-serif, system-ui, sans-serif';
      const rows = lines.map((ln, i) => `${i + 1}  ${ln.label}${ln.kind === 'ignored' ? ' (not counted)' : ''}`);
      const w = Math.max(...rows.map((r) => ctx.measureText(r).width)) + 40;
      const h = rows.length * 20 + 12;
      ctx.fillStyle = 'rgba(8,12,24,0.85)';
      const top = this.cssH - h - 54; // above the caption bar
      ctx.fillRect(10, top, w, h);
      rows.forEach((r, i) => {
        const y = top + 6 + i * 20;
        const ln = lines[i];
        ctx.strokeStyle = colors[ln.kind];
        ctx.lineWidth = 3;
        ctx.setLineDash(ln.kind === 'ignored' ? [4, 3] : []);
        ctx.beginPath();
        ctx.moveTo(20, y + 3);
        ctx.lineTo(20, y + 15);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#e5e7eb';
        ctx.textBaseline = 'top';
        ctx.fillText(r, 30, y + 2);
      });
    }

    _tag(ctx, x, y, text, bg, fg) {
      ctx.save();
      const fs = this._px(11.5);
      ctx.font = `600 ${fs}px ui-sans-serif, system-ui, sans-serif`;
      const w = ctx.measureText(text).width + this._px(10);
      const h = this._px(18);
      ctx.fillStyle = bg;
      const rx = x - w / 2;
      const ry = y - h / 2;
      const r = this._px(4);
      ctx.beginPath();
      ctx.moveTo(rx + r, ry);
      ctx.arcTo(rx + w, ry, rx + w, ry + h, r);
      ctx.arcTo(rx + w, ry + h, rx, ry + h, r);
      ctx.arcTo(rx, ry + h, rx, ry, r);
      ctx.arcTo(rx, ry, rx + w, ry, r);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, x, y + this._px(0.5));
      ctx.restore();
    }

    _chrome(ctx, T) {
      // broadcast-style overlay in screen space
      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textBaseline = 'top';
      const label = this.linesOn ? 'FREEZE · LINES' : this.playing ? (this.speed < 1 ? 'REPLAY · SLOW' : 'REPLAY') : 'PAUSED';
      const w = ctx.measureText(label).width + 22;
      ctx.fillStyle = 'rgba(8,12,24,0.78)';
      ctx.fillRect(10, 10, w, 20);
      ctx.fillStyle = this.linesOn ? '#38bdf8' : '#f43f5e';
      ctx.beginPath();
      ctx.arc(19, 20, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e5e7eb';
      ctx.fillText(label, 27, 15);
      const tc = `+${T.toFixed(1)}s`;
      const tw = ctx.measureText(tc).width + 14;
      ctx.fillStyle = 'rgba(8,12,24,0.78)';
      ctx.fillRect(this.cssW - tw - 10, 10, tw, 20);
      ctx.fillStyle = '#e5e7eb';
      ctx.fillText(tc, this.cssW - tw - 3, 15);
      if (this.linesOn) this._legend(ctx);
      ctx.restore();
    }
  }

  g.VARPitch = { PitchView, sample };
})(window);
