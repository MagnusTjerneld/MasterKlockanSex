// Liten peka-och-klicka-motor ovanpå Phaser 4. Innehållet ligger i room.js.
{
const H = 720, W = 1280, $ = id => document.getElementById(id);
const R = window.ROOM, LINES = window.LINES, ITEMS = window.ITEMS;
const state = { flags: {}, inv: [], sel: null, busy: false };
const has = c => c[0] === '!' ? !has(c.slice(1)) : c.startsWith('has:') ? state.inv.includes(c.slice(4)) : !!state.flags[c];
const pick = rules => (rules || []).find(r => (r.if || []).every(has));
const wait = ms => new Promise(r => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- geometri ---------- */
function inside(p, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > p.y) !== (yj > p.y) && p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function toFloor(p) {
  if (inside(p, R.floor)) return p;
  let best = null, bd = Infinity;
  R.floor.forEach(([ax, ay], i) => {
    const [bx, by] = R.floor[(i + 1) % R.floor.length], dx = bx - ax, dy = by - ay;
    const t = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / (dx * dx + dy * dy)));
    const q = { x: ax + t * dx, y: ay + t * dy }, d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd) { bd = d; best = q; }
  });
  return best;
}
const heightAt = y => { const d = R.depth; return d.h0 + (y - d.y0) / (d.y1 - d.y0) * (d.h1 - d.h0); };

/* ---------- scen ---------- */
class Room extends Phaser.Scene {
  constructor() { super('room'); }

  preload() {
    this.load.on('progress', p => { $('bar').style.width = Math.round(p * 100) + '%'; });
    this.load.image('bg', 'assets/bg.jpg');
    this.load.image('nomug', 'assets/nomug.png');
    this.load.image('reelL', 'assets/reelL.png');
    this.load.image('reelR', 'assets/reelR.png');
    this.load.spritesheet('vera', 'assets/vera.png', { frameWidth: META.vera.w, frameHeight: META.vera.h });
    this.load.spritesheet('tord', 'assets/tord.png', { frameWidth: META.tord.w, frameHeight: META.tord.h });
    for (const k in LINES) this.load.audio(k, `assets/audio/${k}.mp3`);
    this.load.audio('music', 'assets/audio/music.mp3');
    this.load.audio('sfx_tape', 'assets/audio/sfx_tape.mp3');
    this.load.audio('sfx_mug', 'assets/audio/sfx_mug.mp3');
  }

  create() {
    window.scene = this;
    this.add.image(0, 0, 'bg').setOrigin(0);
    this.nomug = this.add.image(META.nomug[0], META.nomug[1], 'nomug').setOrigin(0).setVisible(false);
    this.reels = ['reelL', 'reelR'].map((k, i) => this.add.image(META.reels[i][0], META.reels[i][1], k));
    this.speed = 0;

    // Bandspelarens mätare är släckta tills säkringen sitter i
    this.off = this.add.rectangle(936, 263, 62, 24, 0x0a0608, .82);

    // Ljuskällor som andas, och VU-mätare som rör sig
    const g = this.make.graphics({ add: false });
    for (let i = 32; i > 0; i--) { g.fillStyle(0xffb050, .012); g.fillCircle(128, 128, i * 4); }
    g.generateTexture('glow', 256, 256);
    this.lamps = [[208, 160, 1.5], [757, 215, 1], [1200, 250, 1.3]].map(([x, y, s]) =>
      this.add.image(x, y, 'glow').setScale(s).setBlendMode(Phaser.BlendModes.ADD));
    this.vu = [376, 405, 433, 461, 489, 517, 546, 574].map(x =>
      this.add.rectangle(x, 270, 23, 12, 0xffd070, .3).setBlendMode(Phaser.BlendModes.ADD));

    // Figurer
    this.anims.create({ key: 'walk', frames: this.anims.generateFrameNumbers('vera', { start: 2, end: META.vera.n - 1 }), frameRate: 10, repeat: -1 });
    const mk = (key, x, y) => {
      const shadow = this.add.ellipse(x, y, 10, 10, 0x000000, .35);
      const s = this.add.sprite(x, y, key, 0).setOrigin(META[key].ox, META[key].oy);
      s.shadow = shadow; s.key = key; this.place(s, x, y); return s;
    };
    this.tord = mk('tord', R.npc.x, R.npc.y);
    this.vera = mk('vera', R.start.x, R.start.y);

    this.marks = this.add.graphics().setDepth(5000);
    this.input.on('pointerdown', p => this.tap(p.worldX, p.worldY));
    this.input.on('pointermove', p => {
      const s = this.spotAt(p.worldX, p.worldY);
      this.input.setDefaultCursor(s ? 'pointer' : 'default');
      if (!state.busy && p.pointerType !== 'touch' && !p.wasTouch) label(s ? s.name : '');
    });

    this.cameras.main.setBounds(0, 0, W, H);
    this.cameras.main.startFollow(this.vera, true, .08, .08);
    layout(); addEventListener('resize', layout);
    $('load').hidden = true; $('play').hidden = false; $('play').focus();
  }

