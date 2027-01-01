// The app's Progress scene on a canvas: a port of progress_scene_painters.dart,
// progress_scene_palette.dart and progress_scene_weather.dart.
{
const ART = window.ClimbArt, paths = {}, P = k => paths[k] ||= new Path2D(ART[k]);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => (t = clamp(t), t * t * (3 - 2 * t)), out = t => 1 - (1 - clamp(t)) ** 3;
const c = (h, a = 1) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).concat(a);
const css = (q, o = 1) => `rgba(${q[0] | 0},${q[1] | 0},${q[2] | 0},${+(q[3] * o).toFixed(4)})`;
const mix = (a, b, t) => typeof a === 'number' ? lerp(a, b, t) : Array.isArray(a) ? a.map((x, i) => mix(x, b[i], t)) : Object.fromEntries(Object.keys(a).map(k => [k, mix(a[k], b[k], t)]));

// ---- palettes --------------------------------------------------------------
const STOPS = [0, .26, .27, .55, .6, .62, 1];
const sample = l => STOPS.map(t => { for (let i = 1; i < l.length; i++) if (t <= l[i][0]) return mix(l[i - 1][1], l[i][1], clamp((t - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); return l.at(-1)[1]; });
const MT = { winter: ['#8E93F6', '#575DD3', '#3338A6', '#262B94'], spring: ['#8E93F6', '#5A74D2', '#3C8C96', '#2F8A6C'] };
const HILL = { winter: '#7378EA', spring: '#7CCB92' }, SNOW = { winter: 1, spring: .7 };
const LOW = {
  sunrise: { sky: [[0, '#4C69C8'], [.3, '#566DC9'], [.62, '#E9A9C0'], [1, '#FFDDB0']], warm: ['#FFB9A6', .95, '#E79CC4', .4], snow: ['#FFF6F0', '#FFC4C8'], far: ['#A08CD2', '#E3A9C6'], near: ['#8374C6', '#B58BCB'], cloud: ['#FFFFFF', '#FBC9C6', '#EE9FAE'], tint: ['#FFB3B0', .26, '#7A4FB0', .12], glow: ['#FFE7BE', .75], fog: '#FFE9E6' },
  sunset: { sky: [[0, '#35357F'], [.27, '#65489B'], [.6, '#E8698A'], [1, '#FFB068']], warm: ['#FF8F5E', 1, '#E0608F', .55], snow: ['#FFE6D2', '#FF9C86'], far: ['#8C4F9C', '#D86C90'], near: ['#643F96', '#93508F'], cloud: ['#FFE3CF', '#FF9F85', '#C95F8C'], tint: ['#FF7A6B', .3, '#5A2A86', .3], glow: ['#FFC274', .75], fog: '#FFD3C2' },
  day: { sky: [[0, '#3463C8'], [.26, '#5277D2'], [.6, '#98A5E8'], [1, '#DADCF3']], warm: ['#FFAE93', .85, '#C98BD0', .25], snow: ['#FFF8F3', '#FFD3C2'], far: ['#868FDD', '#A9B1EA'], near: ['#656DCD', '#8D95E0'], cloud: ['#FFFFFF', '#CBD7FA', '#A9BBF2'], tint: ['#FFB3B0', 0, '#7A4FB0', 0], glow: ['#FFE7BE', 0], fog: '#EEF1FF' }
};
const palette = (time, season) => {
  const l = LOW[time];
  return { sky: sample(l.sky.map(([a, h]) => [a, c(h)])), horizon: c(...l.glow), tintA: c(l.tint[0], l.tint[1]), tintB: c(l.tint[2], l.tint[3]),
    cloud: l.cloud.map(h => c(h)), far: [c(l.far[0], .6), c(l.far[1], .35)], near: [c(l.near[0], .68), c(l.near[1], .5)],
    warm: [c(l.warm[0], l.warm[1]), c(l.warm[2], l.warm[3])], snowWarm: l.snow.map(h => c(h)), mountain: MT[season].map(h => c(h)), hill: c(HILL[season]), fog: c(l.fog), snowScale: SNOW[season] };
};
/** 0 sunrise, 1 day, 2 sunset. */
const light = (at, season) => at <= 1 ? mix(palette('sunrise', season), palette('day', season), smooth(at)) : mix(palette('day', season), palette('sunset', season), smooth(at - 1));

// ---- geometry --------------------------------------------------------------
const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('d', ART.trail);
const LEN = line.getTotalLength(), LUT = Array.from({ length: 401 }, (_, i) => { const p = line.getPointAtLength(LEN * i / 400); return [p.x, p.y]; });
const geometry = room => {
  const more = Math.max(0, room), grow = 1 + Math.min(.2, more * .0013), words = more * .13, drop = Math.max(more * .33, words + 154 * (grow - 1) + more * .04), stretch = 1 + (room - drop) / 281;
  const lane = y => 250 + drop + (y - 250) * stretch;
  return { foot: room, grow, words, drop, stretch, lane, crest: (x, y) => [214 + (x - 214) * grow, 250 + drop + (y - 250) * grow],
    at: s => { const f = clamp(s) * 400, i = Math.min(399, f | 0), [a, b] = [LUT[i], LUT[i + 1]]; return [lerp(a[0], b[0], f - i), lane(lerp(a[1], b[1], f - i))]; },
    place: goal => { const [own, most] = goal > 20 ? [.84, 1.1] : goal > 15 ? [.95, 1.1] : [1.1, 1.3]; return own * Math.min(most, 1 + (stretch - 1) * (stretch > 1 ? .7 : .85)); } };
};
const crown = (i, n) => { if (n < 3) return [i ? 280 : 148, 151]; const at = t => [214 + 88 * Math.sin(t), 165.5 - 56 * Math.cos(t)], E = 2.06, N = 400, len = [0]; for (let k = 1; k <= N; k++) { const p = at(-E + 2 * E * (k - 1) / N), q = at(-E + 2 * E * k / N); len[k] = len[k - 1] + Math.hypot(q[0] - p[0], q[1] - p[1]); } const step = Math.min(44, len[N] / (n - 1)), want = len[N] / 2 + (i - (n - 1) / 2) * step; return at(-E + 2 * E * len.findIndex(v => v >= want - 1e-6) / N); };

const images = {};
const load = src => images[src] ||= new Promise(done => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => { images[src] = i; done(i); }); i.onerror = () => done(null); i.src = src; });
const ready = src => images[src] instanceof Image ? images[src] : null;

