// The cover at the size of the screen: its glow, its tones, and clean square pixels at every size.
in vec2 uv;
out vec4 o;
uniform sampler2D uA, uB;
uniform vec2 uRes, uOut;
void main() {
  vec2 k = max(uOut / uRes, 1.0),
    t = uv * uRes,
    f = fract(t) - 0.5,
    flat_ = 0.5 - 0.5 / k,
    // The middle of a pixel is flat; only its last screen dot is mixed with the next one.
    at = (floor(t) + 0.5 + (f - clamp(f, -flat_, flat_)) * k) / uRes;
  vec3 c = texture(uA, at).rgb + texture(uB, uv).rgb * 0.9;
  c = c * (1.0 + c * 0.12) / (1.0 + c * 0.55);
  c = pow(max(c, 0.0), vec3(0.4545));
  o = vec4(c, 1);
}
