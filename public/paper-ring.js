(() => {
  'use strict';
  const fig = document.querySelector('.figure'),
    pad = fig.querySelector('.pad'),
    { PI, sin, cos, max, min, hypot, exp, abs, pow } = Math;
  let canvas = fig.querySelector('canvas');
  const N = 108,
    TAU = PI * 2,
    data = new Float32Array(16 * N),
    clamp = (x, a, b) => min(b, max(a, x));
  function plate(k) {
    const v = [],
      ind = [],
      half = (PI / N) * 0.4;
    function line(inset, d, rim, face, ao) {
      let ids = [],
        r = max(0.002, 0.075 - inset);
      for (let j = 0; j < 4; j++)
        for (let m = 0; m <= k; m++) {
          const t = ((j + m / k) * PI) / 2;
          ids.push(v.length / 7);
          v.push(
            (j === 0 || j === 3 ? 1 : -1) * (0.51 - max(0.075, inset + 0.002)) + r * cos(t),
            (j < 2 ? 1 : -1) * (0.4 - max(0.075, inset + 0.002)) + r * sin(t),
            d * half,
            rim * cos(t),
            rim * sin(t),
            face,
            ao,
          );
        }
      return ids;
    }
    let center = line(0, 0, 1, 0, 1);
    for (let s of [-1, 1]) {
      let last = center;
      for (let [u, d, x, y, ao] of [
        [0, 0.56, 1, 0, 1],
        [0.002, 0.92, 0.82, 0.57, 1.05],
        [0.007, 1, 0.18, 0.98, 1.01],
        [0.025, 1, 0, 1, 0.85],
        [0.075, 1, 0, 1, 0.59],
        [0.21, 1, 0, 1, 0.43],
        [0.395, 1, 0, 1, 0.36],
      ]) {
        let pts = line(u, s * d, x, y * s, ao);
        for (let j = 0; j < last.length; j++) {
          let a = (j + 1) % pts.length;
          ind.push(last[j], last[a], pts[j], pts[j], last[a], pts[a]);
        }
        last = pts;
      }
      for (let j = 1; j < last.length - 1; j++) ind.push(last[0], last[j], last[j + 1]);
    }
    return [new Float32Array(v), new Uint16Array(ind)];
  }
  function webgl(gl) {
    const prog = gl.createProgram();
    for (let [type, src] of [
      [
        gl.VERTEX_SHADER,
        `#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in float occlusion;
layout(location=3) in vec4 a;
layout(location=4) in vec4 b;
layout(location=5) in vec4 c;
layout(location=6) in vec4 origin;
uniform vec2 shift;
out vec3 paint;
void main(){
 vec3 p=origin.xyz+(a.xyz*pos.x+b.xyz*pos.y)*origin.w+c.xyz*pos.z;
 vec3 n=a.xyz*normal.x+b.xyz*normal.y+c.xyz*normal.z;
 float lit=max(0.,dot(n,vec3(-.44,-.75,.49)));
 float rim=max(0.,dot(n,vec3(.72,-.61,-.33)));
 float spec=pow(max(0.,dot(n,vec3(-.25,-.435,.864))),14.)*24.+pow(rim,8.)*15.;
 float h=pos.x*a.w+pos.y*b.w;
 float f=(.65+.39*lit+.10*rim-.12*n.y)*occlusion*(1.+.10*p.y+.18*h+.055*p.z)+c.w*(.17+.12*lit);
 paint=(vec3(237.*f+6.,62.*f*f+4.,31.*f*f+4.)+spec*occlusion+c.w*vec3(12.,12.,6.))/255.;
 gl_Position=vec4((p.xy+shift)*vec2(.5,-.5),-.35*p.z,1.);
}`,
      ],
      [
        gl.FRAGMENT_SHADER,
        `#version 300 es
precision highp float;
in vec3 paint;
out vec4 pixel;
void main(){ pixel=vec4(paint,1.); }`,
      ],
    ]) {
      let sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(prog, sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    let [v, index] = plate(5);
    function buffer(arr, kind = gl.ARRAY_BUFFER, mode = gl.STATIC_DRAW) {
      let b = gl.createBuffer();
      gl.bindBuffer(kind, b);
      gl.bufferData(kind, arr, mode);
      return b;
    }
    function attr(i, size, stride, offset, div = 0) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
      gl.vertexAttribDivisor(i, div);
    }
    buffer(v);
    attr(0, 3, 7, 0);
    attr(1, 3, 7, 3);
    attr(2, 1, 7, 6);
    buffer(index, gl.ELEMENT_ARRAY_BUFFER);
    buffer(data, gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) attr(3 + i, 4, 16, i * 4, 1);
    const shift = gl.getUniformLocation(prog, 'shift');
    gl.enable(gl.DEPTH_TEST);
    return (x, y) => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(shift, x, y);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      gl.drawElementsInstanced(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0, N);
    };
  }
  // Same geometry, rasterized with a depth buffer on browsers without WebGL.
  function software() {
    const ctx = canvas.getContext('2d'),
      [v, ind] = plate(2),
      points = Array.from({ length: v.length / 7 }, () => [0, 0, 0, 0, 0, 0]);
    let img, depth, buf, X, Y;
    function tri(a, b, c) {
      let ax = a[0],
        ay = a[1],
        bx = b[0],
        by = b[1],
        cx = c[0],
        cy = c[1],
        inv = 1 / ((bx - ax) * (cy - ay) - (by - ay) * (cx - ax));
      if (!isFinite(inv)) return;
      let left = max(0, Math.ceil(min(ax, bx, cx))),
        right = min(X - 1, max(ax, bx, cx)),
        top = max(0, Math.ceil(min(ay, by, cy))),
        bottom = min(Y - 1, max(ay, by, cy));
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          let f = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) * inv,
            g = ((y - ay) * (bx - ax) - (x - ax) * (by - ay)) * inv,
            e = 1 - f - g;
          if (f < -0.00001 || g < -0.00001 || e < -0.00001) continue;
          let idx = y * X + x,
            z = e * a[2] + f * b[2] + g * c[2];
          if (z < depth[idx]) continue;
          depth[idx] = z;
          idx *= 4;
          for (let j = 0; j < 3; j++) buf[idx + j] = e * a[j + 3] + f * b[j + 3] + g * c[j + 3];
          buf[idx + 3] = 255;
        }
    }

    return (dx, dy) => {
      if (canvas.width !== X) {
        X = Y = canvas.width;
        img = ctx.createImageData(X, Y);
        depth = new Float32Array(X * X);
        buf = img.data;
      }
      buf.fill(0);
      depth.fill(-100);
      for (let a = 0; a < data.length; a += 16) {
        let b = a + 4,
          c = a + 8,
          scale = data[a + 15],
          hot = data[c + 3];
        for (let j = 0, i = 0; j < v.length; j += 7, i++) {
          let x = v[j] * scale,
            y = v[j + 1] * scale,
            d = v[j + 2],
            nx = v[j + 3],
            ny = v[j + 4],
            nd = v[j + 5],
            amb = v[j + 6],
            p = points[i];
          for (let t = 0; t < 3; t++)
            p[t] = data[a + 12 + t] + data[a + t] * x + data[b + t] * y + data[c + t] * d;
          let l = data[a] * nx + data[b] * ny + data[c] * nd,
            m = data[a + 1] * nx + data[b + 1] * ny + data[c + 1] * nd,
            n = data[a + 2] * nx + data[b + 2] * ny + data[c + 2] * nd;
          let lit = max(0, -l * 0.44 - m * 0.75 + n * 0.49),
            rim = max(0, l * 0.72 - m * 0.61 - n * 0.33),
            h = x * data[a + 3] + y * data[b + 3];
          let s =
            (pow(max(0, -l * 0.25 - m * 0.435 + n * 0.864), 14) * 24 + pow(rim, 8) * 15) * amb +
            hot * 10;
          let f =
            (0.65 + 0.39 * lit + 0.1 * rim - 0.12 * m) *
              amb *
              (1 + 0.1 * p[1] + 0.18 * h + 0.055 * p[2]) +
            hot * 0.22;
          p[0] = (p[0] + dx + 2) * X * 0.25;
          p[1] = (p[1] + dy + 2) * X * 0.25;
          p[3] = min(255, 237 * f + 6 + s);
          p[4] = min(255, 62 * f * f + 4 + s);
          p[5] = min(255, 31 * f * f + 4 + s);
        }
        for (let j = 0; j < ind.length; j += 3)
          tri(points[ind[j]], points[ind[j + 1]], points[ind[j + 2]]);
      }
      ctx.putImageData(img, 0, 0);
    };
  }
  let render,
    gpu = false;
  function setup() {
    try {
      let gl = canvas.getContext('webgl2', {
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
      if (gl) {
        render = webgl(gl);
        gpu = true;
        return;
      }
    } catch (e) {
      console.warn(e);
    }
    let fresh = canvas.cloneNode();
    canvas.replaceWith(fresh);
    canvas = fresh;
    gpu = false;
    render = software();
  }
  setup();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduce.matches,
    visible = true,
    request = 0,
    last = 0,
    busy = 0,
    time = 0,
    idle = 0,
    down = null,
    hover = false,
    tx = 0,
    ty = 0,
    mx = 0,
    my = 0,
    level = 0,
    orientation = 0,
    rotation = 0,
    spin = 0,
    lift = 0,
    vertical = 0,
    burst = 0,
    focus = 0,
    aim = 0;
  let pulses = [],
    w = 0;
  const wrap = (a) => Math.atan2(sin(a), cos(a));
  function wake(duration = 2) {
    busy = max(busy, duration);
    if (!request && visible && !document.hidden) request = requestAnimationFrame(tick);
  }
  function measure() {
    w = fig.getBoundingClientRect().width;
    const size = clamp(Math.round(w * 1.27 * Math.min(devicePixelRatio, 2)), 300, gpu ? 1230 : 560);
    if (canvas.width !== size) canvas.width = canvas.height = size;
    wake(0.1);
  }
  new ResizeObserver(measure).observe(fig);
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    last = 0;
    if (visible) wake();
  }).observe(fig);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    if (!document.hidden) wake();
  });
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    const fallback = canvas.cloneNode();
    canvas.replaceWith(fallback);
    canvas = fallback;
    gpu = false;
    render = software();
    measure();
  });
  let showAt = -20,
    charge = 0,
    sweep = 0,
    scrollTurn = 0;
  function mode() {
    wake(0.15);
  }
  document.addEventListener('spark', (e) => {
    if (!reduce.matches) {
      showAt = time;
      wake(4);
      charge = 1;
      aim = Math.PI;
      spin += 2.4;
      pulse();
    }
  });
  document.addEventListener('sweep', (e) => {
    if (!reduce.matches) {
      sweep = e.detail;
      wake(0.65);
    }
  });
  document.addEventListener(
    'scroll',
    () => {
      if (!reduce.matches) {
        scrollTurn = Math.min(1.7, (scrollY / Math.max(350, innerHeight)) * 2.3);
        wake(0.6);
      }
    },
    { passive: true },
  );
  pad.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'p') {
      playing = !playing;
      mode();
    }
  });
  reduce.addEventListener('change', () => {
    playing = !reduce.matches;
    mode();
  });
  function pulse() {
    if (reduce.matches && !playing) {
      orientation += 0.4;
      wake(0.5);
      return;
    }
    pulses.push({ at: aim, born: time });
    if (pulses.length > 4) pulses.shift();
    burst = 0.19;
    wake(3);
  }
  function point(e) {
    let r = pad.getBoundingClientRect();
    tx = clamp((2 * (e.clientX - r.left)) / r.width - 1, -1, 1);
    ty = clamp((2 * (e.clientY - r.top)) / r.height - 1, -1, 1);
    hover = true;
    wake();
  }
  pad.addEventListener('pointerenter', (e) => {
    if (!down && e.pointerType !== 'touch') point(e);
  });
  pad.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || down) return;
    point(e);
    pad.setPointerCapture(e.pointerId);
    pad.classList.add('holding');
    down = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      start: orientation,
      stamp: e.timeStamp,
      last: e.clientX,
      moved: false,
    };
    spin = 0;
  });
  pad.addEventListener('pointermove', (e) => {
    if (down && down.id !== e.pointerId) return;
    if (!down && e.pointerType === 'touch') return;
    point(e);
    if (down) {
      let x = e.clientX - down.x,
        y = e.clientY - down.y;
      if (hypot(x, y) > 5) down.moved = true;
      if (down.moved) {
        orientation = down.start + (x * TAU) / w;
        lift = clamp((-y * 3.2) / w, -1.65, 1.65);
        const vel = clamp(
          ((e.clientX - down.last) * TAU * 1000) / w / max(8, e.timeStamp - down.stamp),
          -8,
          8,
        );
        spin = 0.62 * spin + 0.38 * vel;
      }
      down.stamp = e.timeStamp;
      down.last = e.clientX;
    }
  });
  function leave() {
    if (!down) {
      hover = false;
      tx = ty = 0;
      wake();
    }
  }
  function finish(e) {
    if (!down || e.pointerId !== down.id) return;
    if (!down.moved && e.type === 'pointerup') pulse();
    if (e.timeStamp - down.stamp > 90 || e.type !== 'pointerup' || (reduce.matches && !playing))
      spin = 0;
    down = null;
    lift = 0;
    pad.classList.remove('holding');
    wake(4);
    const r = pad.getBoundingClientRect();
    if (
      e.pointerType === 'touch' ||
      e.type !== 'pointerup' ||
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      leave();
  }
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
    pad.addEventListener(ev, finish);
  pad.addEventListener('pointerleave', leave);
  window.addEventListener('blur', () => {
    down = null;
    lift = spin = 0;
    pad.classList.remove('holding');
    leave();
  });
  pad.addEventListener('click', (e) => {
    if (e.detail === 0) pulse();
  });
  pad.addEventListener('keydown', (e) => {
    if (!/^Arrow/.test(e.key)) return;
    e.preventDefault();
    orientation += e.key === 'ArrowLeft' ? -0.38 : e.key === 'ArrowRight' ? 0.38 : 0;
    lift = e.key === 'ArrowUp' ? -0.65 : e.key === 'ArrowDown' ? 0.65 : 0;
    wake();
  });
  pad.addEventListener('keyup', () => {
    lift = 0;
    wake();
  });
  function tick(now) {
    request = 0;
    if (!visible || document.hidden) return;
    if (!gpu && last && now - last < 31) {
      wake(0);
      return;
    }
    const dt = last ? min(0.055, (now - last) / 1000) : 0.016;
    last = now;
    time += dt;
    busy -= dt;
    charge *= exp(-dt * 2.2);
    sweep *= exp(-dt * 4);
    if (playing) idle += dt * (1 - level * 0.55);
    const calm = reduce.matches && !playing,
      follow = 1 - exp(-dt * 9);
    level += ((hover ? 1 : 0) - level) * follow;
    mx += (tx - mx) * follow;
    my += (ty - my) * follow;
    if (!down) {
      orientation += spin * dt;
      spin *= exp(-3.6 * dt);
    }
    rotation += (orientation - rotation) * (1 - exp(-dt * (down ? 21 : 10)));
    vertical += (lift - vertical) * follow;
    burst *= exp(-dt * 4);
    const k = calm ? 0.26 : 1;
    const age = time - showAt;
    const mix = clamp(age / 0.82, 0, 1),
      out = clamp((3.35 - age) / 0.97, 0, 1);
    const open = reduce.matches ? 0 : (1 - cos(PI * min(mix, out))) / 2;
    const tilt0 = 0.86 + 0.111 * sin(idle * 0.72) + vertical - 0.52 * my * k;
    const roll0 =
      -0.48 +
      scrollTurn * 0.52 +
      charge * 0.32 +
      sweep * 0.18 +
      0.135 * sin(idle * 0.47) +
      rotation +
      0.38 * mx * k;
    const yaw0 = -0.53 * mx * k + 0.1 * sin(idle * 0.56);
    const frames = [-1, 0, 1].map((g) => {
      const tilt = tilt0 + open * (0.4 + 0.085 * sin(age * 3 + g * 2));
      const roll = roll0 + open * ((g * PI) / 3 + age * 0.55);
      const yaw = yaw0 + open * (0.22 * cos(age * 2 + g));
      const u = cos(tilt),
        v = sin(tilt),
        c = cos(roll),
        s = sin(roll),
        j = cos(yaw),
        l = sin(yaw);
      return [
        [c * j, s * j, -l],
        [c * l * v - s * u, s * l * v + c * u, j * v],
        [c * l * u + s * v, s * l * u - c * v, j * u],
      ];
    });
    const [X, Y, Z] = frames[1];
    const px = tx * 1.54,
      py = ty * 1.24;
    let best = Infinity,
      nearest = aim;
    for (let i = 0; i < N; i++) {
      const a = (i * TAU) / N,
        x = cos(a),
        y = sin(a);
      const d =
        (X[0] * x + Y[0] * y - px) ** 2 +
        (X[1] * x + Y[1] * y - py) ** 2 -
        0.14 * (X[2] * x + Y[2] * y);
      if (d < best) {
        best = d;
        nearest = a;
      }
    }
    if (hover) aim = nearest;
    focus += wrap(aim - focus) * (1 - exp(-dt * 13));
    if (level < 0.03) focus = aim;
    pulses = pulses.filter((p) => time - p.born < 2.5);
    let limitX = 0,
      limitY = 0,
      floor = -3;
    for (let i = 0; i < N; i++) {
      const [X, Y, Z] = frames[i % 3];
      const angle = (i * TAU) / N,
        delta = wrap(angle - focus),
        near = exp(-delta * delta * 3.7) * level * k;
      let wave = 0,
        fold = 0;
      for (let p of pulses) {
        const age = time - p.born;
        let delta = wrap(angle - p.at);
        const q = wrap(delta - age * 4.4),
          r = wrap(delta + age * 4.4);
        const amp = exp(-age * 1.32) * (1 - exp(-age * 14));
        wave += amp * (exp(-q * q * 5.5) + exp(-r * r * 5.5));
        fold += amp * (sin(age * 5 - angle * 3) * 1.15 + sin(age * 3.6) * 0.5);
      }
      const t = angle + open * ((i % 3) - 1) * 0.48 + 0.32 * near * sin(delta) + 0.045 * wave;
      const a = cos(t),
        b = sin(t);
      const twist =
        scrollTurn * 0.7 +
        sweep * 0.35 +
        charge * sin(angle * 3 - time * 6) * 0.76 +
        angle * 0.5 -
        0.18 +
        0.154 * idle +
        0.19 * sin(idle * 0.74) +
        0.39 * mx * k +
        0.75 * near +
        0.81 * wave +
        0.65 * fold +
        0.24 * vertical;
      const cs = cos(twist),
        sn = sin(twist);
      const radius =
        1 + 0.12 * near + 0.21 * wave + 0.05 * fold + burst + 0.021 * sin(idle * 1.3 + angle * 3);
      const up = 0.13 * near + 0.11 * wave + 0.07 * fold;
      const scale = (1 + 0.13 * near + 0.075 * wave + 0.01 * sin(idle * 1.7)) * (1 - open * 0.57);
      const o = i * 16;
      for (let q = 0; q < 3; q++) {
        const radial = X[q] * a + Y[q] * b,
          ax = radial * cs + Z[q] * sn,
          ay = Z[q] * cs - radial * sn;
        data[o + q] = ax;
        data[o + 4 + q] = ay;
        data[o + 8 + q] = Y[q] * a - X[q] * b;
        const pos = (data[o + 12 + q] =
          radial * (radius * (1 - 0.12 * open) + 0.3 * open) + Z[q] * up + (q === 2 ? 0.23 * near : 0));
        const extent = (0.435 * abs(ax) + 0.325 * abs(ay) + 0.075 * hypot(ax, ay)) * scale;
        if (q === 0) limitX = max(limitX, abs(pos) + extent);
        if (q === 1) {
          limitY = max(limitY, abs(pos) + extent);
          floor = max(floor, pos + extent);
        }
      }
      data[o + 3] = cs;
      data[o + 7] = -sn;
      data[o + 11] = min(1, open * 0.06 + 0.58 * near + wave + 0.36 * burst);
      data[o + 15] = scale;
    }
    const dx = mx * 0.105 * k,
      dy = my * 0.082 * k - 0.049 * sin(idle * 1.12) - burst * 0.46;
    const fit = min(1, (1.77 - abs(dx)) / limitX, (1.45 - abs(dy)) / limitY);
    if (fit < 1)
      for (let o = 0; o < data.length; o += 16) {
        data[o + 15] *= fit;
        for (let h = 12; h < 15; h++) data[o + h] *= fit;
      }
    render(dx, dy);
    if (!pad.classList.contains('live')) pad.classList.add('live');
    fig.style.setProperty('--shade-x', dx * 38 + '%');
    fig.style.setProperty('--shade-y', clamp((floor * fit + dy - 1.22) * 222, -44, 94) + '%');
    fig.style.setProperty('--shade-alpha', clamp(0.82 + dy * 1.8 - burst, 0.32, 1));
    if (playing || busy > 0) wake(0);
  }
  mode();
  measure();
})();