/** One scene on one canvas. Everything is painted once, up front; a frame only slides and fades those pictures.
 *  `view(w, h)` says how big it is drawn and where its (0, 0) sits. `cast` holds what never changes: goal, pics, faces, reward... */
const KEYS = ['sunrise', 'day', 'sunset'], MOST = 4.2e6, FOG = [[322, 46, .55, 23, 46], [366, 44, .6, 29, -54], [408, 46, .62, 26, 50], [452, 46, .6, 31, -42], [498, 48, .55, 27, 44]];
class ClimbScene {
  constructor(canvas, view, cast, room = 0) {
    this.el = canvas; this.main = this.g = canvas.getContext('2d', { alpha: false }); this.view = view; this.cast = { season: 'spring', mist: [1, .83, .65], ...cast }; this.geo = geometry(room); this.wp = 0; this.pop = []; this.hint = []; this.lines = [];
    this.at = Array.from({ length: (cast.goal || 0) + 1 }, (_, v) => this.geo.at(v / cast.goal)); this.k = this.geo.place(cast.goal || 15);
    const see = () => { const w = canvas.clientWidth, h = canvas.clientHeight; if (w && h && (w !== this.w || h !== this.h)) { clearTimeout(this.later); if (this.w) this.later = setTimeout(() => this.fit(w, h), 140); else this.fit(w, h); } };
    new ResizeObserver(see).observe(canvas); see();
    const c = this.cast; Promise.all([...(c.pics || []), ...(c.prints || [])].map(p => p.src).concat(c.faces || [], c.people || []).map(load)).then(() => { this.loaded = true; });
  }
  fit(w, h) {
    this.w = w; this.h = h; this.d = Math.min(2, devicePixelRatio || 1, Math.sqrt(MOST / (w * h))); this.el.width = Math.round(w * this.d); this.el.height = Math.round(h * this.d);
    const { u, x, y, copy } = this.view(w, h); this.u = u; this.ox = x; this.oy = y; this.L = -x / u; this.R = (w - x) / u; this.T = -y / u; this.B = (h - y) / u; this.copy = copy ? (copy - x) / u : null;
    this.back = []; this.mount = []; this.still = this.sp = this.top = null; this.fogBake(); this.shadeBake();
  }

