// The new climb on the home page, two sizes. Preview only.
(() => {
const { Scene, clamp, smooth } = window.Climb, $ = id => document.getElementById(id), I = f => 'img/' + f, root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pics = [['d01', 2, [.5, .25]], ['d02'], ['d03', 2], ['d04', 1, [.5, .2]], ['d05', 3], ['d06'], ['d07', 2, [.45, .5]], ['d08', 1, [.6, .6]], ['d09', 2], ['d10'], ['d11', 3, [.25, .3]], ['d12', 2], ['d13'], ['d14', 2, [.5, .25]], ['d15', 1, [.5, .3]]].map(([f, n = 1, at = [.5, .5]]) => ({ src: I(f + '.jpg'), n, at }));
const cast = { goal: 15, pics, faces: [I('MainUser_Dylan.png'), I('Partner_Klaudia.png')], treats: { 3: '🥐', 7: '🍦', 11: '🍫' }, reward: ['🥡', 'Takeout feast'] };
// The app's own headlines (progress_headline.dart).
const words = (n, her, done) => done ? ['You both reached your goal', 'You and Klaudia both earned takeout feast'] : [`${15 - n} more to takeout feast`, her ? 'Klaudia already made it' : n ? `You’re at ${n} of 15` : 'Post today to start'];
const at = (raw, reached, count = Math.floor(clamp(raw, 0, 15) + .35)) => { const score = clamp(raw, 0, 15); return { score, count, reached, friend: Math.min(1, score / 13), friendUp: clamp((score - 13) / 1.4), words: words(Math.min(14, count), score > 13.7, reached > .25) }; };
/** Follows a moving mark without ever jerking: its speed changes smoothly too. */
const follow = lag => { let x = null, v = 0; return (to, dt) => { if (x === null || dt > .5) { v = 0; return x = to; } const w = 2 / lag, e = Math.exp(-w * dt), d = x - to, q = (v + w * d) * dt; v = (v - w * q) * e; x = to + (d + q) * e; return x; }; };

// ---- in the steps: plays once when it comes into view, then rests at the top
const card = $('cpCard'), FROM = 5, SECS = 8; let clock = 0, playing = false;
const small = { el: card, make: () => new Scene(card, (w, h) => { const u = w / 402; return { u, x: 4 * u, y: h - 582 * u }; }, { ...cast, wordSize: 26, mist: [.8, .8, .8] }),
  draw(s, now, dt) { if (playing) clock = Math.min(SECS, clock + dt); const m = calm ? 1 : smooth(clock / SECS), raw = FROM + m * (16.4 - FROM), k = clamp((raw - FROM) / (15 - FROM)); s.draw({ ...at(raw, clamp((raw - 15) / 1.2), calm ? 15 : s.landed), time: smooth(k) * 2, fog: 1.1 - .4 * k }, now, dt); } };
new IntersectionObserver(([e]) => { if (e.intersectionRatio > .6) playing = true; else if (!e.isIntersecting) { playing = false; clock = 0; } }, { threshold: [0, .6] }).observe(card);

// ---- full screen: scrolling is the climb
const sec = $('cpBig'), full = $('cpFull'), slim = matchMedia('(max-width:600px),(max-width:900px) and (orientation:portrait)'), glide = follow(.2);
const big = { el: full, make: () => new Scene(full, (w, h) => { h = Math.min(h, $('cpClear').offsetHeight || h); if (slim.matches) { const u = Math.min(w / 402, (h - 226) / 546); return { u, x: w / 2 - 199 * u, y: h - 584 * u }; } const u = Math.min(h / 622, w / 760); return { u, x: w / 2 + Math.min(w, 1120) * .2 - 200 * u, y: h - 584 * u, copy: Math.max(0, w / 2 - 560) + 470 }; }, { ...cast, hold: .72 }),
  draw(s, now, dt) { const r = sec.getBoundingClientRect(), p = calm ? 1 : glide(clamp(-r.top / (r.height - full.offsetHeight)), dt), raw = (p - .04) / .8 * 15, m = clamp(raw / 15); s.draw({ ...at(raw, clamp((p - .85) / .1), calm ? 15 : s.landed), time: m < .45 ? clamp((m - .08) / .37) : 1 + clamp((m - .5) / .5), fog: 1.3 - .6 * m }, now, dt); } };

// Nothing loads or paints until the climb is about two screens away.
const all = [small, big], seen = new Set(), idle = window.requestIdleCallback || (f => setTimeout(f, 30));
const ahead = o => idle(() => { if (o.scene.prepare()) ahead(o); else if (!o.scene.sp) setTimeout(() => ahead(o), 100); });
const font = document.fonts.load('800 27px "Bricolage Grotesque"').catch(() => {});
const near = new IntersectionObserver(l => l.forEach(e => { const o = all.find(a => a.el === e.target); if (e.isIntersecting && !o.scene) { near.unobserve(o.el); font.then(() => { o.scene = o.make(); ahead(o); }); } }), { rootMargin: '200% 0px' });
const view = new IntersectionObserver(l => { l.forEach(e => { const o = all.find(a => a.el === e.target); e.isIntersecting ? seen.add(o) : seen.delete(o); }); if (seen.size) go(); }, { rootMargin: '60px' });
all.forEach(o => { near.observe(o.el); view.observe(o.el); });
let last = 0, on = false; const go = () => { if (!on) { on = true; last = 0; requestAnimationFrame(frame); } };
const frame = ms => { if (!seen.size) { on = false; return; } const now = ms / 1000, dt = calm ? 9 : last ? Math.min(.05, now - last) : 1 / 60; last = now; for (const o of seen) if (o.scene) o.draw(o.scene, calm ? 0 : now, dt); requestAnimationFrame(frame); };

// ---- the switch
const set = (size, jump) => { root.classList.toggle('cp-on-big', size === 'big'); document.querySelectorAll('[data-cp]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cp === size)); dispatchEvent(new Event('resize')); if (jump) requestAnimationFrame(() => { const t = size === 'big' ? sec : document.querySelector('.loop-row.cp-small'), r = t.getBoundingClientRect(); scrollTo({ top: scrollY + r.top - (size === 'big' ? 0 : Math.max(70, (innerHeight - r.height) / 2)), behavior: 'instant' }); }); };
document.querySelectorAll('[data-cp]').forEach(b => b.addEventListener('click', () => set(b.dataset.cp, true)));
if (/[?&]big\b/.test(location.search)) set('big');
})();
