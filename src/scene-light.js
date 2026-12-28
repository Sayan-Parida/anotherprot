const fragment = `
precision mediump float;
uniform sampler2D day, dusk, night;
uniform float time, phase, chime, gustX, gustAge;
uniform vec2 pointer;
varying vec2 uv;

void main() {
  vec2 p = uv;
  float sky = (1.0 - smoothstep(0.38 - p.x * 0.25, 0.49 - p.x * 0.22, p.y)) * (1.0 - smoothstep(0.40, 0.62, p.x));
  float drift = sin(time * 0.035) * 0.012;
  p += sky * vec2(drift + pointer.x * 0.003, pointer.y * 0.005);

  float canopy = smoothstep(0.59, 0.75, p.x) * (1.0 - smoothstep(0.14, 0.25, p.y));
  float trees = canopy + smoothstep(0.88, 0.96, p.x) * smoothstep(0.18, 0.3, p.y) * (1.0 - smoothstep(0.58, 0.73, p.y));
  p.x += trees * (sin(time * 1.6 + p.y * 29.0) * 0.0018 + pointer.x * 0.0012);
  p.y += trees * sin(time + p.x * 18.0) * 0.0025;

  float path = 0.70 - 0.16 * smoothstep(0.73, 1.0, p.y);
  float pathMask = smoothstep(0.035, 0.10, abs(p.x - path));
  float ground = smoothstep(0.66, 0.94, p.y) * pathMask;
  float ripple = sin(time * 2.0 - p.x * 21.0) * sin(time * 0.9 + p.y * 34.0);
  float gust = (1.0 - smoothstep(0.01, 0.105, abs(abs(p.x - gustX) - gustAge * 0.25))) * max(0.0, 1.0 - gustAge * 0.64);
  p.x += ground * (ripple * 0.0028 + gust * 0.0045 * sign(gustX - p.x));

  vec2 bell = vec2((p.x - 0.850) * 2.59, p.y - 0.448);
  float bellMask = (1.0 - smoothstep(0.023, 0.045, abs(bell.x))) * smoothstep(0.0, 0.063, bell.y) * (1.0 - smoothstep(0.10, 0.125, bell.y));
  p.x += bell.y * bellMask * (sin(time * 2.2) * 0.019 + chime * 0.10);

  vec4 color = mix(texture2D(day, p), texture2D(dusk, p), smoothstep(0.0, 0.53, phase));
  color = mix(color, texture2D(night, p), smoothstep(0.50, 1.0, phase));
  float shade = smoothstep(0.58, 0.84, uv.y) * (0.5 + 0.5 * sin(uv.x * 7.0 + uv.y * 4.0 - time * 0.20));
  color.rgb *= 1.0 - shade * (0.035 - phase * 0.022);
  gl_FragColor = color;
}`;

function shader(gl, type, source) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, source);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(message);
  }
  return sh;
}

export function createSceneLight(canvas, paintings) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const program = gl.createProgram();
  const vertex = shader(gl, gl.VERTEX_SHADER, `
    attribute vec2 a;
    varying vec2 uv;
    void main() { uv = vec2(a.x * 0.5 + 0.5, 0.5 - a.y * 0.5); gl_Position = vec4(a, 0.0, 1.0); }
  `);
  const pixel = shader(gl, gl.FRAGMENT_SHADER, fragment);
  gl.attachShader(program, vertex);
  gl.attachShader(program, pixel);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(pixel);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Could not link landscape shader');
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);

  const names = ['day', 'dusk', 'night'];
  const textures = paintings.map((painting, i) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, painting);
    gl.uniform1i(gl.getUniformLocation(program, names[i]), i);
    return texture;
  });
  const locations = Object.fromEntries(['time', 'phase', 'pointer', 'chime', 'gustX', 'gustAge'].map(name =>
    [name, gl.getUniformLocation(program, name)]
  ));

  return {
    draw({ time, phase, viewX, viewY, chime, gustX, gustAge }) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(locations.time, time);
      gl.uniform1f(locations.phase, phase);
      gl.uniform2f(locations.pointer, viewX, viewY);
      gl.uniform1f(locations.chime, chime);
      gl.uniform1f(locations.gustX, gustX);
      gl.uniform1f(locations.gustAge, gustAge);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    dispose() {
      textures.forEach(texture => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    }
  };
}
