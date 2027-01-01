#define PI 3.14159265
float h11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}
float h21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 h22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.103, 0.0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float h31(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}
float vn(vec2 p) {
  vec2 i = floor(p),
    f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float a = 0.5,
    s = 0.0;
  for (int i = 0; i < 5; i++) {
    s += a * vn(p);
    p = p * 2.03 + vec2(17.1, 9.2);
    a *= 0.5;
  }
  return s;
}
float vn3(vec3 p) {
  vec3 i = floor(p),
    f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(
      mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x),
      mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x),
      f.y
    ),
    f.z
  );
}
float fbm3(vec3 p) {
  float a = 0.5,
    s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * vn3(p);
    p = p * 2.07 + vec3(7.1, 3.7, 5.3);
    a *= 0.5;
  }
  return s;
}
mat2 rot(float a) {
  float c = cos(a),
    s = sin(a);
  return mat2(c, -s, s, c);
}
float lum(vec3 c) {
  return dot(c, vec3(0.25, 0.6, 0.15));
}
vec3 hex(int h) {
  vec3 c = vec3((h >> 16) & 255, (h >> 8) & 255, h & 255) / 255.0;
  return c * c * (c * 0.305 + 0.695);
}
float bayer(vec2 p) {
  ivec2 i = ivec2(p) & 3;
  int x = i.x ^ i.y;
  return (float(((x & 1) << 3) | ((i.y & 1) << 2) | (x & 2) | ((i.y & 2) >> 1)) + 0.5) / 16.0;
}
vec2 pix(vec2 uv, vec2 res, float k) {
  vec2 x = uv * res;
  return mix(x, floor(x) + 0.5, k) / res;
}
