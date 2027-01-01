// What he carries, what enemies leave behind, and the nuke. Every zone owns one and calls step after its own rules. No drawing, no clock; chance comes from a seed.
import { DEATH, DROPS, GUNS, NUKE, THUD, RAIN, WEAPONS, type Gun, hasten } from './weapons';
import type { Event } from './combat';
import type { Hero, Keys } from './player/Hero';
export type Thing = Gun | 'nuke';
/** Something lying there for him. */
export interface Drop {
  what: Thing;
  x: number;
  y: number;
  vy: number;
  t: number;
  /** left behind by him */
  left?: boolean;
  /** waits for him, however long it takes */
  stays?: boolean;
}
export interface Loadout {
  weapons: [Gun, Gun | null];
  nukes: number;
}
/** What the zone lends it. */
export interface Field {
  hero: Hero;
  events: Event[];
  floor(x: number, y: number): number;
  /** Do enemies leave anything here? Not in a boss fight. */
  drops: boolean;
  /** A horde: see RAIN. */
  rain?: boolean;
  /** Is he playing now, and not in a cinematic? */
  live: boolean;
  /** Hurts everything small within r of a point by that much, except what a shot struck itself. */
  blast(x: number, y: number, r: number, harm: number): void;
  /** A nuke lands: small things, things in the air, and the boss. */
  nuke(): void;
}
export class Arsenal {
  drops: Drop[] = [];
  nukes = NUKE.start;
  /** Seconds since he set one off, or null. */
  bomb: number | null = null;
  /** Where its ring starts: his chest as it lands. */
  at: [number, number] = [0, 0];
  bursts: { x: number; y: number; t: number }[] = [];
  /** How hard the newest burst jolts the picture. */
  thud = THUD.first;
  private rings = 0;
  private glint = 0;
  /** Whether a hit throws sparks and leaves its mark. Flames strike thirty times a second: one in three does, or the sparks would hide what they burn. */
  sparks() {
    if (this.hero.weapons[this.hero.hand]?.id !== 'flame') return true;
    if (this.glint > 0) return false;
    this.glint = 0.09;
    return true;
  }
  /** Counts up whenever what he holds changes. */
  news = 0;
  /** Admin mode: they never run out. */
  endless = false;
  /** Seconds for which what he holds still fires faster. */
  hot = 0;
  private luck = DROPS.chance;
  private pause = 1;
  private s: number;
  private was: Keys = {};
  private quiet: Record<string, number> = {};
  /** How long each gun has been firing without a pause, 0..1. */
  private burst: Record<string, number> = {};
  private shots = 0;
  constructor(
    private hero: Hero,
    seed = 1,
  ) {
    this.s = seed >>> 0 || 1;
  }
  /** 0..1, from the seed. */
  private chance() {
    let t = (this.s = (this.s + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  has(w: Thing) {
    return this.hero.weapons.some(q => q?.id === w);
  }
  /** Which hand would let go of its weapon: the empty one, else the one that fired last. */
  get hand(): 0 | 1 {
    return !this.hero.weapons[1] ? 1 : this.hero.hand ? 1 : 0;
  }
  /** The weapon he stands at and could change for one of his. */
  get near(): Drop | null {
    const h = this.hero;
    if (h.state === 'dead') return null;
    let best: Drop | null = null,
      d = DROPS.reach + 5;
    for (const q of this.drops) {
      const v = Math.abs(q.x - h.x);
      if (q.what !== 'nuke' && !this.has(q.what) && v < d && Math.abs(q.y - h.y) < 40) {
        best = q;
        d = v;
      }
    }
    return best;
  }
  give(hand: 0 | 1, w: Gun | null) {
    const g = this.hero.weapons;
    if (hand) g[1] = w && WEAPONS[w];
    else if (w) g[0] = WEAPONS[w];
    if (!g[1]) this.hero.hand = 0;
    this.news++;
  }
  save(): Loadout {
    const [a, b] = this.hero.weapons;
    return { weapons: [a.id, b?.id ?? null], nukes: this.nukes };
  }
  load(l: Loadout) {
    this.give(0, l.weapons[0]);
    this.give(1, l.weapons[1]);
    this.nukes = l.nukes;
  }
  /** What he holds, as quick as it is now. */
  private heat() {
    const g = this.hero.weapons,
      k = this.hot > 0 ? RAIN.gap : 1,
      q = (w: Gun) => (k < 1 ? hasten(WEAPONS[w], k) : WEAPONS[w]);
    g[0] = q(g[0].id);
    if (g[1]) g[1] = q(g[1].id);
  }
  /** He died. */
  lose() {
    this.hot = 0;
    if (DEATH.weapons) {
      this.give(0, 'rifle');
      this.give(1, null);
    }
    this.nukes = Math.max(this.nukes, DEATH.nukes);
    this.clear();
  }
  /** Another place: nothing that lay here is there. */
  clear() {
    this.drops = [];
    this.bursts = [];
    this.bomb = null;
  }
  /** One goes off without him, whether he has any or not. */
  force(events: Event[]) {
    const h = this.hero;
    if (this.bomb !== null || h.state === 'dead') return;
    this.nukes = Math.max(0, this.nukes - 1);
    this.news++;
    this.bomb = 0;
    h.ward = Math.max(h.ward, NUKE.draw + NUKE.ward);
    events.push({ kind: 'nukeDraw', x: h.x, y: h.y });
  }
  leave(what: Thing, x: number, y: number, left = false, stays = false) {
    if (this.drops.length >= DROPS.most)
      this.drops.splice(
        Math.max(
          0,
          this.drops.findIndex(d => !d.stays),
        ),
        1,
      );
    this.drops.push({ what, x, y, vy: 130, t: 0, left, stays });
  }
  /** Before a boss: one weapon that he doesn't hold lies there and waits. Dying takes his weapons, and the fight should not be twice as long for it. */
  lay(x: number, y: number) {
    const guns = GUNS.filter(w => w !== 'rifle' && !this.has(w));
    this.drops.push({ what: guns[Math.floor(this.chance() * guns.length)], x, y, vy: 0, t: 0, stays: true });
  }
  private fell(x: number, y: number, rain = false) {
    if (rain) {
      if (this.pause > 0 || this.drops.filter(d => !d.left).length > 2) return;
      if (this.chance() > this.luck) {
        this.luck += RAIN.more;
        return;
      }
      this.luck = RAIN.chance;
      this.pause = RAIN.pause;
      const guns = GUNS.filter(w => w !== 'rifle' && !this.drops.some(d => d.what === w));
      this.leave(
        this.chance() < RAIN.nuke && this.nukes < NUKE.most ? 'nuke' : guns[Math.floor(this.chance() * guns.length)],
        x,
        y,
      );
      return true;
    }
    if (this.pause > 0 || this.drops.filter(d => !d.left).length > 1) return;
    if (this.chance() > this.luck) {
      this.luck += DROPS.more;
      return;
    }
    this.luck = DROPS.chance;
    this.pause = DROPS.pause;
    const lie = (w: Thing) => this.has(w) || this.drops.some(d => d.what === w),
      guns = GUNS.filter(w => !lie(w));
    this.leave(
      (this.chance() < DROPS.nuke && this.nukes < NUKE.most) || !guns.length
        ? 'nuke'
        : guns[Math.floor(this.chance() * guns.length)],
      x,
      y,
    );
    return true;
  }
  step(dt: number, keys: Keys, f: Field) {
    this.hero.duel = !f.drops;
    const h = this.hero,
      tap = (k: 'swap' | 'nuke') => !!keys[k] && !this.was[k],
      say = (kind: string, x = h.x, y = h.y) => f.events.push({ kind, x, y }),
      swap = tap('swap'),
      nuke = tap('nuke'),
      alive = h.state !== 'dead';
    this.was = { swap: keys.swap, nuke: keys.nuke };
    this.pause -= dt;
    this.rings -= dt;
    this.glint -= dt;
    if (this.hot > 0 && (this.hot = f.drops ? Math.max(0, this.hot - dt) : 0) === 0) this.heat();
    if (this.endless) this.nukes = NUKE.most;
    for (const k in this.quiet) this.quiet[k] -= dt;
    for (const k in this.burst) this.burst[k] = Math.max(0, this.burst[k] - dt * 0.85);
    for (const q of h.fired)
      if (!(this.quiet[q.gun.sound] > 0)) {
        const { sound, hush, gap } = q.gun;
        if (hush) {
          const b = this.burst[sound] ?? 0;
          f.events.push({
            kind: sound,
            x: h.x,
            y: h.y,
            level: (1 - (1 - hush) * b) * [1, 0.84, 0.94, 0.8, 0.9][this.shots++ % 5],
          });
          this.burst[sound] = Math.min(1, b + gap * 1.7);
        } else say(sound);
        this.quiet[q.gun.sound] = q.gun.every ?? 0.02;
      }
    if (f.drops && alive)
      for (const e of [...f.events])
        if (e.kind === 'enemyDie' && this.fell(e.x, e.y, f.rain)) say('weaponDrop', e.x, e.y);
    // Missiles that struck something burst there, and hurt what stands beside it.
    for (const s of h.shots)
      if (s.dead && s.gun?.blast && !s.burst) {
        s.burst = true;
        const [r, harm] = s.gun.blast;
        this.bursts.push({ x: s.x, y: s.y, t: 0 });
        this.thud = this.rings > 0 ? THUD.next : THUD.first;
        this.rings = THUD.rings;
        say('rocketBoom', s.x, s.y);
        f.blast(s.x, s.y, r, harm * h.might);
      } else if (s.dead && s.gun?.turn && !s.burst) {
        s.burst = true;
        say('seekerHit', s.x, s.y);
      }
    for (const b of this.bursts) b.t += dt;
    this.bursts = this.bursts.filter(b => b.t < 0.32);
    for (const d of this.drops) {
      // Over a pit it floats, and drifts to where he can get it.
      d.t += dt;
      const under = f.floor(d.x, d.y + 3);
      if (under === -Infinity && d.y < 14 && d.vy <= 0) {
        d.vy = 0;
        d.y += (12 - d.y) * Math.min(1, dt * 4);
        d.x += Math.sign(h.x - d.x) * 45 * dt;
      } else {
        d.vy = Math.max(-260, d.vy - 480 * dt);
        d.y += d.vy * dt;
        if (d.vy < 0 && d.y <= under) {
          d.y = under;
          d.vy = 0;
        }
      }
    }
    this.drops = this.drops.filter(d => d.stays || d.t < DROPS.lies);
    if (alive)
      for (const d of [...this.drops])
        if (d.t > 0.35 && Math.abs(d.x - h.x) < DROPS.reach && Math.abs(d.y - h.y) < 34) {
          if (d.what === 'nuke') {
            if (this.nukes >= NUKE.most) continue;
            this.nukes++;
            say('nukeTake');
          } else if (f.rain && !d.left) {
            if (!this.has(d.what)) this.give(1, d.what);
            this.hot = RAIN.hot;
            this.heat();
            say('weaponTake');
          } else if (h.weapons[1] || this.has(d.what)) continue;
          else {
            this.give(1, d.what);
            say('weaponTake');
          }
          this.drops.splice(this.drops.indexOf(d), 1);
          this.news++;
        }
    const q = swap ? this.near : null;
    if (q) {
      const hand = this.hand,
        old = h.weapons[hand];
      this.drops.splice(this.drops.indexOf(q), 1);
      this.give(hand, q.what as Gun);
      if (old) this.leave(old.id, q.x, q.y + 4, true, q.stays);
      say('weaponTake');
    }
    if (nuke && alive && f.live && this.bomb === null) {
      if (this.nukes > 0) {
        this.nukes--;
        this.news++;
        this.bomb = 0;
        h.ward = Math.max(h.ward, NUKE.draw + NUKE.ward);
        say('nukeDraw');
      } else say('dry');
    }
    if (this.bomb !== null) {
      const t = this.bomb,
        heard = NUKE.draw - NUKE.weight;
      this.bomb += dt;
      if (t < heard && this.bomb >= heard) say('nuke');
      if (t < NUKE.draw && this.bomb >= NUKE.draw) {
        this.at = [h.x, h.y + 24];
        say('nukeLand');
        f.nuke();
      }
      if (this.bomb > NUKE.draw + NUKE.lasts) this.bomb = null;
    }
  }
}
