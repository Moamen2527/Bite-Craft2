// kit.js: shared 3D helpers (random numbers, noise, textures, materials, shapes)
const Kit = (() => {
  const T = THREE;
  const cache = new Map();
  // Build a geometry/material/texture once and reuse it (saves memory)
  const memo = (key, make) => cache.get(key) || cache.set(key, make()).get(key);

  // Seeded random: the same seed always places things in the same spot
  function rng(seed) {
    let a = 0;
    for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) | 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Smooth 3D value noise, 0..1
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  function noise(x, y, z) {
    const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
    const f = (v) => v * v * (3 - 2 * v);
    const u = f(x - X), v = f(y - Y), w = f(z - Z), L = T.MathUtils.lerp;
    const plane = (k) => L(L(hash(X, Y, k), hash(X + 1, Y, k), u), L(hash(X, Y + 1, k), hash(X + 1, Y + 1, k), u), v);
    return L(plane(Z), plane(Z + 1), w);
  }

  // Draw on a canvas and use it as a texture
  function canvasTexture(key, size, draw, isColor = true) {
    return memo("tex:" + key, () => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = size;
      draw(canvas.getContext("2d"), size, rng(key));
      const texture = new T.CanvasTexture(canvas);
      if (isColor) texture.colorSpace = T.SRGBColorSpace;
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.anisotropy = 4;
      return texture;
    });
  }

  function speckle(ctx, size, random, colors, count, min, max) {
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = colors[Math.floor(random() * colors.length)];
      ctx.beginPath();
      ctx.arc(random() * size, random() * size, min + random() * (max - min), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const grain = () => canvasTexture("grain", 256, (c, s, r) => {
    c.fillStyle = "#808080"; c.fillRect(0, 0, s, s);
    speckle(c, s, r, ["#999", "#666", "#aaa", "#555"], 2600, 0.5, 2.6);
  }, false);

  const material = (key, options) => memo("mat:" + key, () => new T.MeshPhysicalMaterial({ roughness: 0.6, ...options }));

  // Round shapes have a seam where the first and last vertices meet; blend the lighting there
  function smoothSeam(geometry) {
    const p = geometry.attributes.position, n = geometry.attributes.normal, groups = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => Math.round(v * 500)).join();
      (groups.get(key) || groups.set(key, []).get(key)).push(i);
    }
    const sum = new T.Vector3(), v = new T.Vector3();
    for (const ids of groups.values()) {
      if (ids.length < 2) continue;
      sum.set(0, 0, 0);
      ids.forEach((i) => sum.add(v.fromBufferAttribute(n, i)));
      sum.normalize();
      ids.forEach((i) => n.setXYZ(i, sum.x, sum.y, sum.z));
    }
  }

  // Move every vertex along its normal by noise, for an organic surface
  function roughen(geometry, amount, scale, seed = 0) {
    const p = geometry.attributes.position, n = geometry.attributes.normal, v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const d = (noise(v.x * scale + seed, v.y * scale, v.z * scale) - 0.5) * 2 * amount;
      p.setXYZ(i, v.x + n.getX(i) * d, v.y + n.getY(i) * d, v.z + n.getZ(i) * d);
    }
    geometry.computeVertexNormals();
    smoothSeam(geometry);
    return geometry;
  }

  // Give each vertex a color from a function of its position
  function paint(geometry, colorAt) {
    const p = geometry.attributes.position, colors = new Float32Array(p.count * 3), v = new T.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      colorAt(v).toArray(colors, i * 3);
    }
    geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
    return geometry;
  }

  // Blend between color stops: mix(0.5, ["#000", "#fff"])
  function mix(t, stops) {
    const x = T.MathUtils.clamp(t, 0, 1) * (stops.length - 1), i = Math.min(Math.floor(x), stops.length - 2);
    return new T.Color(stops[i]).lerp(new T.Color(stops[i + 1]), x - i);
  }

  // A solid of revolution from [radius, height] points
  const lathe = (points, segments = 96) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), segments);

  // A round slab with soft edges, from y=0 to y=height
  function puck(radius, height, bevel = height * 0.4) {
    const points = [[0.001, 0]];
    for (let i = 0; i <= 6; i++) { const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2); points.push([radius - bevel + Math.cos(a) * bevel, bevel + Math.sin(a) * bevel]); }
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); points.push([radius - bevel + Math.cos(a) * bevel, height - bevel + Math.sin(a) * bevel]); }
    for (let i = 1; i <= 8; i++) points.push([Math.max(0.001, (radius - bevel) * (1 - i / 8)), height]);
    return lathe(points);
  }

  // A flat disc with rings of vertices, so its surface can be shaped
  function disc(radius, rings = 24, segments = 96) {
    const g = new T.RingGeometry(0.001, radius, segments, rings);
    g.rotateX(-Math.PI / 2);
    return g;
  }

  function mesh(geometry, mat, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geometry, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  return { T, memo, rng, noise, canvasTexture, speckle, grain, material, roughen, paint, mix, lathe, puck, disc, mesh };
})();