  // ---- painting once ---------------------------------------------------------
  /** A picture as wide as the scene, from `from` down, at `scale` pixels to a CSS pixel. */
  layer(scale, from, paint) {
    const { u, ox, oy, L } = this, e = document.createElement('canvas'), Y = Math.max(this.T, (Math.floor((from * u + oy) * scale) / scale - oy) / u); e.width = Math.ceil((this.R - L) * u * scale); e.height = Math.ceil((this.B - Y) * u * scale);
    const old = this.g; this.g = e.getContext('2d'); this.g.setTransform(u * scale, 0, 0, u * scale, ox * scale, -Y * u * scale); paint(); this.g = old; return { e, x: L, y: Y, w: e.width / (u * scale), h: e.height / (u * scale) };
  }
  put(l, o = 1) { if (o <= .002) return; const g = this.g; g.globalAlpha = o; g.drawImage(l.e, l.x, l.y, l.w, l.h); g.globalAlpha = 1; }
  /** Small pictures share one sheet, `k` times the size they are usually drawn at. */
  sprite(key, w, h, k, paint) {
    const q = this.u * this.d * k, W = Math.ceil(w * q), H = Math.ceil(h * q), a = this.sheet; if (a.x + W + 2 > a.e.width) { a.x = 2; a.y += a.tall + 2; a.tall = 0; }
    const old = this.g, g = this.g = a.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(a.x, a.y, W, H); g.clip(); g.setTransform(q, 0, 0, q, a.x + W / 2, a.y + H / 2); paint(g); g.restore(); this.g = old;
    this.sp[key] = [a.x, a.y, W, H, W / q, H / q]; a.x += W + 2; a.tall = Math.max(a.tall, H);
  }
  stamp(key, x, y, k = 1, o = 1) { const s = this.sp[key]; if (!s || o <= .002) return; const g = this.g, w = s[4] * k, h = s[5] * k; g.globalAlpha = o; g.drawImage(this.sheet.e, s[0], s[1], s[2], s[3], x - w / 2, y - h / 2, w, h); g.globalAlpha = 1; }
  photo(src, x, y, w, h, r, focus = [.5, .4]) { const g = this.g, i = ready(src); g.save(); g.beginPath(); g.roundRect(x, y, w, h, r); if (i) { const s = Math.max(w / i.width, h / i.height), sw = w / s, sh = h / s; g.clip(); g.imageSmoothingQuality = 'high'; g.drawImage(i, (i.width - sw) * focus[0], (i.height - sh) * focus[1], sw, sh, x, y, w, h); } else { g.fillStyle = '#FFF3CF'; g.fill(); } g.restore(); }
  disc(src, r, ring) { const g = this.g; g.fillStyle = ring; g.beginPath(); g.arc(0, 0, r * 1.176, 0, 7); g.fill(); this.photo(src, -r, -r, r * 2, r * 2, r, [.5, .5]); }
  /** Sky, hills and mountain in one light. */
  light(i) {
    if (this.back[i]) return false; const c = this.cast; this.p = palette(KEYS[i], c.season);
    this.back[i] = this.layer(Math.max(1, this.d * .6), -1e4, () => { this.sky(); this.ground(() => this.land(c.mist[i], 'far')); }); this.mount[i] = this.layer(this.d, 236 + this.geo.drop, () => this.ground(() => this.land(0, 'near'))); return true;
  }
  /** The next thing still to paint; true while there was one. Called in quiet moments, so nothing is painted mid-scroll. */
  prepare() {
    if (!this.w) return false; const c = this.cast;
    for (const i of c.lights || [0, 1, 2]) if (this.light(i)) return true;
    if (!this.still) { this.p = palette('day', c.season); this.still = this.layer(this.d, 236 + this.geo.drop, () => { if (c.goal && c.pics) this.run(0, 1, 'rgba(255,255,255,.26)', 3); this.start(c, true); if (c.pics) for (let v = 1; v <= c.goal; v++) { const g = this.g; g.save(); g.translate(...this.at[v]); g.scale(this.k, this.k); this.tile('rgba(201,205,226,.36)', 'rgba(255,255,255,.5)'); g.restore(); } }); return true; }
    if (!this.sp && this.loaded) { this.sprites(); return true; }
    return false;
  }
  sprites() {
    const c = this.cast, e = document.createElement('canvas'), q = this.u * this.d; e.width = Math.min(4096, Math.ceil(620 * q)); e.height = Math.min(4096, Math.ceil(560 * q)); this.sheet = { e, g: e.getContext('2d'), x: 2, y: 2, tall: 0 }; this.sp = {}; this.p = palette('day', c.season);
    KEYS.forEach((t, i) => { const p = palette(t, c.season); this.sprite('cloud' + i, 90, 38, 1.3, g => { g.translate(-41, -17); g.clip(P('cloud')); g.fillStyle = this.lin(0, -2, 0, 34, p.cloud.slice(0, 2), [.15, 1]); g.fillRect(-4, -2, 90, 36); g.globalAlpha = .5; g.fillStyle = css(p.cloud[2]); g.fill(P('cloudShade')); }); });
    this.sprite('glow', 172, 172, .5, g => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 84); r.addColorStop(0, 'rgba(255,241,191,.95)'); r.addColorStop(1, 'rgba(255,224,138,0)'); g.fillStyle = r; g.fillRect(-84, -84, 168, 168); });
    for (const up of [0, 1]) { this.sprite('ring' + up, 82, 82, 1.2, g => { g.beginPath(); g.arc(0, 0, 38, 0, 7); g.fillStyle = 'rgba(255,255,255,.22)'; g.fill(); g.strokeStyle = '#FFF6D6'; g.lineWidth = 2.2; if (!up) g.setLineDash([8, 6]); g.stroke(); }); this.sprite('goal' + up, 32, 22, 1.2, () => { this.pill(-14, -9, 28, 18, up ? '#FFD75E' : '#fff'); this.text(String(c.goal), 0, 4.7, 13, 800, up ? '#6B4E00' : '#0A0F81'); }); }
    this.sprite('reward', 64, 64, 1.2, () => this.text(c.reward[0], 0, 16, 45, 400, '#000')); this.sprite('label', 190, 29, 1.2, g => { g.font = '700 14.5px "Bricolage Grotesque",sans-serif'; const w = Math.max(c.reward[1].length * 8.2 + 26, g.measureText(c.reward[1]).width + 22); this.pill(-w / 2, -12.5, w, 25, '#FFF5DA'); this.text(c.reward[1], 0, 5, 14.5, 700, '#6B4E00'); });
    this.rayPic = this.rayPic || (() => { const e = document.createElement('canvas'), z = 420; e.width = e.height = z; const g = e.getContext('2d'); g.translate(z / 2, z / 2); g.scale(z / 480, z / 480); const q = g.createRadialGradient(0, 0, 0, 0, 0, 178); q.addColorStop(.2, 'rgba(255,243,196,.42)'); q.addColorStop(.5, 'rgba(255,243,196,.17)'); q.addColorStop(1, 'rgba(255,243,196,0)'); g.fillStyle = q; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + .13, w = .115; g.moveTo(0, 0); g.lineTo(240 * Math.cos(a - w), 240 * Math.sin(a - w)); g.lineTo(240 * Math.cos(a + w), 240 * Math.sin(a + w)); g.closePath(); } g.fill(); return e; })();
    if (c.faces) for (const [i, r] of [[0, 17], [1, 12]]) for (const [n, col] of [['', '#FFD75E'], ['w', '#fff']]) this.sprite('face' + i + n, r * 2.4, r * 2.4, i ? 1.36 : 1.08, () => this.disc(c.faces[i], r, col));
    if (c.pics) {
      this.sprite('sign', 116, 82, 1, g => { g.translate(-138, -(520 + this.geo.foot)); this.start(c, false); });
      this.sprite('ringGold', 32, 42, 1.4 * this.k, () => this.tile(null, '#FFD75E', 2));
      this.sprite('next', 32, 42, this.k, g => { g.setLineDash([3.6, 2.6]); this.tile(null, '#fff', 1.7); g.setLineDash([]); g.strokeStyle = '#fff'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(-5.5, 0); g.lineTo(5.5, 0); g.moveTo(0, -5.5); g.lineTo(0, 5.5); g.stroke(); });
      c.pics.forEach((pic, i) => { this.sprite('pic' + (i + 1), 30, 39, 1.25 * this.k, () => { this.tile('#fff'); this.photo(pic.src, -11.7, -16.2, 23.4, 32.4, 3.4, pic.at); }); });
      for (const n of [2, 3]) this.sprite('pages' + n, 46, 50, this.k, g => { for (const [m, turn, dx, dy, col] of [[2, 10, 3.2, -1.6, '#D3D7F7'], [1, -9, -2.8, -1.4, '#EDEEFC']]) if (n > m) { g.save(); g.translate(dx, dy); g.rotate(turn * Math.PI / 180); this.tile(col, 'rgba(74,80,184,.45)', .9); g.restore(); } });
      for (const [v, t] of Object.entries(c.treats || {})) this.sprite('treat' + v, 23, 23, this.k, g => { g.beginPath(); g.arc(0, 0, 9.4, 0, 7); g.fillStyle = '#FFF5DA'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.3; g.stroke(); this.text(t, 0, 4.2, 12, 400, '#000'); });
    }
    if (c.prints) this.top = this.layer(this.d, -1e4, () => { this.prints(c); this.text(c.title[0], 207, 24, 46, 800, '#fff', 1, -1.1); this.text(c.title[1], 207, 54, 18.5, 600, '#fff'); });
  }
  /** Soft shading behind the page's own words: [left, top, width, height, strength] in CSS pixels, painted under everything but the sky. */
  shadeBake() {
    const q = this.cast.shade?.(); this.shade = null; if (!q) return; const [x, y, w, h, o] = q, e = document.createElement('canvas'), W = e.width = Math.ceil(w / 8), H = e.height = Math.ceil(h / 8), f = e.getContext('2d'), m = f.createImageData(W, H);
    // Dot by dot: iPhones leave two dark specks in a stretched round gradient.
    for (let i = 0, k = 0; i < H; i++) for (let j = 0; j < W; j++, k += 4) { m.data[k] = 22; m.data[k + 1] = 30; m.data[k + 2] = 110; m.data[k + 3] = 255 * o * (1 - smooth(Math.min(1, Math.hypot((j + .5) / W * 2 - 1, (i + .5) / H * 2 - 1)))); } f.putImageData(m, 0, 0); const { u, ox, oy } = this; this.shade = { e, x: (x - ox) / u, y: (y - oy) / u, w: w / u, h: h / u };
  }
  fogBake() {
    const Z = this.R - this.L, k = this.u / 4, n = Math.max(2, Math.round(Z / 300)), pad = 60, top = Math.max(this.T, 250); this.fogEl = document.createElement('canvas'); this.fogEl.width = Math.ceil(Z * k); this.fogEl.height = Math.ceil((this.B - top) * k); this.fogTop = top; this.fogK = k;
    const e = document.createElement('canvas'), f = e.getContext('2d'); e.width = Math.ceil((Z + pad * 2) * k); e.height = Math.ceil(110 * 5 * k); f.scale(k, k);
    FOG.forEach(([, ry], r) => { f.save(); f.beginPath(); f.rect(0, r * 110, Z + pad * 2, 110); f.clip(); for (let i = -1; i <= n; i++) this.haze(f, pad + (i + (r % 2 ? .25 : .75)) * Z / n, r * 110 + 50 + (i % 2) * 9, 230, ry, [255, 255, 255, 1], 1, .7); f.restore(); }); this.fogRows = { e, pad, w: Z + pad * 2 };
  }

  // ---- one frame -------------------------------------------------------------
  /** `now` and `dt` in seconds. Pictures land in their own time, so they stay smooth however the page is scrolled. */
  draw(s, now, dt) {
    if (!this.w) return; while (!this.still && this.prepare()); if (!this.sp) this.prepare();
    const g = this.g = this.main, { u, d, ox, oy } = this, t = clamp(s.time, 0, 2), i = t < 1 || t === 1 && !this.back[2] ? 0 : 1, f = smooth(t - i), r = smooth(s.reached || 0); this.now = now; this.dt = dt;
    g.setTransform(d * u, 0, 0, d * u, ox * d, oy * d); g.imageSmoothingQuality = 'low';
    const only = !this.back[i]; if (!only) this.put(this.back[i]); this.put(this.back[i + 1], only ? 1 : f); if (this.shade) this.put(this.shade); if (this.sp) { this.rays(r); this.clouds(i, only ? 1 : f); } if (!only) this.put(this.mount[i]); this.put(this.mount[i + 1], only ? 1 : f); this.put(this.still);
    if (this.cast.pics) { this.run(0, s.score / this.cast.goal, '#FFD75E', 5); if (this.sp) { this.stamp('sign', 138, 520 + this.geo.foot); this.places(s); } }
    if (s.fog) this.fog(s, i, f);
    this.flag(r); if (this.sp) { this.reward(r); if (this.top) this.put(this.top); if (this.cast.faces) this.faces(s, r); }
    if (s.words) this.words(s);
  }
  sky() { const g = this.g, top = Math.min(this.T, -40); g.fillStyle = this.lin(0, top, 0, 585, this.p.sky, STOPS.map(t => t ** (this.cast.hold || 1))); g.fillRect(this.L - 9, this.T - 9, this.R - this.L + 18, this.B - this.T + 18); if (this.p.horizon[3] > 0) this.haze(g, 207, this.geo.lane(400), Math.max(330, (this.R - this.L) * .6), 120, this.p.horizon, 1); }
  ground(paint) { const g = this.g; g.save(); g.translate(0, 250 + this.geo.drop); g.scale(1, this.geo.stretch); g.translate(0, -250); paint(); g.restore(); }
  rays(o) { if (o <= .002) return; const g = this.g; g.save(); this.toCrest(); g.translate(214, 161); g.rotate((this.now / 28 % 1) * Math.PI / 6); g.globalAlpha = o; g.drawImage(this.rayPic, -240, -240, 480, 480); g.restore(); }
  clouds(i, f) {
    const wide = this.R - this.L, list = [[136, 80, 90, .17, .88], [112, 62, 126, .86, .88], [258, 56, 158, .05, .7]]; if (wide > 560) list.push([204, 96, 190, .3, .8], [170, 74, 170, .53, .75], [232, 74, 210, .93, .75]);
    for (const [y, w, secs, at, o] of list) { if (this.cast.title && y < 60) continue; const x = this.L - 100 + (wide + 120) * ((this.now / (secs * wide / 402) + at) % 1), a = o * (this.copy && y > 20 && y < 225 ? smooth((x - this.copy) / 90) : 1), k = w / 80, X = x + 41 * k, Y = y + this.geo.drop + 17 * k; this.stamp('cloud' + i, X, Y, k, a * (1 - f) / (1 - a * f)); this.stamp('cloud' + (i + 1), X, Y, k, a * f); }
  }
  places(s) {
    const c = this.cast, k = this.k; let next = 0, landed = 0;
    for (let v = 1; v <= c.goal; v++) {
      const on = s.score >= v - .35, a = this.pop[v] = clamp((this.pop[v] || 0) + (on ? this.dt / .55 : -this.dt / .3)), [x, y] = this.at[v], n = c.pics[v - 1].n || 1; if (!on && !next) next = v; if (a > .45) landed = v;
      const h = this.hint[v] = lerp(this.hint[v] || 0, next === v ? 1 : 0, 1 - Math.exp(-this.dt / .09)); this.stamp('next', x, y, k, h);
      if (a > 0) { const e = out(a * 1.15), z = k * (1 + (1 - e) * 1.3), Y = y - (1 - e) * 40 * k; if (n > 1) this.stamp('pages' + Math.min(3, n), x, y, k, clamp((a - .6) * 4)); this.stamp('pic' + v, x, Y, z, clamp(a * 4)); if (on && a > .5 && a < 1) { const t = (a - .5) / .5; this.stamp('ringGold', x, y, k * (1 + out(t) * .5), (1 - t) * .95); } }
      if (c.treats?.[v]) this.stamp('treat' + v, x + 12 * k, y + 15 * k, k);
    }
    this.landed = landed;
  }
  /** Lies over the way ahead and ends a little above you; the crown always stands out of it. */
  fog(s, i, f) {
    const F = this.fogEl.getContext('2d'), k = this.fogK, W = this.fogEl.width, H = this.fogEl.height, X = this.L, Y = this.fogTop, Z = this.R - X, o = s.fog, you = this.geo.at(s.score / this.cast.goal)[1], R = this.fogRows;
    F.setTransform(1, 0, 0, 1, 0, 0); F.globalCompositeOperation = 'source-over'; F.globalAlpha = 1; F.clearRect(0, 0, W, H); F.setTransform(k, 0, 0, k, -X * k, -Y * k); F.fillStyle = `rgba(255,255,255,${clamp(.62 * o)})`; F.fillRect(X - 9, Y, Z + 18, this.B - Y + 9);
    FOG.forEach(([y, , a, secs, far], r) => { F.globalAlpha = clamp(a * o); F.drawImage(R.e, 0, Math.round(r * 110 * k), R.e.width, Math.floor(110 * k), X - R.pad - far * Math.cos(Math.PI * this.now / secs + r), y - 50, R.w, 110); }); F.globalAlpha = 1;
    F.globalCompositeOperation = 'source-in'; F.fillStyle = css(mix(c(LOW[KEYS[i]].fog), c(LOW[KEYS[i + 1]].fog), f)); F.fillRect(X - 9, Y, Z + 18, this.B - Y + 9);
    const top = 262, low = you - 10, q = F.createLinearGradient(0, top, 0, Math.max(top + 30, low)), z = clamp((low - top - 14) / 80); for (let j = 0; j <= 8; j++) q.addColorStop(j / 8 * .44, `rgba(0,0,0,${smooth(j / 8) * z})`); q.addColorStop(.7, `rgba(0,0,0,${z})`); q.addColorStop(1, `rgba(0,0,0,${.13 * z})`);
    F.globalCompositeOperation = 'destination-in'; F.fillStyle = q; F.fillRect(X - 9, Y, Z + 18, this.B - Y + 9); this.g.drawImage(this.fogEl, X, Y, W / k, H / k);
  }
  flag(r) {
    const g = this.g, dt = Math.min(50, this.dt * 1000), t = this.now * 1000, gust = .5 + .3 * Math.sin(t * .00043) + .2 * Math.sin(t * .00101 + 1.7); this.wp += dt * (.0022 + .0042 * gust);
    const at = (q, low) => [214 + 16.5 * (.93 + .07 * gust) * q, 227.25 + (low ? 11.5 * (1 - q / 2) : 11.5 * q / 2) + (.7 + 1.5 * gust) * Math.sqrt(q) * Math.sin(q * 4.4 - this.wp * 1.5) + (1 - gust) * 2.6 * q * q];
    g.save(); this.toCrest(); g.fillStyle = g.strokeStyle = css(mix([255, 255, 255, 1], [255, 215, 94, 1], r)); g.lineWidth = 2.2; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(214, 252); g.lineTo(214, 227.25); g.stroke(); g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(...at(i / 6, false)); for (let i = 6; i >= 0; i--) g.lineTo(...at(i / 6, true)); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  reward(r) {
    const g = this.g, own = !this.cast.prints, e = .5 - .5 * Math.cos(this.now / 5.2 * 2 * Math.PI); g.save(); this.toCrest(); this.stamp('glow', 214, 161, 1 + .13 * e, lerp(.6 + .4 * e, .82 + .18 * e, r));
    if (own) { this.stamp('goal0', 255.6, 233, 1, 1 - r * r); this.stamp('goal1', 255.6, 233, 1, r); } this.stamp('ring0', 214, 161, 1, 1 - r); this.stamp('ring1', 214, 161, 1, r); this.stamp('reward', 214, 161 - 2 * r * (1 - Math.cos(this.now * 1.85)), 1); if (own) this.stamp('label', 214, 204.5); g.restore();
  }
  dots(x0, x1, y, col, o) { if (o <= .01) return; const g = this.g, k = this.k, box = []; for (let v = 1; v <= this.cast.goal; v++) { const [x, q] = this.at[v], near = clamp((18 * k + 6 - Math.abs(q - y)) / 6); if (near > 0) box.push([x - 13.5 * k - 3, x + 13.5 * k + 3, near]); } g.fillStyle = col; for (let x = x0; x <= x1; x += 6.5) { let a = o * clamp((x1 - x) / 6.5); for (const b of box) if (x > b[0] && x < b[1]) a *= 1 - b[2]; if (a > .02) { g.globalAlpha = a; g.beginPath(); g.arc(x, y, 1.3, 0, 7); g.fill(); } } g.globalAlpha = 1; }
  faces(s, r) {
    const goal = this.cast.goal, home = 21, me = this.geo.at(s.score / goal), her = this.geo.at(s.friend), low = 522 + this.geo.foot, y1 = Math.min(me[1], low), y2 = Math.min(her[1], low), h = smooth(s.friendUp || 0), near = smooth(1 - (Math.abs(y1 - y2) - 26) / 16), x2 = home + 33 * near;
    this.dots(home + 24, me[0] - 18, y1, 'rgb(255,215,94)', .7 * clamp(s.score * 2) * clamp(1 - r * 8)); this.dots(x2 + 18, her[0] - 18, y2, '#fff', .45 * clamp(s.friend * 30) * clamp(1 - h * 8));
    const a = this.geo.crest(148, 151), b = this.geo.crest(280, 151), X = lerp(x2, b[0], h), Y = lerp(y2, b[1], h), x = lerp(home, a[0], r), y = lerp(y1, a[1], r), z = lerp(1, 1.36, h);
    this.stamp('face1w', X, Y, z); this.stamp('face1', X, Y, z, h); this.stamp('face0', x, y, lerp(1, 1.08, r)); this.pill(x - 13, y + 16 + 2 * r, 26, 18, '#fff'); this.text(String(s.count), x, y + 29.6 + 2 * r, 13, 800, '#0A0F81');
  }
  /** Numbers tick over; a new sentence fades in over the old one. */
  words(s) {
    const z = this.cast.wordSize || 27, x = this.copy ? 207 : 203;
    s.words.forEach((w, i) => { const l = this.lines[i] ||= { now: w, a: 1 }, bare = q => q.replace(/\d+/g, '#'); if (w !== l.now) { if (bare(w) !== bare(l.now)) { l.was = l.now; l.a = 0; } l.now = w; } l.a = clamp(l.a + this.dt / .32); const y = (i ? 88 : 62) + this.geo.words, size = i ? z * .574 : z, k = smooth(l.a), put = (q, o) => o > .01 && this.text(q, x, y, size, i ? 600 : 800, '#fff', o, i ? 0 : -.4); if (l.a < 1 && l.was) put(l.was, 1 - smooth(k * 1.6)); put(l.now, l.was ? smooth(k * 1.6 - .6) : 1); if (l.a >= 1) l.was = null; });
  }
  lin(x0, y0, x1, y1, cols, stops) { const q = this.g.createLinearGradient(x0, y0, x1, y1); cols.forEach((k, i) => q.addColorStop(stops ? stops[i] : i / (cols.length - 1), css(k))); return q; }
  haze(g, x, y, rx, ry, col, o, mid = .6) { g.save(); g.translate(x, y); g.scale(1, ry / rx); const q = g.createRadialGradient(0, 0, 0, 0, 0, rx); q.addColorStop(0, css(col, o)); q.addColorStop(.45, css(col, o * mid)); q.addColorStop(1, css(col, 0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); }
  text(s, x, y, size, weight, col, o = 1, track = 0) { const g = this.g; g.font = `${weight} ${size}px "Bricolage Grotesque",sans-serif`; g.letterSpacing = track + 'px'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.globalAlpha = o; g.fillStyle = col; g.fillText(s, x, y); g.globalAlpha = 1; g.letterSpacing = '0px'; }
  pill(x, y, w, h, col) { const g = this.g; g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); }
  toCrest() { const g = this.g; g.translate(214, 250 + this.geo.drop); g.scale(this.geo.grow, this.geo.grow); g.translate(-214, -250); }
  hills(k, cols, y0, y1, soft) { const g = this.g; for (const flip of [0, -1, 1]) { if (flip < 0 && this.L > -300 || flip > 0 && this.R < 700) continue; g.save(); if (flip) { g.translate(flip < 0 ? -600 : 1400, 0); g.scale(-1, 1); } g.fillStyle = this.lin(0, y0, 0, y1, cols); g.fill(P(k)); g.clip(P(k)); for (const [x, y, rx, ry, dark] of soft) this.haze(g, x, y, rx, ry, dark ? [68, 76, 180, 1] : [255, 255, 255, 1], dark ? .15 : .1, .53); g.restore(); } }
  run(from, to, col, w) { const g = this.g, a = Math.round(from * 400), b = clamp(to) * 400; if (b <= a) return; g.beginPath(); for (let i = a; i <= Math.floor(b); i++) { const [x, y] = LUT[i]; i === a ? g.moveTo(x, this.geo.lane(y)) : g.lineTo(x, this.geo.lane(y)); } g.lineTo(...this.geo.at(b / 400)); g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); }
  tile(col, edge, w = 1.2) { const g = this.g; g.beginPath(); g.roundRect(-13.5, -18, 27, 36, 5); if (col) { g.fillStyle = col; g.fill(); } if (edge) { g.strokeStyle = edge; g.lineWidth = w; g.stroke(); } }
  land(mist, part) {
    const g = this.g, p = this.p;
    if (part === 'far') {
    this.hills('farHills', p.far, 306, 450, [[46, 379, 52, 74, 1], [-12, 372, 42, 59, 0], [161, 370, 60, 84, 1], [94, 362, 48, 67, 0], [364, 354, 62, 84, 1], [295, 346, 50, 67, 0], [486, 364, 64, 80, 1], [414, 356, 51, 64, 0]]);
    this.hills('nearHills', p.near, 384, 560, [[67, 456, 66, 84, 1], [-7, 448, 53, 67, 0], [398, 436, 68, 88, 1], [322, 427, 54, 70, 0]]);
    for (const [x, y, rx, ry, o] of [[-60, 470, 300, 40, .5], [470, 455, 320, 42, .55], [180, 500, 420, 40, .4]]) this.haze(g, x, y, rx, ry, p.fog, o * mist); return; }
    const m = P('mountain'); g.fillStyle = this.lin(0, 249.7, 0, 600, p.mountain, [0, .42, .78, 1]); g.fill(m); g.fillStyle = this.lin(0, 249.7, 0, 600, [p.tintA, p.tintB]); g.fill(m);
    g.save(); g.clip(m); g.fillStyle = this.lin(190, 262, 20, 470, p.warm); g.fill(P('mountainWarm')); g.fillStyle = 'rgba(20,23,95,.38)'; g.fill(P('mountainShade')); g.fillStyle = 'rgba(20,23,95,.15)'; g.fill(P('mountainFold'));
    g.save(); g.translate(212, 250); g.scale(p.snowScale, p.snowScale); g.translate(-212, -250); g.fillStyle = this.lin(196, 256, 90, 400, p.snowWarm); g.fill(P('snowLeft')); g.fill(P('snowLeftLow')); g.fillStyle = this.lin(0, 250, 0, 340, [[255, 255, 255, 1], [228, 231, 253, 1]]); g.fill(P('snowMain')); g.fill(P('snowRight')); g.globalAlpha = .9; g.fill(P('snowRightLow')); g.restore();
    g.fillStyle = 'rgba(255,194,160,.8)'; g.fill(P('peakGlint')); g.restore();
  }
  start(s, ground) {
    const g = this.g, winter = s.season === 'winter'; g.save(); g.translate(91, -7 + this.geo.foot);
    if (ground) { const deep = mix(this.p.hill, this.p.mountain[3], .62); g.fillStyle = this.lin(0, 575, 0, 720, [this.p.hill, deep]); g.fill(P('startHill')); g.fillStyle = this.lin(0, 560, 0, 662, [[255, 255, 255, .16], [255, 255, 255, 0]]); g.fill(P('startHillLight')); g.restore(); return; }
    g.save(); if (winter) { g.translate(-1, 5); g.fillStyle = '#1B1F7C'; for (const k of ['treeBig', 'treeSmall', 'treeTrunks']) g.fill(P(k)); }
    else { g.translate(-4, 5); const dot = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; for (const [x, y, r, a, b] of [[8, 522, 7, '#F3A3C4', '#FFC9DD'], [21, 515, 8.5, '#F7B2CE', '#FFD9E7']]) { g.fillStyle = '#6B4433'; g.fillRect(x - 1.2, y + r * .4, 2.4, 541 - (x < 12 ? -2 : 2) - y - r * .4); dot(x, y, r, a); dot(x - r * .75, y + r * .45, r * .72, a); dot(x + r * .75, y + r * .45, r * .72, a); dot(x - r * .3, y - r * .25, r * .5, b); } for (const [x, y] of [[4, 549], [16, 545], [29, 547], [52, 544], [64, 547]]) dot(x, y, 1.7, '#FFE3EE'); }
    g.restore(); g.lineCap = 'round'; for (const [dx, w, col] of [[0, 4.4, '#D98B3A'], [-1, 1.6, '#F3B567']]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(41 + dx, 538); g.lineTo(41 + dx, 500); g.stroke(); }
    g.fillStyle = '#FFF5DA'; g.strokeStyle = '#D98B3A'; g.lineWidth = 1.6; g.lineJoin = 'round'; g.fill(P('startSign')); g.stroke(P('startSign')); this.text('Start', 47, 502.2, 12, 800, '#6B4E00'); g.restore();
  }
  prints(c) {
    const g = this.g, rows = [[1, 45], [2, 57], [3, 69], [4, 79]], slots = []; let y = 260 + this.geo.drop; for (const [n, w] of rows) { for (let i = 0; i < n; i++) slots.push([207 + (i - (n - 1) / 2) * w * 1.045, y + w * .6 + (i % 2 ? 3 : 0), w]); y += w * 1.2 * .985; }
    const disc = (src, x, q, r, ring) => { g.save(); g.translate(x, q); this.disc(src, r, ring); g.restore(); };
    c.people.forEach((src, i) => { const [x, q] = crown(i, c.people.length); disc(src, ...this.geo.crest(214 + (x - 214) * 1.02, 161 + (q - 165.5) * 1.02), 14, '#FFD75E'); });
    slots.forEach(([x, q, w], i) => { const it = c.prints[i], e = w * .062, h = w * 1.2; g.save(); g.translate(x, q); g.rotate((i % 2 ? -1 : 1) * .028); g.save(); g.shadowColor = 'rgba(16,18,68,.35)'; g.shadowBlur = w * .115 * this.u * this.d; g.shadowOffsetY = w * .05 * this.u * this.d; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .16); g.fill(); g.restore(); this.photo(it.src, -w / 2 + e, -h / 2 + e, w - 2 * e, h - 2 * e, w * .11, it.at); g.restore(); });
    slots.forEach(([x, q, w], i) => disc(c.people[c.prints[i].by], x + w * .36, q + w * .46, w * .135, '#fff'));
  }
}
window.Climb = { Scene: ClimbScene, load, clamp, smooth };
}
