// The web it plays. Two fans of strands cross at a slant, so what lies between them is never a square. Each strand hangs from a knot of its own flesh.
// It asks for three things, one after the other: to stand where no light falls; to shoot a knot through when it draws a whole fan and nothing is left dark; and to keep what he has cut, because its young come down the web and tie it together again. At the end both fans burn at once: what he kept open is where he can stand.
import type { Prey } from '../Horde';
const { sin, cos, min, max, hypot, atan2, exp, abs } = Math;
/** beat: of the music, in seconds. glow: how far the light of a strand reaches; burns: so much light hurts. high: no jump goes over it. climbs: beats before the first note. open: seconds it lies there afterwards. far, up: where it hangs. rim: how wide the web is. */
export const DANCE = {
  /** false takes the dance out of the game. */
  on: true,
  glow: 16.5,
  burns: 0.196,
  high: 90,
  hurts: 0.15,
  climbs: 4,
  beat: 0.6,
  open: 4.2,
  far: 150,
  up: 66,
  rim: 160,
};
/** hp: 3 or 4 shots of the rifle, one missile. r: how big it is for a shot. walks, ties: how fast its young come down a strand, and how many seconds they tie. */
export const KNOT = { hp: 3.4, r: 10, walks: 42, ties: 1.6 };
/** One strand, seen from the middle of the web: a point belongs to it at x cos a - z sin a = c. from: the side it comes from. k: where its knot hangs. */
export interface Ray {
  a: number;
  c: number;
  from: [number, number];
  k: [number, number];
  hp: number;
  flash: number;
  /** Seconds since it was cut, or null while it holds. */
  cut: number | null;
  /** 0..1: so far tied again. */
  tied: number;
}
/** The fans: where the strands of each come from, how many, how far apart they are in the middle. */
const FANS = [
  { x: -190, z: -570, n: 8, wide: 38 },
  { x: 470, z: -370, n: 8, wide: 38 },
];
export const EACH = 8;
export function weave(flip = 1): Ray[] {
  const o: Ray[] = [];
  for (const [f, F] of FANS.entries()) {
    const L = hypot(F.x, F.z),
      ux = -F.x / L,
      uz = -F.z / L;
    for (let i = 0; i < F.n; i++) {
      const w = (i - (F.n - 1) / 2) * F.wide + [1.5, -1, 0.5, 1.5, -1.5, 1, -1.5, 0][i],
        dx = ux * L - uz * w,
        dz = uz * L + ux * w,
        l = hypot(dx, dz),
        X = dx / l,
        Z = dz / l,
        along = [-102, -60][(i + f) % 2],
        half = Math.sqrt(max(0, (DANCE.rim - 16) ** 2 - w * w)),
        s = max(-half, along),
        kx = F.x + X * (L + s),
        kz = F.z + Z * (L + s),
        m = flip,
        a = atan2(X * m, Z);
      o.push({
        a,
        c: F.x * m * cos(a) - F.z * sin(a),
        from: [-X * m, -Z],
        k: [kx * m, kz],
        hp: KNOT.hp,
        flash: 0,
        cut: null,
        tied: 0,
      });
    }
  }
  return o;
}
/** at: the beat it snaps on. lead: beats before that it begins to tighten. rays: which; the second fan begins at EACH. net: all of a fan, so its knots lie open. young: so many of them come down when it has snapped. */
export interface Note {
  at: number;
  lead: number;
  rays: number[];
  net?: boolean;
  young?: number;
}
const A = (...q: number[]) => q,
  B = (...q: number[]) => q.map(i => i + EACH),
  ALL = [0, 1, 2, 3, 4, 5, 6, 7];