  place(s, x, y) {
    const h = heightAt(y) * META[s.key].tall;
    s.setPosition(x, y).setScale(h / META[s.key].figure).setDepth(y);
    s.shadow.setPosition(x, y - 2).setSize(h * .30, h * .05).setDepth(y - 1);
  }

  rectOf(sp) {
    if (sp.rect !== 'npc') return sp.rect;
    const h = heightAt(R.npc.y); return [R.npc.x - h * .15, R.npc.y - h, h * .30, h];
  }
  spotAt(x, y) {
    const pad = innerWidth < 700 ? 10 : 0; // större träffyta på telefon
    return R.spots.find(s => {
      if (s.gone && state.flags[s.gone]) return false;
      const [a, b, w, h] = this.rectOf(s);
      return x > a - pad && x < a + w + pad && y > b - pad && y < b + h + pad;
    });
  }

  async tap(x, y) {
    if (!state.started) return;
    if (state.busy) { if (this.skip) this.skip(); return; } // tryck = hoppa över replik
    const s = this.spotAt(x, y);
    if (!s) { if (state.sel) select(null); label(''); this.walk(toFloor({ x, y })); return; }
    label(state.sel ? `Använd ${ITEMS[state.sel].name.toLowerCase()} på ${s.name}` : s.name);
    const item = state.sel;
    if (!await this.walk(toFloor({ x: s.stand[0], y: s.stand[1] }))) return;
    state.busy = true;
    const rule = item ? pick(s.use && s.use[item]) || { do: ['say:v_nope'] } : pick(s.look);
    select(null);
    for (const step of rule.do) await this.run(step);
    state.busy = false; label('');
  }

  // Går rakt till målet. Returnerar false om spelaren hann välja ett nytt mål.
  walk(to) {
    if (this.arrive) this.arrive(false);
    const v = this.vera, d = Math.hypot(to.x - v.x, to.y - v.y);
    if (d < 6) return Promise.resolve(true);
    if (Math.abs(to.x - v.x) > 4) v.setFlipX(to.x < v.x);
    v.play('walk', true);
    return new Promise(res => { this.target = to; this.arrive = ok => { this.arrive = this.target = null; if (ok) { v.stop(); v.setFrame(0); } res(ok); }; });
  }

  async run(step) {
    const [cmd, a] = step.split(':');
    if (cmd === 'say') await this.say(a);
    else if (cmd === 'face') this.vera.setFlipX(a === 'left');
    else if (cmd === 'set') { state.flags[a] = 1; if (a === 'tookMug') this.nomug.setVisible(true); if (a === 'won') { this.off.setVisible(false); music(.55, 2.5); } }
    else if (cmd === 'give') { state.inv.push(a); drawInv(a); }
    else if (cmd === 'take') { state.inv = state.inv.filter(i => i !== a); drawInv(); }
    else if (cmd === 'sfx') this.sound.play('sfx_' + a, { volume: .7 });
    else if (cmd === 'wait') await wait(+a);
    else if (cmd === 'end') { await wait(900); $('end').hidden = false; $('again').focus(); }
  }

