// burger-model.js: builds a 3D burger from a config. Every ingredient is its own layer.
const BurgerModel = (() => {
  const { T, memo, rng, noise, canvasTexture, speckle, grain, material, roughen, paint, mix, lathe, puck, disc, mesh } = Kit;
  const TAU = Math.PI * 2;

  // ---------- Bread ----------
  const BREADS = {
    classic: { crust: ["#e8b468", "#d4862f", "#a95a18"], rough: 0.55, coat: 0.15 },
    sesame: { crust: ["#ecb86a", "#d3832a", "#9e5014"], rough: 0.5, coat: 0.2, seeds: true },
    brioche: { crust: ["#e9ac52", "#b9601a", "#6f2d0a"], rough: 0.3, coat: 0.7 },
    potato: { crust: ["#f2cd85", "#e3a74c", "#c0802c"], rough: 0.8, coat: 0, flour: true }
  };
  const crustMaterial = (id) => material("bun-" + id, {
    vertexColors: true, roughness: BREADS[id].rough, clearcoat: BREADS[id].coat, clearcoatRoughness: 0.3,
    bumpMap: grain(), bumpScale: 0.8
  });
  function bunShape(id, top) {
    return memo(`geo:bun-${id}-${top}`, () => {
      const profile = top
        ? [[0.001, 0], [1.0, 0], [1.09, 0.05], [1.13, 0.17], [1.09, 0.33], [0.98, 0.49], [0.8, 0.63], [0.56, 0.73], [0.28, 0.79], [0.001, 0.81]]
        : [[0.001, 0], [0.92, 0], [1.05, 0.05], [1.1, 0.16], [1.07, 0.27], [0.99, 0.32], [0.001, 0.32]];
      const smooth = new T.SplineCurve(profile.map((p) => new T.Vector2(...p))).getPoints(44);
      const g = roughen(new T.LatheGeometry(smooth, 96), 0.014, 5, 3);
      const stops = BREADS[id].crust, h = top ? 0.81 : 0.32;
      return paint(g, (v) => {
        const patchy = (noise(v.x * 3, v.y * 3, v.z * 3) - 0.5) * 0.35 + (noise(v.x * 14, v.y * 14, v.z * 14) - 0.5) * 0.12;
        const t = top ? v.y / h : v.y < 0.05 ? 0.8 : 0.25;
        const color = mix(t + patchy, stops);
        if (BREADS[id].flour && noise(v.x * 22, v.y * 22, v.z * 22) > 0.74) color.lerp(new T.Color("#fff0cf"), 0.6);
        return color;
      });
    });
  }
  const crumb = () => material("crumb", {
    roughness: 0.95, bumpMap: grain(), bumpScale: 2,
    map: canvasTexture("crumb", 256, (c, s, r) => {
      c.fillStyle = "#f4d9a2"; c.fillRect(0, 0, s, s);
      speckle(c, s, r, ["#ffe9bd", "#e6c27e", "#d9ac63"], 700, 1, 4);
    })
  });

  function sesameSeeds() {
    const geo = memo("geo:seed", () => new T.SphereGeometry(0.032, 8, 6).scale(0.65, 0.35, 1.15));
    const seeds = new T.InstancedMesh(geo, material("seed", { color: "#fbe7bd", roughness: 0.4 }), 150);
    // The same curve as the bun top, so seeds sit on the surface
    const curve = new T.SplineCurve([[1.09, 0.33], [0.98, 0.49], [0.8, 0.63], [0.56, 0.73], [0.28, 0.79], [0.001, 0.81]].map((p) => new T.Vector2(...p)));
    const random = rng("seeds"), dummy = new T.Object3D(), up = new T.Vector3(0, 1, 0);
    for (let i = 0; i < 150; i++) {
      const t = 0.1 + 0.9 * Math.sqrt((i + 0.5) / 150), p = curve.getPoint(t), tan = curve.getTangent(t), a = i * 2.39996 + random() * 0.3;
      const normal = new T.Vector3(tan.y * Math.cos(a), -tan.x, tan.y * Math.sin(a)).normalize();
      if (normal.y < 0) normal.negate();
      dummy.position.set(p.x * Math.cos(a), p.y + 0.014, p.x * Math.sin(a));
      dummy.quaternion.setFromUnitVectors(up, normal);
      dummy.rotateY(random() * TAU);
      dummy.updateMatrix();
      seeds.setMatrixAt(i, dummy.matrix);
    }
    seeds.castShadow = true;
    return seeds;
  }

  // ---------- Patties ----------
  function meatGeometry(key, radius, height, amount, scale, stops, extra) {
    return memo("geo:" + key, () => {
      const g = roughen(puck(radius, height), amount, scale, key.length);
      return paint(g, (v) => {
        const n = noise(v.x * 9, v.y * 9, v.z * 9) * 0.65 + noise(v.x * 25, v.y * 25, v.z * 25) * 0.35;
        const color = mix((n - 0.2) * 1.5, stops);
        return extra ? extra(v, color) : color;
      });
    });
  }
  const PATTIES = {
    beef: () => ({ h: 0.27, obj: mesh(meatGeometry("beef", 1.13, 0.27, 0.05, 7, ["#1f0b05", "#4a1f0d", "#78391a", "#9a5428"]),
      material("beef", { vertexColors: true, roughness: 0.48, bumpMap: grain(), bumpScale: 3, clearcoat: 0.25 })) }),
    "crispy-chicken": () => ({ h: 0.34, obj: mesh(meatGeometry("crispy", 1.1, 0.34, 0.095, 6, ["#a85a12", "#d4891f", "#eeae3e", "#fbd07a"]),
      material("crispy", { vertexColors: true, roughness: 0.55, bumpMap: grain(), bumpScale: 4 })) }),
    "grilled-chicken": () => ({ h: 0.24, obj: mesh(meatGeometry("grilled", 1.05, 0.24, 0.045, 3, ["#c98a45", "#e0ab66", "#f0c98c"],
      (v, c) => (v.y > 0.12 && Math.abs(Math.sin((v.x + v.z) * 6.5)) > 0.9 ? c.lerp(new T.Color("#3a1c0a"), 0.8) : c)),
      material("grilled", { vertexColors: true, roughness: 0.45, bumpMap: grain(), bumpScale: 2, clearcoat: 0.3 })) }),
    "cheese-patty": () => ({ h: 0.26, obj: mesh(meatGeometry("cheesepatty", 1.04, 0.26, 0.035, 9, ["#c97712", "#e89d24", "#f6bb44", "#ffd56e"]),
      material("cheesepatty", { vertexColors: true, roughness: 0.6, bumpMap: grain(), bumpScale: 3 })) })
  };

  // ---------- Cheese: a square slice whose corners melt over the edge ----------
  const CHEESE = { cheddar: "#f7a416", american: "#ffc12e", swiss: "#f9df8a", mozzarella: "#fdf6df" };
  function cheeseSlice(id, turn) {
    const geo = memo("geo:slice", () => {
      const g = new T.PlaneGeometry(1.92, 1.92, 48, 48);
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), over = Math.max(0, r - 1.02);
        const pull = over ? (1.02 + over * 0.5) / r : 1;
        p.setXYZ(i, x * pull, -Math.min(0.34, over * 1.15) + noise(x * 4, 0, z * 4) * 0.015, z * pull);
      }
      g.computeVertexNormals();
      return g;
    });
    const options = { color: CHEESE[id], roughness: 0.32, clearcoat: 0.4, side: T.DoubleSide };
    if (id === "swiss") {
      options.alphaTest = 0.5;
      options.alphaMap = canvasTexture("holes", 256, (c, s) => {
        c.fillStyle = "#fff"; c.fillRect(0, 0, s, s);
        c.fillStyle = "#000";
        [[50, 60, 15], [170, 40, 10], [215, 130, 17], [90, 190, 20], [190, 205, 11], [125, 110, 9], [30, 130, 8]]
          .forEach(([x, y, r]) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); });
      }, false);
    }
    const obj = mesh(geo, material("cheese-" + id, options), 0, 0.025, 0);
    obj.rotation.y = turn;
    return { h: 0.05, obj };
  }

  // ---------- Vegetables and extras ----------
  const ring = (count, radius, start, place) => {
    const g = new T.Group();
    for (let i = 0; i < count; i++) { const a = start + (i / count) * TAU; g.add(place(Math.cos(a) * radius, Math.sin(a) * radius, a, i)); }
    return g;
  };

  function lettuce(seed) {
    const geo = memo("geo:lettuce" + seed, () => {
      const g = disc(1.28, 26, 140), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / 1.28, a = Math.atan2(z, x);
        const edge = Math.pow(r, 3);
        const wave = Math.sin(a * 11 + noise(x * 2, seed, z * 2) * 7) * 0.09 + Math.sin(a * 27 + seed) * 0.035;
        const grow = 1 + (noise(Math.cos(a) * 3, seed, Math.sin(a) * 3) - 0.5) * 0.22 * r;
        p.setXYZ(i, x * grow, wave * edge - edge * 0.07 + noise(x * 6, seed, z * 6) * 0.07, z * grow);
      }
      g.computeVertexNormals();
      return paint(g, (v) => mix(Math.hypot(v.x, v.z) / 1.28 + (noise(v.x * 8, 0, v.z * 8) - 0.5) * 0.5, ["#d8eb8c", "#9ccc3f", "#4e9a1c"]));
    });
    return { h: 0.1, obj: mesh(geo, material("lettuce", { vertexColors: true, side: T.DoubleSide, roughness: 0.55, clearcoat: 0.3 }), 0, 0.055, 0) };
  }

  const tomatoFace = () => canvasTexture("tomato", 256, (c, s, r) => {
    const m = s / 2;
    const circle = (x, y, rad, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); };
    circle(m, m, m, "#c5160f"); circle(m, m, m * 0.86, "#ee3d29");
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU, x = m + Math.cos(a) * m * 0.48, y = m + Math.sin(a) * m * 0.48;
      circle(x, y, m * 0.23, "#c82314");
      for (let k = 0; k < 9; k++) circle(x + (r() - 0.5) * m * 0.3, y + (r() - 0.5) * m * 0.3, 4, "#ffd27a");
    }
    circle(m, m, m * 0.16, "#ff8a6a");
  });

  function slices(count, spread, radius, height, face, skin, key) {
    const geo = memo("geo:slice-" + key, () => new T.CylinderGeometry(radius, radius, height, 48));
    const side = material(key + "-skin", { color: skin, roughness: 0.35, clearcoat: 0.6 });
    const top = material(key + "-face", { map: face, roughness: 0.3, clearcoat: 0.7 });
    return ring(count, spread, 0.4, (x, z, a, i) => {
      const m = mesh(geo, [side, top, top], x, height / 2 + i * 0.012, z);
      m.rotation.y = a;
      return m;
    });
  }

  const pickleFace = () => canvasTexture("pickle", 128, (c, s, r) => {
    c.fillStyle = "#5d7a12"; c.fillRect(0, 0, s, s);
    c.fillStyle = "#b7c945"; c.beginPath(); c.arc(64, 64, 52, 0, TAU); c.fill();
    speckle(c, s, r, ["#dbe68a", "#8ea32a"], 90, 1, 4);
  });

  function torusPieces(key, count, spread, radius, tube, color, options = {}) {
    const geo = memo("geo:" + key, () => roughen(new T.TorusGeometry(radius, tube, 14, 48).rotateX(Math.PI / 2), options.rough || 0.002, 14));
    const mat = material(key, { color, roughness: options.roughness ?? 0.35, clearcoat: options.clearcoat ?? 0.5, bumpMap: options.bump ? grain() : null, bumpScale: 3 });
    return ring(count, spread, 0.9, (x, z, a, i) => {
      const m = mesh(geo, mat, x, tube + i * 0.014, z);
      m.rotation.set(Math.sin(a) * 0.07, a, Math.cos(a) * 0.07);
      return m;
    });
  }

  const LAYERS = {
    lettuce: (i) => lettuce(i + 1),
    tomato: () => ({ h: 0.14, obj: slices(3, 0.56, 0.55, 0.13, tomatoFace(), "#c51a10", "tomato") }),
    onion: () => {
      const g = torusPieces("onion", 4, 0.5, 0.44, 0.045, "#f0dcef");
      g.add(torusPieces("onion-purple", 4, 0.5, 0.47, 0.02, "#8d2f78"));
      return { h: 0.09, obj: g };
    },
    pickles: () => ({ h: 0.09, obj: slices(5, 0.66, 0.31, 0.08, pickleFace(), "#4f6b0e", "pickle") }),
    jalapenos: () => {
      const g = torusPieces("jalapeno", 7, 0.74, 0.15, 0.055, "#3f8f14");
      g.add(torusPieces("jalapeno-in", 7, 0.74, 0.09, 0.035, "#d5e89a"));
      return { h: 0.11, obj: g };
    },
    bacon: () => {
      const geo = memo("geo:bacon", () => {
        const g = new T.BoxGeometry(2.35, 0.045, 0.46, 60, 1, 4), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i);
          p.setY(i, p.getY(i) + Math.sin(x * 7.5) * 0.05 - Math.pow(Math.abs(x) / 1.18, 4) * 0.12);
          p.setZ(i, p.getZ(i) + Math.sin(x * 4) * 0.03);
        }
        g.computeVertexNormals();
        return g;
      });
      const map = canvasTexture("bacon", 256, (c, s, r) => {
        c.fillStyle = "#8f2416"; c.fillRect(0, 0, s, s);
        [[30, 26, "#e9b58c"], [105, 16, "#c0503a"], [160, 30, "#f1c7a0"], [220, 14, "#5f140c"]].forEach(([y, h, color]) => {
          c.strokeStyle = color; c.lineWidth = h; c.beginPath();
          for (let x = 0; x <= s; x += 8) c.lineTo(x, y + Math.sin(x / 19 + y) * 9);
          c.stroke();
        });
        speckle(c, s, r, ["rgba(60,10,5,.5)"], 220, 1, 4);
      });
      const mat = material("bacon", { map, roughness: 0.35, clearcoat: 0.5 });
      const g = new T.Group();
      [-0.43, 0.43].forEach((z, i) => { const m = mesh(geo, mat, 0, 0.075 + i * 0.02, z); m.rotation.y = i ? -0.28 : 0.22; g.add(m); });
      return { h: 0.13, obj: g };
    },
    "onion-rings": () => ({ h: 0.23, obj: torusPieces("onion-ring", 3, 0.55, 0.43, 0.11, "#d9901f", { rough: 0.025, roughness: 0.65, clearcoat: 0.1, bump: true }) }),
    "crispy-onions": (index) => {
      const geo = memo("geo:crisp", () => new T.TorusGeometry(0.15, 0.025, 6, 14, Math.PI * 1.2));
      const colors = ["#a55a10", "#d38a22", "#f0b14a"];
      const random = rng("crisp" + index), g = new T.Group();
      for (let i = 0; i < 65; i++) {
        const a = random() * TAU, r = Math.sqrt(random()) * 0.98;
        const m = mesh(geo, material("crisp" + (i % 3), { color: colors[i % 3] }), Math.cos(a) * r, 0.04 + random() * 0.1, Math.sin(a) * r);
        m.rotation.set(Math.PI / 2 + random() - 0.5, random() - 0.5, random() * TAU);
        g.add(m);
      }
      return { h: 0.15, obj: g };
    }
  };

  // ---------- Sauces: a thin wavy layer with drips ----------
  const SAUCES = { ketchup: "#b80f0a", mayo: "#fbf0cf", bbq: "#541a07", mustard: "#e9ad06", special: "#f0813c" };
  function sauce(id) {
    const geo = memo("geo:sauce-" + id, () => {
      const g = disc(1, 10, 90), p = g.attributes.position, random = rng(id), phase = random() * TAU;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x);
        const reach = 1 + r * r * (0.09 * Math.sin(a * 5 + phase) + 0.07 * Math.sin(a * 9 - phase) + 0.07);
        p.setXYZ(i, x * reach, 0.035 + noise(x * 5, 1, z * 5) * 0.025 - Math.pow(r, 6) * 0.04, z * reach);
      }
      g.computeVertexNormals();
      return g;
    });
    const mat = material("sauce-" + id, { color: SAUCES[id], roughness: 0.18, clearcoat: 0.9, side: T.DoubleSide });
    const g = new T.Group();
    g.add(mesh(geo, mat));
    const drop = memo("geo:drop", () => new T.SphereGeometry(0.075, 16, 12));
    const random = rng(id + "drips");
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * TAU + random(), m = mesh(drop, mat, Math.cos(a) * 1.11, -0.03, Math.sin(a) * 1.11);
      m.scale.set(0.8, 1 + random() * 1.3, 0.8);
      g.add(m);
    }
    return { h: 0.055, obj: g };
  }

  // ---------- Stacking order, bottom to top ----------
  function layerList(config) {
    const qty = (id) => config.items[id] || 0;
    const times = (id, n = qty(id)) => Array.from({ length: n }, () => id);

    const patties = [
      ...times("beef"), ...times("beef", qty("double-beef") * 2), ...times("beef", qty("extra-patty")),
      ...times("crispy-chicken"), ...times("grilled-chicken"), ...times("cheese-patty")
    ];
    const cheeses = [...times("cheddar"), ...times("american"), ...times("swiss"), ...times("mozzarella"), ...times("cheddar", qty("extra-cheese"))];

    // Share the cheese slices out between the patties
    const middle = [];
    if (patties.length) patties.forEach((p, i) => middle.push(p, ...cheeses.filter((_, c) => c % patties.length === i)));
    else middle.push(...cheeses);

    return [
      ...times("mayo"), ...times("special"), ...times("lettuce"), ...times("tomato"),
      ...middle,
      ...times("bacon"), ...times("onion"), ...times("pickles"), ...times("jalapenos"),
      ...times("onion-rings"), ...times("crispy-onions"),
      ...times("ketchup"), ...times("mustard"), ...times("bbq")
    ];
  }

  function makeLayer(id, index) {
    if (PATTIES[id]) { const p = PATTIES[id](); p.obj.rotation.y = index * 1.9; return p; }
    if (CHEESE[id]) return cheeseSlice(id, index * 0.55 + 0.2);
    if (SAUCES[id]) return sauce(id);
    return LAYERS[id](index);
  }

  // spread > 0 pulls the layers apart ("separate layers" view)
  function build(config, spread = 0) {
    const group = new T.Group();
    let y = 0;
    const add = (key, obj, height) => {
      const layer = new T.Group();
      layer.add(obj);
      layer.position.y = y;
      layer.userData.key = key;
      group.add(layer);
      y += height + spread;
    };

    const bottom = new T.Group();
    bottom.add(mesh(bunShape(config.bread, false), crustMaterial(config.bread)));
    const face = mesh(memo("geo:crumb-b", () => new T.CircleGeometry(0.97, 64).rotateX(-Math.PI / 2)), crumb(), 0, 0.323, 0);
    bottom.add(face);
    add("bun-bottom-" + config.bread, bottom, 0.32);

    const seen = {};
    layerList(config).forEach((id, index) => {
      seen[id] = (seen[id] || 0) + 1;
      const { obj, h } = makeLayer(id, index);
      add(`${id}-${seen[id]}`, obj, h);
    });

    const top = new T.Group();
    top.add(mesh(bunShape(config.bread, true), crustMaterial(config.bread)));
    const under = mesh(memo("geo:crumb-t", () => new T.CircleGeometry(1, 64).rotateX(Math.PI / 2)), crumb(), 0, -0.004, 0);
    top.add(under);
    if (BREADS[config.bread].seeds) top.add(sesameSeeds());
    y += 0.04;
    add("bun-top-" + config.bread, top, 0.81);

    group.userData.height = y;
    return group;
  }

  return { build };
})();
