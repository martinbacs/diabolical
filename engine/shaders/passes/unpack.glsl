// Sorts one carving file into surface buffers. The file's four pictures: normal+coverage, depth+gloss / colour, glow+hollows+flow.
uniform sampler2D uP;
uniform vec2 uSize;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
void main() {
  ivec2 i = ivec2(gl_FragCoord.xy),
    s = ivec2(uSize);
  vec4 a = texelFetch(uP, i, 0),
    b = texelFetch(uP, i + ivec2(s.x, 0), 0),
    c = texelFetch(uP, i + ivec2(0, s.y), 0),
    d = texelFetch(uP, i + s, 0);
  float on = step(0.5, a.b);
  vec2 z = floor(b.rg * 255.0 + 0.5);
  o0 = vec4((a.rg * 255.0 - 128.0) / 127.0, (z.x * 256.0 + z.y) / 65535.0 * 1400.0 - 1200.0, 1.0) * on;
  o1 = vec4(c.rgb, b.b) * on;
  o2 = vec4(d.r, d.g, 0.0, d.b) * on;
}
