// Tapered shapes drawn on the sprite grid: cloth, shots and sparks.
export type V = [number, number, number];
export const MATS = ['#000000', '#15121c', '#6a5a4c', '#d8cdb0', '#4a0d14', '#17545c', '#5ff2ff', '#05040a', '#c4142a'];
export class Limbs {
  data: Float32Array;
  n = 0;
  constructor(private cap = 400) {
    this.data = new Float32Array(cap * 12);
  }
  part(a: V, ra: number, b: V, rb: number, mat: number, rings = 0, glow = 0) {
    if (this.n < this.cap) this.data.set([...a, ra, ...b, rb, mat, (this.n * 0.618) % 1, rings, glow], this.n++ * 12);
  }
}
