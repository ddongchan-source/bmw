/* ============================================================
   Live AR HUD — every zone is drawn every frame from the drive state
   (same layout and look as the 화면 구성 design, but nothing is a static image)
   ============================================================ */
import * as THREE from 'three';

const LB = '#81C4FF', DB = '#16588E', RD = '#E7222E', WH = '#FFFFFF', SV = 'rgba(237,237,235,.72)';
const EN = '"Inter","Helvetica Neue",Arial,sans-serif';
const PX = 2;   // canvas px per design px

function stripes(c, x, y, s = 1){
  [[LB, 0], [DB, 9], [RD, 18]].forEach(([col, o]) => { c.fillStyle = col; c.beginPath(); c.moveTo(x + o * s, y + 22 * s); c.lineTo(x + (o + 6) * s, y + 22 * s); c.lineTo(x + (o + 12) * s, y); c.lineTo(x + (o + 6) * s, y); c.fill(); });
}
function panel(c, w, h, a = 0.55){
  const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, `rgba(10,14,20,${a})`); g.addColorStop(1, `rgba(10,14,20,${a * 0.55})`);
  c.fillStyle = g; c.beginPath(); c.moveTo(10, 0); c.lineTo(w, 0); c.lineTo(w, h - 10); c.lineTo(w - 10, h); c.lineTo(0, h); c.lineTo(0, 10); c.closePath(); c.fill();
}
function txt(c, s, x, y, size, col = WH, weight = 600, align = 'left', italic = false){
  c.save(); c.font = `${weight} ${size}px ${EN}`; c.fillStyle = col; c.textAlign = align; c.textBaseline = 'alphabetic';
  if (italic){ c.translate(x, y); c.transform(1, 0, -0.18, 1, 0, 0); c.fillText(s, 0, 0); } else c.fillText(s, x, y);
  c.restore();
}
export const fmtLap = s => { const m = Math.floor(s / 60), r = s - m * 60; return `${m}:${r.toFixed(2).padStart(5, '0')}`; };