  say(id) {
    const [who, text] = LINES[id], sp = this[who], snd = this.sound.add(id);
    const el = $('sub'); el.textContent = text; el.className = who; el.hidden = false;
    this.speaker = sp; this.placeSub();
    return new Promise(res => {
      let done = false;
      const flap = setInterval(() => sp.setFrame(sp.frame.name === 0 || sp.frame.name === '0' ? 1 : 0), 135);
      const end = () => {
        if (done) return; done = true;
        clearInterval(flap); clearTimeout(guard); snd.stop(); snd.destroy();
        sp.setFrame(0); el.hidden = true; this.speaker = this.skip = null; res();
      };
      const guard = setTimeout(end, (snd.duration || text.length * .07) * 1000 + 1500);
      snd.once('complete', () => setTimeout(end, 250));
      this.skip = end; snd.play();
    });
  }

  placeSub() {
    const el = $('sub'), st = $('stage').getBoundingClientRect(), k = st.height / H, sp = this.speaker;
    if (!sp) return;
    const x = (sp.x - this.cameras.main.worldView.x) * k, w = el.offsetWidth / 2 + 8;
    el.style.left = Math.max(w, Math.min(st.width - w, x)) + 'px';
    // Lägg texten ovanför båda huvudena när figurerna står nära varandra
    const top = s => s.y - heightAt(s.y) * META[s.key].tall;
    const y = Math.abs(this.vera.x - this.tord.x) < 260 ? Math.min(top(this.vera), top(this.tord)) : top(sp);
    el.style.top = Math.max(8, y * k - el.offsetHeight - 8) + 'px';
  }

  update(t, dt) {
    const v = this.vera;
    if (this.target) {
      const dx = this.target.x - v.x, dy = this.target.y - v.y, d = Math.hypot(dx, dy);
      const step = heightAt(v.y) * META.stride * dt / 1000;
      if (d <= step) { this.place(v, this.target.x, this.target.y); this.arrive(true); }
      else this.place(v, v.x + dx / d * step, v.y + dy / d * step);
    }
    if (this.speaker) this.placeSub();
    if (state.flags.won) this.speed = Math.min(1, this.speed + dt / 1800);
    this.reels.forEach((r, i) => { r.rotation -= this.speed * dt * (i ? .0021 : .0026); });
    if (!reduced) {
      this.lamps.forEach((l, i) => l.setAlpha(.8 + .2 * Math.sin(t / 900 + i * 2)));
      if ((this.tick = (this.tick || 0) + dt) > 90) { this.tick = 0; const a = state.flags.won ? .55 : .15; this.vu.forEach(r => r.setAlpha(Math.random() * a)); }
    }
  }
}

