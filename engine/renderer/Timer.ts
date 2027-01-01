// Measures how long the graphics card spends on each group of passes, where the browser allows it.
import type { GL } from './gl';
export class Timer {
  /** Smoothed milliseconds per group. Empty when the browser hides timings. */
  ms: Record<string, number> = {};
  on = false;
  readonly available: boolean;
  private ext: any;
  private open: string | null = null;
  private waiting: { name: string; q: WebGLQuery }[] = [];
  constructor(private gl: GL) {
    this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    this.available = !!this.ext;
  }
  begin(name: string) {
    this.end();
    if (!this.on || !this.ext || this.waiting.length > 60) return;
    const q = this.gl.createQuery();
    if (!q) return;
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q);
    this.waiting.push({ name, q });
    this.open = name;
  }
  end() {
    if (this.open) {
      this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
      this.open = null;
    }
    this.collect();
  }
  private collect() {
    const { gl } = this,
      bad = this.waiting.length && gl.getParameter(this.ext.GPU_DISJOINT_EXT);
    while (this.waiting.length > (this.open ? 1 : 0)) {
      const { name, q } = this.waiting[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      if (!bad) {
        const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        this.ms[name] = this.ms[name] === undefined ? v : this.ms[name] + (v - this.ms[name]) * 0.08;
      }
      gl.deleteQuery(q);
      this.waiting.shift();
    }
  }
}
