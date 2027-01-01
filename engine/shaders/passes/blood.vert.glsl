// kind 0 drop, 1 clot, 2 stream, 3 breaking wave, 4 a tile of standing or running blood, 5 spout, 6 a scratch that cools, 7 a burst clot, 8 as 4 on flat ground. A: kind,x,y,r  B: see game/Blood.ts
layout(location = 0) in vec4 A;
layout(location = 1) in vec4 B;
uniform vec4 uView;
out vec2 P;
flat out vec4 a, b;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1),
    lo,
    hi;
  int k = int(A.x + 0.5);
  float r = A.w;
  vec2 c = A.yz;
  if (k == 0) {
    lo = c - r * 5.5;
    hi = c + r * 5.5;
  } else if (k == 1) {
    lo = c - r * 2.1;
    hi = c + r * 2.1;
  } else if (k == 2) {
    lo = min(c, B.xy) - r * 2.6;
    hi = max(c, B.xy) + r * 2.6;
  } else if (k == 3) {
    lo = c - vec2(r * 2.6, 6.0);
    hi = c + vec2(r * 2.6, B.x * 1.7 + 6.0);
  } else if (k == 4 || k == 8) {
    lo = c - vec2(r * 1.03, 26.0);
    hi = c + vec2(r * 1.03, max(B.x, B.w) * 1.3 + 8.0);
  } else if (k == 7) {
    lo = c - vec2(r * 2.1, 8.0);
    hi = c + vec2(r * 2.1, B.y * 1.9 + 8.0);
  } else if (k == 6) {
    lo = c - vec2(r * 1.03, 16.0);
    hi = c + vec2(r * 1.03, 4.0);
  } else {
    lo = c - vec2(r * 3.2, 8.0);
    hi = c + vec2(r * 3.2, B.x * 1.35 + r * 2.0);
  }
  if (k > 0 && k != 6) hi.y += 26.0; // room for the flames
  P = mix(lo, hi, q);
  a = A;
  b = B;
  vec2 S = P;
  if (k != 2 && k != 0 && B.z != 0.0) {
    float g = cos(B.z),
      s = sin(B.z);
    S = c + mat2(g, s, -s, g) * (P - c);
  }
  gl_Position = vec4((S - uView.xy) / uView.zw, 0, 1);
}
