// Fire, skulls and burst stone can lean: b.z is their angle.
// kind 0 coal, 1 bolt, 2 floor warning, 3 beam, 4 fire, 5 brackets, 6 burst stone, 7 his cold fire, 8 one flame of his chain. A: kind,x,y,r  B: a,b,c,seed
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
    lo = c - r * vec2(2.2, 1.6);
    hi = c + r * vec2(2.2, 3.6);
  } else if (k == 5) {
    lo = c - r * 1.3;
    hi = c + r * 1.3;
  } else if (k == 7) {
    lo = c - r * 2.1;
    hi = c + r * 2.1;
  } else if (k == 8) {
    lo = c - r * 3.6;
    hi = c + r * 3.6;
  } else if (k == 1) {
    lo = c - r * 6.0;
    hi = c + r * 6.0;
  } else if (k == 2) {
    lo = c - vec2(r * 1.3, r * 0.5 + 4.0);
    hi = c + vec2(r * 1.3, r * 0.5 + 4.0);
  } else if (k == 3) {
    lo = min(c, B.xy) - r * 3.0;
    hi = max(c, B.xy) + r * 3.0;
  } else if (k == 6) {
    lo = c - vec2(r * 2.7, 19.0);
    hi = c + vec2(r * 2.7, 9.0);
  } else {
    lo = c - vec2(r * 2.1, 15.0);
    hi = c + vec2(r * 2.1, B.x * 1.5 + 4.0);
  }
  P = mix(lo, hi, q);
  a = A;
  b = B;
  vec2 S = P;
  if (k != 3 && B.z != 0.0) {
    float g = cos(B.z),
      s = sin(B.z);
    S = c + mat2(g, s, -s, g) * (P - c);
  }
  gl_Position = vec4((S - uView.xy) / uView.zw, 0, 1);
}
