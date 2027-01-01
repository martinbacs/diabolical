// What stands on the cloth: simple bodies, one square each.
layout(location = 0) in vec4 a;
layout(location = 1) in vec4 b;
layout(location = 2) in vec4 c;
uniform vec4 uView;
out vec2 p;
flat out vec4 A, B, C;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  int k = int(a.w + 0.5);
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
  p = mix(box.xy, box.zw, q);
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
