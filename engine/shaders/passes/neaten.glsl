// Lays what neat.glsl found, one answer for each of his pixels, over the lit picture.
out vec4 o;
uniform sampler2D uC, uN;
uniform vec2 uRes;
uniform float uK;
void main() {
  vec4 c = texelFetch(uC, ivec2(gl_FragCoord.xy), 0),
    n = texelFetch(uN, ivec2(gl_FragCoord.xy / uRes * vec2(textureSize(uN, 0))), 0);
  o = vec4(n.a > 0.5 ? mix(c.rgb, n.rgb, uK) : c.rgb * n.r + n.g, c.a);
}