/** The first net closes alone; into the later ones a pattern still snaps, while he shoots. */
export const SCORE: Note[] = [
  { at: 0, lead: 3, rays: A(0, 3, 6) },
  { at: 3, lead: 3, rays: A(0, 1, 3, 4, 6, 7) },
  { at: 5, lead: 2, rays: A(1, 2, 4, 5, 7) },
  { at: 7, lead: 2, rays: B(0, 1, 3, 4, 6, 7) },
  { at: 9, lead: 2, rays: B(0, 2, 3, 5, 6) },
  { at: 14, lead: 5, rays: A(...ALL), net: true, young: 2 },
  { at: 16, lead: 2, rays: B(1, 2, 4, 5, 7) },
  { at: 18, lead: 2, rays: A(0, 2, 3, 5, 6) },
  { at: 20, lead: 2, rays: A(1, 2, 4, 5, 7) },
  { at: 23, lead: 5, rays: B(...ALL), net: true, young: 3 },
  { at: 25, lead: 2, rays: A(0, 1, 3, 4, 6, 7) },
  { at: 27, lead: 2, rays: B(0, 1, 3, 4, 6, 7) },
  { at: 30, lead: 2, rays: A(0, 2, 3, 5, 6) },
  { at: 33, lead: 6, rays: [...A(...ALL), ...B(...ALL)], net: true },
];
export const LAST = SCORE[SCORE.length - 1].at;
/** The web's edge sags between the threads that hold it. Under 0: inside. */
export const edge = (x: number, z: number) => hypot(x, z) * (1 + 0.11 * abs(cos(4 * atan2(z, x)))) - DANCE.rim;
export class Harp {
  rays: Ray[];
  beats = -DANCE.climbs;
  /** This snap has met him. */
  private met = false;
  private bitten = 0;
  constructor(
    public x: number,
    public z: number,
    flip = 1,
  ) {
    this.rays = weave(flip);
  }
  /** As it stands now, for who looks back at it later. */
  copy(): Harp {
    const o = Object.assign(Object.create(Harp.prototype), this) as Harp;
    o.rays = this.rays.map(r => ({ ...r }));
    return o;
  }
  /** How far a place is from a strand. */
  off(r: Ray, x: number, z: number) {
    return (x - this.x) * cos(r.a) - (z - this.z) * sin(r.a) - r.c;
  }
  /** How much light falls there when these snap. */
  light(rays: number[], x: number, z: number) {
    let q = 0;
    for (const i of rays) {
      const r = this.rays[i];
      if (r.cut === null) q += exp(-((this.off(r, x, z) / DANCE.glow) ** 2));
    }
    return q;
  }
  /** It burns there within so many beats, or now. */
  snaps(x: number, z: number, within = 0) {
    return SCORE.some(n => {
      const u = n.at - this.beats;
      return u <= within && -u * DANCE.beat < DANCE.hurts && this.light(n.rays, x, z) > DANCE.burns;
    });
  }
  /** Its knots lie open. */
  open(i: number) {
    return (
      this.rays[i].cut === null &&
      SCORE.some(n => !!n.net && this.beats < n.at && this.beats > n.at - n.lead && n.rays.includes(i))
    );
  }
  /** Where a knot is. */
  knot(i: number): [number, number] {
    const r = this.rays[i];
    return [this.x + r.k[0], this.z + r.k[1]];
  }
  /** What his shots can cut now. */
  get targets(): [number, number, number][] {
    return this.rays.flatMap((_, i) => (this.open(i) ? [[...this.knot(i), KNOT.r] as [number, number, number]] : []));
  }
  /** Returns true if it is cut. */
  harm(i: number, n: number) {
    const r = this.rays[i];
    if (!this.open(i)) return false;
    r.hp -= n;
    r.flash = max(r.flash, 0.5);
    if (r.hp > 0) return false;
    r.cut = 0;
    r.tied = 0;
    return true;
  }
  /** For each strand how tight it is, 0..1, and how hard it burns; 1 there hurts. */
  get keys(): [number, number][] {
    const o = this.rays.map((): [number, number] => [0, 0]);
    for (const n of SCORE) {
      const u = n.at - this.beats;
      if (u > n.lead || u < -0.9) continue;
      for (const i of n.rays) {
        const q = o[i];
        if (this.rays[i].cut !== null) continue;
        if (u > 0) q[0] = max(q[0], 1 - u / n.lead);
        else {
          const t = -u * DANCE.beat;
          q[1] = max(q[1], t < DANCE.hurts ? 1 : 0.3 * max(0, 1 - (t - DANCE.hurts) / 0.16));
        }
      }
    }
    return o;
  }
  /** For the eye: four numbers a strand. a, c, tight (under 0 it is cut, and hangs the slacker the further), burning. */
  get lines() {
    return this.keys.flatMap(([k, hit], i) => {
      const r = this.rays[i];
      return [r.a, r.c, r.cut !== null ? -max(0.02, min(1, r.cut / 0.7)) * (1 - 0.9 * r.tied) : k, hit];
    });
  }
  /** x, z, how open, how hurt it just was. */
  get knots() {
    return this.rays.flatMap((r, i) => {
      const n = SCORE.find(n => n.net && n.rays.includes(i) && this.beats > n.at - n.lead && this.beats < n.at);
      return [...this.knot(i), r.cut !== null ? -1 : n ? min(1, (this.beats - n.at + n.lead) / 0.7) : 0, r.flash];
    });
  }
  /** b: the beat it is now. Tells what happened, and where its young come down. */
  step(
    dt: number,
    b: number,
    p: Prey,
    say: (kind: string, x: number, z: number, level?: number) => void,
    young: (ray: number, x: number, z: number) => void,
  ) {
    const was = this.beats;
    this.beats = b;
    this.bitten -= dt;
    for (const r of this.rays) {
      r.flash = max(0, r.flash - dt * 5);
      if (r.cut !== null) r.cut += dt;
    }
    for (const n of SCORE) {
      if (was < n.at - n.lead && b >= n.at - n.lead)
        say(n.net ? 'harpNet' : 'harpTighten', p.x, p.z, min(1, 0.5 + 0.06 * n.rays.length));
      if (was < n.at && b >= n.at) {
        say('harpSnap', p.x, p.z, min(1, 0.6 + 0.05 * n.rays.length));
        if (n.net) say('harpBlaze', p.x, p.z);
        this.met = false;
        for (const r of this.rays) if (r.cut === null) r.hp = KNOT.hp;
        // The ones he cut first are tied first.
        if (n.young)
          for (const [i, r] of [...this.rays.entries()]
            .filter(q => q[1].cut !== null)
            .sort((q, w) => w[1].cut! - q[1].cut!)
            .slice(0, n.young)) {
            const s = DANCE.rim * 0.86,
              B = r.k[0] * -r.from[0] + r.k[1] * -r.from[1],
              far = hypot(...r.k),
              t = B + Math.sqrt(max(0, B * B - far * far + s * s));
            young(i, this.x + r.k[0] + r.from[0] * t, this.z + r.k[1] + r.from[1] * t);
          }
      }
    }
    if (p.dead || p.up >= DANCE.high) return;
    if (!this.met && this.snaps(p.x, p.z)) this.met = p.blow(p.x, p.z, 'A strand it plays');
    if (b > -1 && this.bitten <= 0 && edge(p.x - this.x, p.z - this.z) > 0 && p.blow(p.x, p.z, 'The edge of its web'))
      this.bitten = 0.9;
  }
  /** One of its young is at work on a strand. True when it is whole again. */
  tie(i: number, dt: number) {
    const r = this.rays[i];
    if (r.cut === null) return true;
    r.tied += dt / KNOT.ties;
    if (r.tied < 1) return false;
    r.cut = null;
    r.tied = 0;
    r.hp = KNOT.hp;
    return true;
  }
}
