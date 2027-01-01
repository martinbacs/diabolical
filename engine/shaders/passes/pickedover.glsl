#include "../common/noise.glsl"
// What lies between the level and whoever watches it: an eyelid that closes on him, the glass once it is broken, and then the room outside.
// uLid: his place and how far it is closed. uCrack: where, how far, for how long. uOut: seconds since he climbed out, under 0 not yet.
in vec2 uv;
out vec4 o;
uniform sampler2D uC, uRoom;
uniform vec4 uView, uCrack;
uniform vec3 uLid;
uniform vec2 uGrid;
uniform float uOut, uT;
void main() {
  vec2 cell = (floor(uv * uGrid) + 0.5) / uGrid,
    p = uView.xy + (cell * 2.0 - 1.0) * uView.zw;
  if (uOut >= 0.0) {
    o = vec4(texelFetch(uRoom, ivec2(uv * uGrid), 0).rgb, 1.0);
    return;
  }
  vec2 s = uv;
  vec3 add = vec3(0);
  float keep = 1.0;
  if (uCrack.z > 0.0) {
    // straight splinters of glass round a hole. Each one is turned a little, so the picture in it no longer fits
    vec2 d = p - uCrack.xy;
    float r = length(d),
      a = atan(d.y, d.x) / 6.2832 + 0.5,
      n = 13.0,
      w = a * n + 0.55 * (vn(vec2(r * 0.03, 3.0)) - 0.5),
      i = floor(w),
      f = fract(w),
      reach = uCrack.z * 330.0 * (0.55 + 0.6 * h11(i + 4.0));
    float ring = floor(pow(r / 26.0, 0.72) + 0.35 * h11(i + 9.0)),
      id = h21(vec2(mod(i, n), ring));
    if (r < reach) {
      s += (vec2(h11(id * 91.0), h11(id * 57.0)) - 0.5) * 0.01 * uCrack.z;
      float edge = min(f, 1.0 - f) * r * 6.2832 / n,
        px = uView.w * 2.0 / uGrid.y,
        rr = abs(fract(pow(r / 26.0, 0.72) + 0.35 * h11(i + 9.0)) - 0.02) * 26.0;
      float l = step(edge, px * (0.6 + 1.2 * h11(i) * (1.0 - r / reach))) + step(rr, px * 0.8) * step(0.45, id);
      add = vec3(0.55, 0.8, 1.0) * min(l, 1.0) * (0.25 + 1.1 * exp(-r * 0.012)) * (1.0 - r / reach);
    }
    float hole = 27.0 * smoothstep(0.5, 1.0, uCrack.z) * (0.72 + 0.5 * h11(i + 2.0) * abs(f * 2.0 - 1.0));
    if (r < hole) {
      vec2 k = d / 27.0;
      float fl = 0.5 + 0.5 * fbm(k * 1.6 + vec2(0.0, uT * 0.1));
      add = mix(
        vec3(0.02, 0.03, 0.05),
        vec3(0.75, 0.92, 1.0) * 1.5,
        smoothstep(1.0, 0.1, length(k - vec2(0.1, 0.15))) * fl
      );
      keep = 0.0;
      if (hole - r < 1.4) add = vec3(1.2, 1.5, 1.7);
    } else add += vec3(0.35, 0.5, 0.62) * exp(-(r - hole) * 0.045) * smoothstep(0.5, 1.0, uCrack.z) * 0.55;
  }
  vec3 c = texture(uC, s).rgb * keep + add;
  if (uLid.z > 0.0) {
    // two lids, heavy, with a wet edge. Nearly shut they leave only him
    vec2 d = p - uLid.xy;
    float k = 1.0 - uLid.z,
      wide = mix(18.0, 430.0, k * k),
      x = clamp(1.0 - pow(abs(d.x) / wide, 2.0), 0.0, 1.0),
      wob = 1.2 * sin(p.x * 0.11) + 0.8 * sin(p.x * 0.27 + 2.0),
      up = (mix(22.0, 300.0, k * k) * x + wob * x) * smoothstep(0.0, 0.1, k),
      dn = (mix(23.0, 240.0, k * k) * x - wob * x) * smoothstep(0.0, 0.1, k),
      in0 = min(up - d.y, d.y + dn);
    if (in0 < 0.0) {
      float far = -in0,
        fold = 0.5 + 0.5 * sin(far * 0.42 - 2.0 * x + vn(p * 0.05) * 3.0);
      vec3 skin = vec3(0.03, 0.011, 0.013) * (0.35 + fold) * exp(-far * 0.03);
      float wet = smoothstep(3.2, 0.8, far);
      c = skin + vec3(0.2, 0.045, 0.04) * wet * (0.5 + 0.5 * vn(p * 0.4));
      // lashes, where the upper lid looks down on him
      float la = abs(fract(p.x * 0.085 + d.y * 0.012) - 0.5);
      if (d.y > 0.0 && far < 13.0 && la < 0.055 * (1.0 - far / 13.0)) c = vec3(0.002);
    } else c *= mix(1.0, smoothstep(0.0, 9.0, in0), 0.75);
  }
  o = vec4(c, 1.0);
}
