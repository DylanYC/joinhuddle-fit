// The new climb on the home page. Preview only.
(() => {
const { Scene, clamp } = window.Climb, $ = id => document.getElementById(id), I = f => 'img/' + f;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pics = [['d01', 2, [.5, .25]], ['d02'], ['d03', 2], ['d04', 1, [.5, .2]], ['d05', 3], ['d06'], ['d07', 2, [.45, .5]], ['d08', 1, [.6, .6]], ['d09', 2], ['d10'], ['d11', 3, [.25, .3]], ['d12', 2], ['d13'], ['d14', 2, [.5, .25]], ['d15', 1, [.5, .3]]].map(([f, n = 1, at = [.5, .5]]) => ({ src: I(f + '.jpg'), n, at }));
const cast = { goal: 15, pics, faces: [I('MainUser_Dylan.png'), I('Partner_Klaudia.png')], treats: { 3: '🥐', 7: '🍦', 11: '🍫' }, reward: ['🍣', 'Sushi night'], hold: .72,
  // The same shading as .cp-shade, which carries it on above the canvas.
  shade: () => { const e = $('cpShade'); return [e.offsetLeft, e.offsetTop - $('cpFull').offsetTop, e.offsetWidth, e.offsetHeight, +getComputedStyle(e).opacity]; } };
// The app's own headlines (progress_headline.dart).
const words = (n, her, done) => done ? ['You both reached your goal', 'You and your friend both earned sushi night'] : [`${15 - n} more to sushi night`, her ? 'Your friend already made it' : n ? `You’re at ${n} of 15` : 'Post today to start'];
const at = (raw, reached, count) => { const score = clamp(raw, 0, 15); return { score, count, reached, friend: Math.min(1, score / 13), friendUp: clamp((score - 13) / 1.4), words: words(Math.min(14, count), score > 13.7, reached > .25) }; };
/** Follows a moving mark without ever jerking: its speed changes smoothly too. */
const follow = lag => { let x = null, v = 0; return (to, dt) => { if (x === null || dt > .5) { v = 0; return x = to; } const w = 2 / lag, e = Math.exp(-w * dt), d = x - to, q = (v + w * d) * dt; v = (v - w * q) * e; x = to + (d + q) * e; return x; }; };

// Scrolling is the climb. The canvas is taller than the screen: what hangs below only shows once the climb is done and the page moves on.
const sec = $('cpBig'), stage = $('cpStage'), full = $('cpFull'), slim = matchMedia('(max-width:600px),(max-width:900px) and (orientation:portrait)'), glide = follow(.2);
// The hint at the side sits in the open sky beside the peak, clear of every photo.
const beside = v => { stage.style.setProperty('--keep', Math.round(v.y + 275 * v.u) + 'px'); return v; };
const make = () => new Scene(full, w => { const h = $('cpClear').offsetHeight; if (slim.matches) { const u = Math.min(w / 402, (h - 226) / 546); return beside({ u, x: w / 2 - 199 * u, y: h - 584 * u }); } const u = Math.min((h < 520 ? h - 46 : h) / 622, w / 760); return beside({ u, x: w / 2 + Math.min(w, 1120) * .2 - 200 * u, y: h - 584 * u, copy: Math.max(0, w / 2 - 560) + 470 }); }, cast);
const copy = document.querySelector('.cp-copy'), trail = document.querySelector('.cp-trail'); let shown = 1, led = 1;
// "Keep scrolling": there as the climb locks in. The words leave once it is clear the visitor is driving, and come back if they stop on the way.
const keep = $('cpKeep'), [line, dot] = keep.querySelectorAll('i,b'), hint = { o: 0, q: -1, age: 0, still: 0, from: 0, quiet: false };
const guide = (y, q, dt) => { const o = Math.round(clamp((105 - y) / 90) * clamp((.92 - q) / .06) * 50) / 50, k = clamp(q / .86); if (o !== hint.o) keep.style.opacity = hint.o = o; if (!o) { hint.age = 0; hint.from = q; if (hint.quiet) keep.classList.toggle('is-quiet', hint.quiet = false); return; }
  hint.age += dt; if (Math.abs(q - hint.q) > .0004) { hint.still = 0; hint.q = q; line.style.transform = `scaleY(${k.toFixed(4)})`; dot.style.transform = `translateY(${(60 * k).toFixed(2)}px)`; } else hint.still += dt;
  const quiet = hint.quiet ? hint.still < 1 : hint.age > 1.6 && hint.still < .2 && Math.abs(q - hint.from) > (hint.from < .05 ? .25 : .04); if (quiet !== hint.quiet) { if (!quiet) hint.from = q; keep.classList.toggle('is-quiet', hint.quiet = quiet); } };
const draw = (s, now, dt) => { const r = sec.getBoundingClientRect(), gone = stage.offsetHeight - full.offsetTop - r.bottom, o = Math.round(clamp(1 - gone / 110) * 50) / 50; if (o !== shown) copy.style.opacity = shown = o; // the words bow out as the page moves on
  const t = Math.round(clamp((r.top + full.offsetTop - 15) / 90) * 50) / 50; if (t !== led) trail.style.opacity = led = t; // its work is done once the climb fills the screen
  const q = clamp((-r.top - full.offsetTop) / (r.height - stage.offsetHeight)); if (!calm) guide(r.top + full.offsetTop, q, dt);
  const p = calm ? 1 : glide(q, dt), raw = (p - .04) / .8 * 15, m = clamp(raw / 15); s.draw({ ...at(raw, clamp((p - .85) / .1), calm ? 15 : s.landed), time: m < .45 ? clamp((m - .08) / .37) : 1 + clamp((m - .5) / .5), fog: 1.3 - .6 * m }, now, dt); };

// The page's own colour behind everything, for the edges a phone shows past the page.
const site = $('site'), ground = () => { document.documentElement.style.background = site.classList.contains('light') ? '#f4f4f8' : '#050510'; }; ground(); new MutationObserver(ground).observe(site, { attributes: true, attributeFilter: ['class'] });

// Nothing loads or paints until the climb is about two screens away.
let scene, seen = false, last = 0, on = false; const idle = window.requestIdleCallback || (f => setTimeout(f, 30));
const ahead = () => idle(() => { if (scene.prepare()) ahead(); else if (!scene.sp) setTimeout(ahead, 100); else if (!seen && !calm) warm(0); });
// Each picture is drawn once while nobody is looking, so the first real frames have nothing left to fetch.
const warm = i => { if (seen || i > 2) return; scene.draw({ ...at(0, 0, 0), time: i, fog: 1.3 }, 0, 0); idle(() => warm(i + 1)); };
const font = document.fonts.load('800 27px "Bricolage Grotesque"').catch(() => {});
const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); font.then(() => { scene = make(); ahead(); }); } }, { rootMargin: '200% 0px' });
const frame = ms => { if (!seen) { on = false; return; } const now = ms / 1000, dt = calm ? 9 : last ? Math.min(.05, now - last) : 1 / 60; last = now; if (scene) draw(scene, calm ? 0 : now, dt); requestAnimationFrame(frame); };
new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !on) { on = true; last = 0; requestAnimationFrame(frame); } }, { rootMargin: '60px' }).observe(full); near.observe(full);
})();
