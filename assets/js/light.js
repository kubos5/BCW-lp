// La luce di sfondo: un'unica scia morbida su tutta la pagina, dietro ai contenuti.
// In cima è piena; scorrendo si abbassa e si sposta, così il testo resta leggibile.
// È un solo rettangolo WebGL a bassa risoluzione. Senza WebGL restano i gradienti di site.css.

const VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }';

const FRAGMENT = `
precision highp float;
uniform vec2 size;
uniform float time, scroll, power;
uniform vec3 tint;

float bell(float x) { return exp(-x * x); }

// Rumore triangolare di ±1 livello: nasconde le righe nelle sfumature scure.
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size;
  float x = uv.x, y = uv.y;
  float t = time * .12;

  vec3 color = vec3(.118, .102, .125);

  // Il buio al centro, di traverso, dove sta il titolo.
  vec2 c = uv - vec2(.47 + .03 * sin(t * .9), .40 + .12 * scroll);
  c = vec2(c.x * .94 + c.y * .34, c.y * .94 - c.x * .30);
  color -= vec3(.072, .062, .072) * exp(-(c.x * c.x * 5.5 + c.y * c.y * 17.));
  color -= vec3(.030, .026, .030) * exp(-(pow(x - .68, 2.) * 7. + pow(y - .86, 2.) * 22.));

  // La scia: entra da sinistra, scende e si spegne verso destra.
  float curve = .47 + .55 * x - .62 * x * x + .10 * x * x * x
    + .022 * sin(x * 3.1 + t * 1.7) + .016 * sin(x * 5.3 - t * 1.1)
    - scroll * (.30 - .42 * x);
  float above = .112 - .015 * x + .012 * sin(t + x * 4.);
  float below = .098 + .035 * x;
  float d = y - curve;
  float beam = bell(d / (d < 0. ? above : below));
  float fade = mix(1., .0, smoothstep(.0, 1.02, x));
  fade = pow(fade, .82) * (.93 + .07 * sin(t * 1.3 - x * 2.));
  color += tint * beam * fade * .74 * power;
  // L'alone largo sotto la scia.
  color += tint * bell((d - .13) / .20) * fade * .15 * power;

  // Il riflesso in alto a destra.
  vec2 a = uv - vec2(.77 + .03 * cos(t * .8), .21 + .02 * sin(t * 1.1) + .25 * scroll);
  float arch = exp(-(a.x * a.x * 24. + a.y * a.y * 15.));
  vec2 b = uv - vec2(.59 + .02 * sin(t), .07 - .2 * scroll);
  arch += .75 * exp(-(b.x * b.x * 16. + b.y * b.y * 40.));
  color += tint * arch * .19 * power;

  color += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 71.7) - 1.) / 255.;
  gl_FragColor = vec4(color, 1.);
}`;

/** La luce del prototipo: #7E7E9B nel punto più chiaro. */
export const VIOLET = [0.49, 0.5, 0.62];

const still = matchMedia('(prefers-reduced-motion: reduce)');

/**
 * Accende la luce nel canvas `[data-light]`. Con `data-light="soft"` (supporto e privacy) è più
 * bassa e resta in cima. Restituisce `setTint([r, g, b])`, che cambia colore con una dissolvenza.
 */
export function initLight() {
  const canvas = document.querySelector('[data-light]');
  const gl = canvas?.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return { setTint() {} };

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, 'p');
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error(gl.getProgramInfoLog(program));
    return { setTint() {} };
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uniform = Object.fromEntries(['size', 'time', 'scroll', 'power', 'tint'].map((name) => [name, gl.getUniformLocation(program, name)]));

  const soft = canvas.dataset.light === 'soft';
  const tint = [...VIOLET];
  let target = [...VIOLET];
  let eased = null;
  let last = 0;
  let queued = false;

  const resize = () => {
    // Sfocata com'è non serve la piena risoluzione: 960 px bastano anche su uno schermo 4K.
    const scale = Math.min(1, 960 / Math.max(innerWidth, innerHeight));
    canvas.width = Math.max(1, Math.round(innerWidth * scale));
    canvas.height = Math.max(1, Math.round(innerHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    request();
  };

  const draw = (now) => {
    queued = false;
    if (!still.matches) request();
    if (now - last < 30 && !still.matches) return;
    last = now;
    // Quanto si è scesi oltre la prima schermata, da 0 a 1.
    const goal = Math.min(1, scrollY / innerHeight);
    eased = eased === null || still.matches ? goal : eased + (goal - eased) * 0.14;
    for (let i = 0; i < 3; i++) tint[i] += (target[i] - tint[i]) * (still.matches ? 1 : 0.09);
    gl.uniform2f(uniform.size, canvas.width, canvas.height);
    gl.uniform1f(uniform.time, still.matches ? 0 : now / 1000);
    gl.uniform1f(uniform.scroll, eased);
    gl.uniform1f(uniform.power, soft ? 0.62 - 0.4 * eased : 1 - 0.58 * eased);
    gl.uniform3fv(uniform.tint, tint);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  function request() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(draw);
  }

  addEventListener('resize', resize);
  // Con «Riduci movimento» non c'è animazione: si ridisegna solo scorrendo.
  addEventListener('scroll', request, { passive: true });
  still.addEventListener('change', request);
  canvas.addEventListener('webglcontextlost', () => canvas.remove());
  resize();
  canvas.classList.add('on');

  return { setTint(color) { target = [...color]; request(); } };
}