/* ---------- gränssnitt ---------- */
function label(t) { $('label').textContent = t || '\u00a0'; $('label').className = t ? '' : 'empty'; }
function select(i) { state.sel = i; document.querySelectorAll('#inv button').forEach(b => b.setAttribute('aria-pressed', b.dataset.i === i)); if (i) label(`Använd ${ITEMS[i].name.toLowerCase()} på …`); }
function drawInv(fresh) {
  $('inv').replaceChildren(...state.inv.map(i => {
    const b = document.createElement('button');
    b.dataset.i = i; b.setAttribute('aria-label', ITEMS[i].name); b.title = ITEMS[i].name;
    b.style.backgroundPosition = ITEMS[i].frame * 50 + '% 50%';
    if (i === fresh) b.className = 'fresh';
    b.onclick = () => { if (!state.busy) select(state.sel === i ? null : i); };
    return b;
  }));
}
const sideways = matchMedia('(max-height:520px) and (orientation:landscape)');
function layout() {
  const side = sideways.matches, w = innerWidth - (side ? 160 : 0), h = innerHeight - (side ? 0 : $('panel').offsetHeight);
  let sw, sh;
  if (w / h >= W / H) { sh = h; sw = h * W / H; } else { sw = w; sh = Math.max(w * H / W, Math.min(h, w * 1.5)); }
  $('stage').style.width = sw + 'px'; $('stage').style.height = sh + 'px';
  const gw = Math.min(W, Math.round(H * sw / sh));
  game.scale.setGameSize(gw, H); game.scale.refresh();
  if (window.scene) scene.cameras.main.setSize(gw, H).setBounds(0, 0, W, H);
}
// Musiken loopas mellan två punkter inuti filen, så mp3-formatets tystnad i kanterna aldrig hörs
let gain;
function music(vol, sec) {
  const ctx = scene.sound.context; if (!ctx) return;
  if (!gain) {
    const src = ctx.createBufferSource(); gain = ctx.createGain(); gain.gain.value = 0;
    src.buffer = scene.cache.audio.get('music'); src.loop = true;
    src.loopStart = META.loop[0]; src.loopEnd = META.loop[1];
    src.connect(gain).connect(scene.sound.destination || ctx.destination); src.start(0, META.loop[0]);
  }
  gain.gain.cancelScheduledValues(ctx.currentTime);
  gain.gain.setTargetAtTime(vol, ctx.currentTime, sec / 3);
}
$('play').onclick = async () => {
  $('title').hidden = true; state.started = true;
  const audio = scene.sound.context?.resume(); // före fullskärm, båda kräver själva trycket
  if (touch) await fullscreen(true);
  try { await audio; } catch {}
  music(.1, 2); state.busy = true; await wait(500); await scene.say('v_intro'); state.busy = false;
};
/* ---------- fullskärm och installation ---------- */
const touch = matchMedia('(pointer:coarse)').matches, installed = matchMedia('(display-mode:fullscreen),(display-mode:standalone)').matches;
const canFull = !!document.documentElement.requestFullscreen && document.fullscreenEnabled;
async function fullscreen(on) {
  try {
    if (!on) { if (document.fullscreenElement) await document.exitFullscreen(); return; }
    if (canFull && !document.fullscreenElement && !installed) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    await screen.orientation.lock('landscape'); // Android; iPhone saknar stöd och hamnar i catch
  } catch {}
}
$('full').hidden = !canFull || installed;
$('full').onclick = () => fullscreen(!document.fullscreenElement);
$('turn').hidden = !(touch && !canFull && innerHeight > innerWidth);
let prompt;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); prompt = e; $('install').hidden = false; });
addEventListener('appinstalled', () => { $('install').hidden = true; });
$('install').onclick = async () => { $('install').hidden = true; await prompt?.prompt(); };
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  const had = navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Ny version hämtad: ladda om, men aldrig mitt i ett spel
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !state.started) location.reload(); });
}
let muted = false;
$('mute').onclick = e => { muted = !muted; scene.sound.mute = muted; e.currentTarget.setAttribute('aria-pressed', muted); };
$('hint').onclick = () => { if (!state.busy) label(pick(R.hints).text); };
$('show').onclick = () => {
  const g = scene.marks.clear().setAlpha(1);
  for (const s of R.spots) {
    if (s.gone && state.flags[s.gone]) continue;
    const [x, y, w, h] = scene.rectOf(s);
    g.lineStyle(4, 0xfff0c0, .95).strokeRoundedRect(x, y, w, h, 10);
  }
  scene.tweens.add({ targets: g, alpha: 0, delay: 1100, duration: 500 });
};
$('again').onclick = () => {
  state.flags = {}; state.inv = []; drawInv(); $('end').hidden = true;
  scene.nomug.setVisible(false); scene.off.setVisible(true); scene.speed = 0; music(.1, 1.5);
  scene.place(scene.vera, R.start.x, R.start.y);
};

const game = new Phaser.Game({
  type: Phaser.AUTO, parent: 'stage', width: W, height: H, backgroundColor: '#140b10',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.NO_CENTER }, scene: Room, banner: false
});
window.game = game; window.state = state;
}