/* ---------- zone painters (design px coords, box = UI_BOX size) ---------- */
const P = {
  B(c, w, h, S){   // lap time — runs in real time
    panel(c, w, h, 0.42); stripes(c, 14, 20, 1.1);
    txt(c, 'LAP', 50, 52, 30, WH, 700); txt(c, fmtLap(S.lap), w - 14, 54, 46, WH, 700, 'right');
    txt(c, 'LAST', 50, 88, 22, SV, 500); txt(c, fmtLap(S.last), 120, 88, 22, SV, 500);
  },
  C(c, w, h, S){   // timing tower — live delta for the current lap
    const rows = [['P1', 'CLASS LEADER', -0.71], ['P2', 'MY BEST', -0.32], ['P3', 'NOW', S.delta], ['P4', 'LAST LAP', 0.18]];
    rows.sort((a, b) => a[2] - b[2]).forEach((r, i) => { r[0] = 'P' + (i + 1); });
    rows.forEach(([p, n, d], i) => {
      const y = 8 + i * 49, now = n === 'NOW';
      if (now){ c.fillStyle = 'rgba(129,196,255,.85)'; c.fillRect(0, y, w - 6, 40); }
      else { c.fillStyle = 'rgba(10,14,20,.45)'; c.fillRect(0, y, w - 6, 40); }
      const col = now ? '#0B1A2A' : WH;
      txt(c, p, 14, y + 29, 22, col, 700); txt(c, n, 70, y + 29, 21, col, 600);
      txt(c, (d > 0 ? '+' : d < 0 ? '−' : '±') + Math.abs(d).toFixed(2), w - 18, y + 29, 22, now ? col : (d < 0 ? WH : SV), 700, 'right');
    });
  },
  D(c, w, h, S){   // track map with live position
    const path = S.track; c.save(); c.translate(8, 8); const sx = (w - 30) / 1, sy = (h - 20) / 1;
    c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineJoin = 'round'; c.beginPath();
    path.forEach(([x, y], i) => i ? c.lineTo(x * sx, y * sy) : c.moveTo(x * sx, y * sy)); c.closePath(); c.stroke();
    const p = S.mapPos; c.fillStyle = LB; c.shadowColor = LB; c.shadowBlur = 12; c.beginPath(); c.arc(p[0] * sx, p[1] * sy, 9, 0, 7); c.fill(); c.shadowBlur = 0;
    c.restore(); txt(c, S.sector, 10, 30, 24, LB, 700);
  },
  Dp(c, w, h, S){  // tyre / oil — drift with load
    txt(c, `TYRE ${S.tyre.toFixed(0)}°C  ·  OIL ${S.oil.toFixed(0)}°C`, w - 10, 40, 24, WH, 600, 'right');
  },
  E(c, w, h, S){   // engineer banner — follows the braking point
    const warn = S.brakeIn < 12;
    const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, warn ? 'rgba(60,8,10,.7)' : 'rgba(10,14,20,.62)'); g.addColorStop(1, warn ? 'rgba(60,8,10,.35)' : 'rgba(10,14,20,.3)');
    c.fillStyle = g; c.beginPath(); c.moveTo(24, 0); c.lineTo(w, 0); c.lineTo(w - 24, h); c.lineTo(0, h); c.closePath(); c.fill();
    c.strokeStyle = warn ? 'rgba(231,34,46,.9)' : 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.stroke();
    stripes(c, 30, h / 2 - 12, 1.1);
    txt(c, S.engineer, 80, h / 2 + 11, 30, WH, 600);
  },
  GH(c, w, h, S){  // left side window — spotter
    c.fillStyle = 'rgba(10,14,20,.55)'; c.fillRect(0, 0, w, h);
    c.fillStyle = S.spotter === 'CLEAR' ? '#3DDC84' : '#F2A93B'; c.fillRect(0, h - 6, w * 0.92, 6);
    txt(c, 'SPOTTER · ' + S.spotter, 12, h - 13, 20, WH, 700);
  },
  A_shift(c, w, h, S){   // speed · gear · shift lights — reacts to rpm
    txt(c, String(Math.round(S.speed)), w * 0.43, 66, 74, WH, 800, 'right', true);
    txt(c, 'km/h', w * 0.44, 66, 20, SV, 600, 'left', true);
    c.fillStyle = 'rgba(255,255,255,.7)'; c.save(); c.translate(w * 0.62, 18); c.rotate(0.2); c.fillRect(0, 0, 3, 50); c.restore();
    txt(c, String(S.gear), w * 0.74, 66, 74, WH, 800, 'left', true);
    const n = 15, lit = Math.round(THREE.MathUtils.clamp((S.rpm - 4200) / (7300 - 4200), 0, 1) * n), flash = S.rpm > 7150 && (performance.now() / 70 | 0) % 2;
    for (let i = 0; i < n; i++){
      const col = i < 7 ? '#3DDC84' : i < 11 ? '#F5D547' : RD, x = w / 2 + (i - (n - 1) / 2) * 22, on = flash ? true : i < lit;
      c.fillStyle = on ? (flash ? LB : col) : 'rgba(255,255,255,.14)'; if (on){ c.shadowColor = c.fillStyle; c.shadowBlur = 10; }
      c.beginPath(); c.arc(x, h - 18, 7, 0, 7); c.fill(); c.shadowBlur = 0;
    }
  },
  A_dial(c, w, h, S){    // three-ring cluster variant
    const ring = (x, y, r, v, col, label, val) => {
      c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(x, y, r, 0.75 * Math.PI, 2.25 * Math.PI); c.stroke();
      c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0.75 * Math.PI, (0.75 + 1.5 * v) * Math.PI); c.stroke();
      txt(c, val, x, y + 8, r * 0.55, WH, 700, 'center'); txt(c, label, x, y + r * 0.55 + 10, 13, SV, 600, 'center');
    };
    ring(w * 0.2, h * 0.58, 46, S.rpm / 8000, '#F5D547', 'RPM×1000', (S.rpm / 1000).toFixed(1));
    ring(w * 0.5, h * 0.5, 76, S.speed / 280, WH, 'KM/H', String(Math.round(S.speed)));
    ring(w * 0.8, h * 0.58, 46, S.throttle, LB, 'THROTTLE', Math.round(S.throttle * 100) + '%');
    txt(c, String(S.gear), w * 0.5, 30, 30, LB, 800, 'center');
  }
};

export class LiveHud {
  constructor(box){
    this.items = {};
    for (const k of Object.keys(P)){
      const [x0, y0, x1, y1] = box[k], w = x1 - x0, h = y1 - y0;
      const cv = document.createElement('canvas'); cv.width = w * PX; cv.height = h * PX;
      const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      this.items[k] = {cv, ctx: cv.getContext('2d'), tex, w, h};
    }
  }
  texture(k){ return this.items[k].tex; }
  draw(S, visible){
    for (const k in this.items){
      if (visible && visible[k] === false) continue;
      const it = this.items[k], c = it.ctx;
      c.setTransform(PX, 0, 0, PX, 0, 0); c.clearRect(0, 0, it.w, it.h);
      P[k](c, it.w, it.h, S); it.tex.needsUpdate = true;
    }
  }
}
