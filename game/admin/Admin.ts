// Admin mode, for testing. F2 turns it on and off; nothing on the page mentions it. It is off on every visit, and off means the game as designed.
// Hits are counted all the time, so a report is also worth something for a fair run.
import './admin.css';
import type { Stage } from '../../engine/core/Stage';
import { LEVELS } from '../combat';
import type { Cheats } from './cheats';
import { dangers, open, weak, type Point, type World } from './shapes';
import { GUNS, WEAPONS, type Gun } from '../weapons';
import { SPOTS, ZONES, type Spot } from './spots';
export interface Host {
  view: HTMLElement;
  stage: () => Stage | null;
  world: () => World | undefined;
  jump: (to: Spot) => void;
}
interface Hit {
  what: string;
  where: string;
  at: number;
  x: number;
  y: number;
  t: number;
  free: boolean;
}
const POWER = [1, 5, 25],
  SLOW = [1, 0.5, 0.25, 0.1],
  KEY = 'diabolical-admin';
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export class Admin {
  on = false;
  /** The runs read this one object. */
  readonly cheats: Cheats = {
    immune: false,
    power: 1,
    breath: false,
    struck: (what, x, y) => this.struck(what, x, y),
  };
  // What F2 switches on: the user's own last choice, at first immune and five times the damage.
  /** Nukes never run out. */
  nukes = false;
  private want = { immune: true, power: 5, breath: false, boxes: false, torn: false };
  private slow = 1;
  private bare = false;
  private hits: Hit[] = [];
  private flash = 0;
  private gaps: number[] = [];
  private last = 0;
  private drawn = 0;
  private total = 0;
  private worst = 0;
  private stutters = 0;
  private quietUntil = 0;
  private shown = 0;
  private panel = document.createElement('div');
  private tag = document.createElement('div');
  private canvas = document.createElement('canvas');
  private pen = this.canvas.getContext('2d')!;
  private buttons: Record<string, HTMLButtonElement> = {};
  private info = document.createElement('p');
  private list = document.createElement('p');
  private text = document.createElement('textarea');
  constructor(private host: Host) {
    try {
      Object.assign(this.want, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
    } catch {
      /* optional */
    }
    if (!POWER.includes(this.want.power)) this.want.power = 5;
    this.canvas.className = 'admin-over';
    this.panel.className = 'admin';
    this.panel.setAttribute('role', 'group');
    this.panel.setAttribute('aria-label', 'Admin mode');
    this.tag.className = 'admin-tag';
    this.tag.textContent = 'Admin';
    this.panel.hidden = this.tag.hidden = this.canvas.hidden = this.text.hidden = true;
    this.text.readOnly = true;
    this.text.setAttribute('aria-label', 'Report');
    const button = (id: string, act: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.onclick = () => {
        b.blur();
        act();
      };
      this.buttons[id] = b;
      this.panel.append(b);
    };
    this.panel.append(this.info, this.list);
    for (const [id, act] of Object.entries(this.acts)) button(id, act);
    const pick = document.createElement('select');
    pick.setAttribute('aria-label', 'Jump to');
    pick.append(new Option('Jump to...', ''));
    for (const zone of ZONES.keys()) {
      const g = document.createElement('optgroup');
      g.label = ZONES[zone];
      SPOTS.forEach((s, i) => {
        if (s.zone === zone) g.append(new Option(s.name, String(i)));
      });
      pick.append(g);
    }
    pick.onchange = () => {
      const s = SPOTS[+pick.value];
      pick.value = '';
      pick.blur();
      if (s) this.go(s);
    };
    this.panel.append(pick);
    // Any weapon in either hand, and nukes without end.
    for (const hand of [0, 1] as const) {
      const arm = document.createElement('select');
      arm.setAttribute('aria-label', hand ? 'Second weapon' : 'First weapon');
      arm.append(new Option(hand ? 'Right button...' : 'Left button...', ''));
      for (const g of GUNS) arm.append(new Option(WEAPONS[g].name, g));
      if (hand) arm.append(new Option('Empty hand', 'none'));
      arm.onchange = () => {
        const g = arm.value;
        arm.value = '';
        arm.blur();
        if (g) host.world()?.kit.give(hand, g === 'none' ? null : (g as Gun));
      };
      this.panel.append(arm);
    }
    const bombs = document.createElement('button');
    bombs.type = 'button';
    bombs.textContent = 'G  Endless nukes';
    bombs.setAttribute('aria-pressed', 'false');
    bombs.onclick = () => {
      bombs.blur();
      this.nukes = !this.nukes;
      bombs.classList.toggle('on', this.nukes);
      bombs.setAttribute('aria-pressed', String(this.nukes));
    };
    this.panel.append(bombs, this.text);
    host.view.querySelector('canvas')!.after(this.canvas);
    host.view.append(this.panel, this.tag);
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'F2') {
        e.preventDefault();
        if (!e.repeat) this.toggle();
        return;
      }
      if (!this.on || (e.target as HTMLElement).closest?.('textarea,select')) return;
      const digit = /^Digit(\d)$/.exec(e.code)?.[1],
        id = digit && Object.keys(this.acts)[(+digit + 9) % 10];
      if (id && (!e.repeat || id === 'step')) {
        e.preventDefault();
        this.acts[id]();
      }
    });
  }
  // In the order of the number keys.
  private acts: Record<string, () => void> = {
    immune: () => {
      this.want.immune = !this.want.immune;
      this.set();
    },
    power: () => {
      this.want.power = POWER[(POWER.indexOf(this.want.power) + 1) % POWER.length];
      this.set();
    },
    breath: () => {
      this.want.breath = !this.want.breath;
      this.set();
    },
    boxes: () => {
      this.want.boxes = !this.want.boxes;
      this.set();
    },
    slow: () => {
      this.slow = SLOW[(SLOW.indexOf(this.slow) + 1) % SLOW.length];
      this.set();
    },
    freeze: () => {
      const s = this.host.stage();
      if (s) s.frozen = !s.frozen;
      this.set();
    },
    step: () => {
      const s = this.host.stage();
      if (s) {
        s.frozen = true;
        s.nudge = 1;
      }
      this.set();
    },
    report: () => void this.copy(),
    hide: () => {
      this.bare = !this.bare;
      this.set();
    },
    torn: () => {
      this.want.torn = !this.want.torn;
      this.set();
    },
  };
  toggle() {
    this.on = !this.on;
    if (this.on) this.bare = false;
    else {
      this.slow = 1;
      this.text.hidden = true;
      const s = this.host.stage();
      if (s) s.frozen = false;
    }
    this.set();
  }
  /** The music keeps its own pace, so a slowed fight must not wait for it. */
  get slowed() {
    return this.on && this.slow !== 1;
  }
  private set() {
    const { on, want, cheats: c } = this,
      s = this.host.stage();
    c.immune = on && want.immune;
    c.power = on ? want.power : 1;
    c.breath = on && want.breath;
    c.torn = on && want.torn;
    if (s) s.look.speed = this.slow;
    try {
      localStorage.setItem(KEY, JSON.stringify(want));
    } catch {
      /* optional */
    }
    const label = (id: string, text: string, down: boolean) => {
      const b = this.buttons[id],
        n = (Object.keys(this.acts).indexOf(id) + 1) % 10;
      b.textContent = `${n}  ${text}`;
      b.classList.toggle('on', down);
      if (id !== 'step' && id !== 'report' && id !== 'hide') b.setAttribute('aria-pressed', String(down));
    };
    label('immune', want.immune ? 'Immune' : 'Can be hurt', want.immune);
    label('power', `Damage x${want.power}`, want.power > 1);
    label('breath', 'Endless stamina', want.breath);
    label('boxes', 'Hitboxes', want.boxes);
    label('slow', this.slow === 1 ? 'Full speed' : `Speed ${this.slow * 100}%`, this.slow !== 1);
    label('freeze', 'Freeze', !!s?.frozen);
    label('step', 'One step', false);
    label('report', 'Copy report', false);
    label('hide', 'Hide panel', false);
    label('torn', 'Shoot him apart', want.torn);
    this.shown = 0;
    this.reveal();
  }
  private reveal() {
    const go = this.on && !!this.host.stage() && !!this.host.world();
    this.panel.hidden = !go || this.bare;
    this.tag.hidden = !go || !this.bare;
    this.canvas.hidden = !go;
  }
  private go(s: Spot) {
    this.rest();
    this.host.jump(s);
    this.set();
  }
  /** Loading is no stutter. */
  private rest() {
    this.quietUntil = performance.now() + 2500;
    this.last = 0;
    this.gaps = [];
  }
  private where(w: World) {
    const at = Math.round(w.hero.x),
      b = w.boss;
    if ('f' in w) return `the shaft, ${w.f.leg + 1}, ${w.f.t.toFixed(1)} s`;
    if ('horde' in w)
      return b
        ? `${b.name.replace('The', 'the')}, ${b.phase}`
        : `under the cloth, ${w.horde.part + 1}, ${w.horde.foes.length} of them`;
    if ('gaze' in w) return b ? `${b.name.replace('The', 'the')}, ${b.phase}` : `the unseen, at ${at}`;
    return 'climb' in w
      ? w.scene === 'climb'
        ? `the climb, ${w.climb.part}, at ${at}`
        : w.scene === 'crown'
          ? `the head, ${b?.phase}`
          : w.scene === 'fall'
            ? `the fall, ${w.fall!.t.toFixed(1)} s down`
            : w.scene === 'chest'
              ? `the heart, ${b?.phase}`
              : w.scene
      : w.scene === 'road'
        ? `the road at ${at}`
        : b
          ? `the Saint, ${b.phase}`
          : w.scene;
  }
  private struck(what: string, x: number, y: number) {
    const w = this.host.world();
    if (!w) return;
    this.flash = 1;
    this.hits.push({ what, where: this.where(w), at: w.seconds, x, y, t: performance.now(), free: this.cheats.immune });
    if (this.hits.length > 500) this.hits.shift();
    this.shown = 0;
  }
  private tally() {
    const n = new Map<string, number>();
    for (const h of this.hits) n.set(h.what, (n.get(h.what) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  }
  private get fps() {
    const g = this.gaps;
    return g.length ? (1000 * g.length) / g.reduce((a, b) => a + b, 0) : 0;
  }

  /** Once per drawn frame. */
  draw() {
    const now = performance.now(),
      gap = now - this.last;
    if (this.last && gap < 1000 && now > this.quietUntil) {
      this.gaps.push(gap);
      if (this.gaps.length > 300) this.gaps.shift();
      this.drawn++;
      this.total += gap;
      this.worst = Math.max(this.worst, gap);
      if (gap > 50) this.stutters++;
    }
    this.last = now;
    if (!this.on) return;
    const w = this.host.world(),
      s = this.host.stage();
    if (!w || !s) return;
    if (this.canvas.hidden) this.reveal();
    if (now - this.shown > 250) {
      this.shown = now;
      this.info.textContent = this.gaps.length
        ? `${Math.round(this.fps)} fps, worst ${Math.round(Math.max(...this.gaps))} ms, detail ${Math.round(s.quality * 100)}%`
        : 'Measuring speed';
      const t = this.tally();
      this.list.textContent = t.length
        ? `Hit ${this.hits.length}: ${t
            .slice(0, 5)
            .map(([k, n]) => `${k} ${n}`)
            .join(', ')}`
        : 'Not hit yet';
    }
    this.over(w, s, now, gap);
  }
  private over(w: World, s: Stage, now: number, gap: number) {
    const c = this.canvas,
      p = this.pen,
      W = c.clientWidth,
      H = c.clientHeight,
      d = Math.min(devicePixelRatio || 1, 2);
    if (!W || !H) return;
    if (c.width !== Math.round(W * d) || c.height !== Math.round(H * d)) {
      c.width = Math.round(W * d);
      c.height = Math.round(H * d);
    }
    p.setTransform(d, 0, 0, d, 0, 0);
    p.clearRect(0, 0, W, H);
    /* Seen from above, the shapes lie on the field. */ let flat = this.want.boxes && 'horde' in w ? w : null;
    const [cx, cy, hw, hh] = s.renderer.view,
      on = (x: number, y: number): Point => {
        const [X, Y] = flat ? flat.lay(x, y) : w.place(x, y);
        return [(((X - cx) / hw + 1) * W) / 2, ((1 - (Y - cy) / hh) * H) / 2];
      },
      unit = Math.max(12, H / 40);
    // Straight edges bend with the road, so they are drawn in short pieces.
    const area = (q: Point[]) =>
        q.forEach(([x, y], i) => {
          const [X, Y] = q[(i + 1) % q.length],
            n = Math.max(1, Math.ceil(Math.hypot(X - x, Y - y) / 40));
          for (let j = 0; j < n; j++) {
            const a = on(x + ((X - x) * j) / n, y + ((Y - y) * j) / n);
            i || j ? p.lineTo(...a) : p.moveTo(...a);
          }
        }),
      round = (x: number, y: number, r: number) => {
        for (let i = 0; i < 40; i++) {
          const a = (i / 20) * Math.PI,
            q = on(x + Math.cos(a) * r, y + Math.sin(a) * r);
          i ? p.lineTo(...q) : p.moveTo(...q);
        }
        p.closePath();
      };
    const name = (t: string, x: number, y: number, colour: string) => {
      p.font = `600 ${unit}px Georgia, serif`;
      p.textAlign = 'center';
      p.lineWidth = 4;
      p.strokeStyle = '#000';
      p.strokeText(t, x, y);
      p.fillStyle = colour;
      p.fillText(t, x, y);
    };
    if (this.want.boxes) {
      p.lineWidth = 2;
      const told = new Set<string>();
      for (const q of dangers(w)) {
        const hue = q.by === 'body' ? '#ff3b4e' : '#ffb03b';
        p.beginPath();
        if (q.outside) p.rect(0, 0, W, H);
        if (q.circle) {
          round(...q.circle);
          if (q.hole) round(q.circle[0], q.circle[1], q.hole);
        } else {
          area(q.area!);
          p.closePath();
        }
        p.globalAlpha = q.coming ? 0.1 : 0.3;
        p.fillStyle = hue;
        p.fill('evenodd');
        p.globalAlpha = 1;
        p.setLineDash(q.coming ? [5, 5] : []);
        p.strokeStyle = hue;
        p.stroke();
        if (!told.has(q.name)) {
          const a = q.circle
            ? on(q.circle[0], q.circle[1] + q.circle[2])
            : on(q.area!.reduce((n, v) => n + v[0], 0) / q.area!.length, Math.max(...q.area!.map(v => v[1])));
          if (a[0] > 0 && a[0] < W) {
            told.add(q.name);
            p.setLineDash([]);
            name(q.name, a[0], Math.max(unit * 1.5, a[1] - 5), hue);
          }
          p.lineWidth = 2;
        }
      }
      p.setLineDash([]);
      p.strokeStyle = '#7dff8a';
      for (const q of weak(w)) {
        p.beginPath();
        round(...q);
        p.stroke();
      }
      for (const q of open(w)) {
        p.beginPath();
        area(q);
        p.closePath();
        p.stroke();
      }
      const h = w.hero,
        [x, y, a, b] = h.box,
        above = !!flat;
      flat = null;
      if (y > -1e4 && !above) {
        p.strokeStyle = h.safe > 0 ? '#ffffff88' : '#ffffff';
        p.beginPath();
        area([
          [x - a, y - b],
          [x + a, y - b],
          [x + a, y + b],
          [x - a, y + b],
        ]);
        p.closePath();
        p.stroke();
      }
      const f = above ? on(0, 0) : on(h.x, h.y);
      p.fillStyle = h.immune ? '#59e6ff' : '#ffb03b';
      p.beginPath();
      p.arc(f[0], f[1], 4, 0, 7);
      p.fill();
    }
    // The hit itself: the edge of the picture turns red, and the name of what did it rises from him.
    if (this.flash > 0) {
      p.globalAlpha = this.flash;
      p.strokeStyle = '#ff2338';
      p.lineWidth = unit * 1.4;
      p.strokeRect(0, 0, W, H);
      p.globalAlpha = 1;
      this.flash = Math.max(0, this.flash - Math.min(gap, 100) / 600);
    }
    const recent = this.hits.filter(h => now - h.t < 1600).slice(-3),
      n = new Map(this.tally());
    recent.forEach((h, i) => {
      const u = (now - h.t) / 1600,
        a = on(w.hero.x, w.hero.y);
      p.globalAlpha = Math.min(1, (1 - u) * 3);
      name(
        `${h.free ? 'HIT' : 'HURT'}: ${h.what} (${n.get(h.what)})`,
        Math.max(150, Math.min(W - 150, a[0])),
        Math.max(unit * 2, a[1] - H * 0.24 - u * 30 - (recent.length - 1 - i) * unit * 1.4),
        '#ff5a68',
      );
      p.globalAlpha = 1;
    });
  }

  report(): string {
    const w = this.host.world(),
      s = this.host.stage();
    if (!w || !s) return 'Nothing is running yet.';
    const gl = s.renderer.gl,
      x = gl.getExtension('WEBGL_debug_renderer_info'),
      c = this.cheats,
      h = w.hero,
      build = document.querySelector<HTMLScriptElement>('script[type=module][src]')?.src.split('/').pop() ?? 'unknown';
    return [
      'DIABOLICAL test report',
      `Where: ${this.where(w)} (x ${Math.round(h.x)}, y ${Math.round(h.y)}), ${LEVELS[w.level].name}, ${clock(w.seconds)} played, ${w.deaths} deaths, ${w.health} of ${w.max} hits left`,
      `Admin: ${this.on ? `on, ${c.immune ? 'immune' : 'can be hurt'}, damage x${c.power}${c.breath ? ', endless stamina' : ''}${c.torn ? ', shoot him apart' : ''}${this.slow !== 1 ? `, speed ${this.slow * 100}%` : ''}` : 'off'}`,
      w.boss ? `Boss: ${w.boss.name}, ${w.boss.phase}, ${Math.round(Math.max(0, w.boss.share) * 100)}% left` : '',
      `Speed: ${Math.round(this.fps)} fps now, ${this.total ? Math.round((1000 * this.drawn) / this.total) : 0} on average, worst frame ${Math.round(this.worst)} ms, ${this.stutters} stutters over 50 ms`,
      `Picture: ${s.renderer.canvas.width} x ${s.renderer.canvas.height}, detail ${Math.round(s.quality * 100)}%${s.light ? ', light mode' : ''}, ${x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown graphics card'}`,
      `Hits: ${this.hits.length}${
        this.hits.length
          ? ` (${this.tally()
              .map(([k, n]) => `${k} ${n}`)
              .join(', ')})`
          : ''
      }`,
      ...this.hits.slice(-12).map(q => `  ${clock(q.at)} ${q.what}, ${q.where}${q.free ? '' : ', cost health'}`),
      `Build: ${build}`,
    ]
      .filter(Boolean)
      .join('\n');
  }
  private async copy() {
    const t = this.report(),
      b = this.buttons.report;
    let ok = true;
    try {
      await navigator.clipboard.writeText(t);
    } catch {
      this.text.hidden = false;
      this.text.value = t;
      this.text.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      if (ok) {
        this.text.hidden = true;
        this.text.blur();
      }
    }
    b.textContent = ok ? '8  Copied' : '8  Copy it from below';
    setTimeout(() => this.set(), 1800);
  }
}
