// What stands on the cloth: simple bodies, one square each.
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
layout(location = 2) in vec4 c;
uniform vec4 uView;
out vec2 vP;
flat out vec4 A, B, C, D;
float tall(int k) {
  return k == 0
    ? 22.0
    : k == 2 || k == 9 || k == 13
      ? 30.0
      : k == 8
        ? 60.0
        : k == 7
          ? 44.0
          : k == 10
            ? 78.0
            : 42.0;
}
// Half of something slain: a.w is 32 more for the upper half, 64 for the lower. Then b.y is how cold it is and, from 1 to 2, how far the field has taken it back, c.y how far it has turned, c.z how high the ground is that takes it, from its middle.
void main() {
  vec2 p;
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  int part = int(a.w / 32.0),
    k = int(a.w - 32.0 * float(part) + 0.5);
  vec4 box =
    k == 0
      ? vec4(-14, -3, 14, 27)
      : k == 1
        ? vec4(-17, -3, 17, 46)
        : k == 2
          ? vec4(-32, -4, 32, 36)
          : k == 3
            ? vec4(-11, -7, 11, 7)
            : k == 4
              ? vec4(-4, -4, 4, 4)
              : k == 5
                ? vec4(-1.1, -1.1, 1.1, 1.1)
                : k == 6
                  ? vec4(-5, -5, 5, 5)
                  : k == 8
                    ? vec4(-50, -14, 50, 86)
                    : k == 9 || k == 13
                      ? vec4(-28, -7.3, 28, 48.7)
                      : k > 9
                        ? vec4(-52, -13.5, 52, 90.5)
                        : vec4(-30, -6, 30, 52);
  if ((k < 3 || k >= 7) && k < 9 && b.z < 0.99) {
    vec2 m = (box.xy + box.zw) * 0.5;
    box = vec4(m + (box.xy - m) * 2.1, m + (box.zw - m) * 2.1);
  }
  D = vec4(0);
  if (part > 0) {
    vec2 mid = vec2(0.0, tall(k) * (part == 1 ? 0.72 : 0.26));
    float r = length(vec2(box.z, tall(k) * 0.6)),
      n = sin(c.y),
      m = cos(c.y);
    vec2 e = (q * 2.0 - 1.0) * r;
    p = mid + e;
    vP = p;
    A = vec4(a.xyz, a.w - 32.0 * float(part));
    B = vec4(b.x, 0, 1, b.w);
    C = vec4(c.x, 0, 0, c.w);
    D = vec4(part, c.yz, b.y);
    gl_Position = vec4((a.xy + vec2(e.x * m - e.y * n, e.x * n + e.y * m) * a.z - uView.xy) / uView.zw, 0, 1);
    return;
  }
  p = mix(box.xy, box.zw, q);
  vP = p;
  vec2 s = p;
  if (k == 3 || k == 4) {
    float n = sin(c.x),
      m = cos(c.x);
    s = vec2(p.x * m - p.y * n, p.x * n + p.y * m);
  }
  if (k == 5) s *= c.zw;
  A = a;
  B = b;
  C = c;
  gl_Position = vec4((a.xy + s * a.z - uView.xy) / uView.zw, 0, 1);
}
