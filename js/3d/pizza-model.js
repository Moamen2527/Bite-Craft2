// pizza-model.js: builds a 3D pizza from a config. Every topping is its own layer.
const PizzaModel = (() => {
  const { T, memo, rng, noise, canvasTexture, speckle, grain, material, roughen, paint, mix, lathe, mesh, disc } = Kit;
  const TAU = Math.PI * 2;
  const R = 1.75;

  const CRUSTS = { classic: { h: 0.13, rim: 0.15 }, thin: { h: 0.06, rim: 0.085 }, thick: { h: 0.27, rim: 0.2 }, stuffed: { h: 0.14, rim: 0.23 } };

  const doughMaterial = () => material("dough", { vertexColors: true, roughness: 0.65, bumpMap: crustGrain(), bumpScale: 1.5 });
  // the crust ring is long and narrow, so repeat the grain along it to avoid streaks
  const crustGrain = () => Kit.memo("tex:crust-grain", () => { const t = grain().clone(); t.repeat.set(12, 1); return t; });

  function dough(crust) {
    const { h, rim } = CRUSTS[crust];
    const base = memo("geo:base-" + crust, () => paint(lathe([[0.001, 0], [R - 0.12, 0], [R, 0.04], [R, h], [0.001, h]], 128),
      (v) => mix(v.y < 0.02 ? 0.75 : 0.3 + noise(v.x * 5, v.y * 5, v.z * 5) * 0.3, ["#f3d193", "#d99a48", "#8d4c17"])));
    const edge = memo("geo:rim-" + crust, () => {
      const g = roughen(new T.TorusGeometry(R - rim * 0.55, rim, 28, 160).rotateX(Math.PI / 2), rim * 0.16, 6, 9);
      return paint(g, (v) => {
        const spots = noise(v.x * 4, v.y * 4, v.z * 4) * 0.7 + noise(v.x * 13, v.y * 13, v.z * 13) * 0.3;
        const top = Math.max(0, v.y / rim);
        return mix((spots - 0.45) * 2.2 + top * 0.5, ["#f4cd85", "#dc9638", "#9a4f14", "#4f2408"]);
      });
    });
    const g = new T.Group();
    g.add(mesh(base, doughMaterial()), mesh(edge, doughMaterial(), 0, h + rim * 0.25, 0));
    if (crust === "stuffed") {
      // melted cheese peeking out around the inside of the rim
      const blob = memo("geo:ooze", () => roughen(new T.SphereGeometry(0.095, 16, 10), 0.025, 14));
      const mat = material("ooze", { color: "#ffd04a", roughness: 0.25, clearcoat: 0.7 });
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * TAU, m = mesh(blob, mat, Math.cos(a) * (R - rim * 1.42), h + 0.075, Math.sin(a) * (R - rim * 1.42));
        m.scale.set(1.5, 0.55, 0.8);
        m.rotation.y = -a + Math.PI / 2;
        g.add(m);
      }
    }
    return g;
  }

  // A bumpy round layer (sauce or cheese)
  function topLayer(key, radius, bump, mat) {
    const geo = memo("geo:" + key, () => {
      const g = disc(radius, 30, 120), p = g.attributes.position, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / radius, a = Math.atan2(z, x);
        const wobble = 1 + r * r * (noise(Math.cos(a) * 5, key.length, Math.sin(a) * 5) - 0.5) * 0.08;
        p.setXYZ(i, x * wobble, noise(x * 5, key.length, z * 5) * bump * (1 - Math.pow(r, 8)), z * wobble);
        uv.setXY(i, x / radius / 2 + 0.5, z / radius / 2 + 0.5);
      }
      g.computeVertexNormals();
      return g;
    });
    return mesh(geo, mat);
  }

  const SAUCES = { tomato: ["#b3210f", "#d4391d", "#8f1508"], bbq: ["#4a1706", "#6d2a0c", "#2f0d03"], alfredo: ["#f3e6bd", "#fff6da", "#d9c68f"], spicy: ["#c81500", "#ee4a0c", "#7d0b00"] };
  const sauceMaterial = (id) => material("psauce-" + id, {
    roughness: 0.3, clearcoat: 0.5,
    map: canvasTexture("psauce-" + id, 512, (c, s, r) => {
      const [base, light, dark] = SAUCES[id];
      c.fillStyle = base; c.fillRect(0, 0, s, s);
      speckle(c, s, r, [light, dark], 420, 3, 15);
      speckle(c, s, r, id === "alfredo" ? ["#5c7a2a"] : ["#2e5a12", "#ffcf6a"], 260, 1, 2.6);
    })
  });

  // Cheese texture: melted patches with the sauce showing between them, plus browned spots
  const CHEESES = { mozzarella: ["#f8d878", "#ffe9a6", "#fbe08c"], cheddar: ["#f7a51e", "#ffc247"], four: ["#fbe9ac", "#f5a623", "#fff7da", "#e9cd75"] };
  const cheeseMaterial = (id, extra) => material(`pcheese-${id}-${extra}`, {
    transparent: false, alphaTest: 0.5, roughness: 0.3, clearcoat: 0.5, bumpMap: grain(), bumpScale: 1.5,
    map: canvasTexture(`pcheese-${id}-${extra}`, 512, (c, s, r) => {
      const colors = CHEESES[id];
      const blob = (x, y, radius, color) => { c.fillStyle = color; c.beginPath(); c.arc(x, y, radius, 0, TAU); c.fill(); };
      const count = extra ? 720 : 480;
      for (let i = 0; i < count; i++) {
        const a = r() * TAU, d = Math.sqrt(r()) * s * (extra ? 0.46 : 0.45);
        blob(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, 12 + r() * 22, colors[Math.floor(r() * colors.length)]);
      }
      c.globalCompositeOperation = "source-atop"; // only brown where there is cheese
      for (let i = 0; i < 150; i++) {
        const x = r() * s, y = r() * s, radius = 5 + r() * 20, g = c.createRadialGradient(x, y, 0, x, y, radius);
        g.addColorStop(0, "rgba(176,84,8,.75)"); g.addColorStop(1, "rgba(220,130,20,0)");
        blob(x, y, radius, g);
      }
    })
  });

  // ---------- Toppings: each returns one piece ----------
  const spotted = (key, base, colors, count = 120) => canvasTexture(key, 128, (c, s, r) => {
    c.fillStyle = base; c.fillRect(0, 0, s, s);
    speckle(c, s, r, colors, count, 1.5, 6);
  });
  const lump = (key, radius, amount, scale, color, squash = 0.6, options = {}) => {
    const geo = memo("geo:" + key, () => roughen(new T.IcosahedronGeometry(radius, 5), amount, scale).scale(1, squash, 1));
    return mesh(geo, material(key, { color, roughness: 0.55, bumpMap: grain(), bumpScale: 3, ...options }));
  };

  const PIECES = {
    pepperoni: () => {
      const geo = memo("geo:pepperoni", () => {
        const g = new T.CylinderGeometry(0.215, 0.215, 0.035, 36, 1);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i), p.getZ(i)) > 0.2) p.setY(i, p.getY(i) + 0.035); // cupped edge
        g.computeVertexNormals();
        return g;
      });
      const face = material("pepperoni", { map: spotted("pepperoni", "#b52712", ["#8d1708", "#d9502c", "#f08a5a", "#6d0f05"], 150), roughness: 0.3, clearcoat: 0.8 });
      return mesh(geo, [material("pepperoni-edge", { color: "#7c1307", roughness: 0.4 }), face, face]);
    },
    beef: () => lump("pbeef", 0.11, 0.045, 17, "#5a2812", 0.65, { clearcoat: 0.3 }),
    chicken: () => lump("pchicken", 0.15, 0.032, 11, "#eebd72", 0.55, { clearcoat: 0.25 }),
    sausage: () => {
      const geo = memo("geo:sausage", () => new T.CylinderGeometry(0.135, 0.145, 0.07, 28));
      const face = material("sausage", { map: spotted("sausage", "#a9502c", ["#e0a27a", "#6e2a12", "#c66e45"]), roughness: 0.4, clearcoat: 0.5 });
      return mesh(geo, [material("sausage-edge", { color: "#6b2a10" }), face, face]);
    },
    turkey: () => {
      const geo = memo("geo:turkey", () => {
        const g = new T.CircleGeometry(0.25, 36, 0, TAU).rotateX(-Math.PI / 2), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) p.setY(i, Math.sin(p.getX(i) * 15) * 0.04 + 0.02);
        g.computeVertexNormals();
        return g;
      });
      return mesh(geo, material("turkey", { map: spotted("turkey", "#d98a76", ["#eeb09b", "#b96453"]), side: T.DoubleSide, roughness: 0.45, clearcoat: 0.4 }));
    },
    mushrooms: () => {
      const geo = memo("geo:mushroom", () => {
        const s = new T.Shape();
        s.moveTo(-0.05, -0.15); s.lineTo(0.05, -0.15); s.quadraticCurveTo(0.04, -0.03, 0.07, 0);
        s.lineTo(0.18, 0); s.bezierCurveTo(0.17, 0.19, -0.17, 0.19, -0.18, 0);
        s.lineTo(-0.07, 0); s.quadraticCurveTo(-0.04, -0.03, -0.05, -0.15);
        return new T.ExtrudeGeometry(s, { depth: 0.03, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }).rotateX(-Math.PI / 2);
      });
      return mesh(geo, [material("mush-face", { color: "#e8d3b0", roughness: 0.5, clearcoat: 0.3 }), material("mush-edge", { color: "#9c7247", roughness: 0.55 })]);
    },
    peppers: () => mesh(memo("geo:pepper", () => new T.TorusGeometry(0.17, 0.033, 10, 30, Math.PI * 0.9).rotateX(Math.PI / 2).scale(1, 1.3, 1)),
      material("pepper", { color: "#2f8f1f", roughness: 0.25, clearcoat: 0.8 })),
    olives: () => mesh(memo("geo:olive", () => new T.TorusGeometry(0.075, 0.038, 12, 24).rotateX(Math.PI / 2)),
      material("olive", { color: "#17110f", roughness: 0.2, clearcoat: 1 })),
    onions: () => mesh(memo("geo:ponion", () => new T.TorusGeometry(0.19, 0.017, 8, 36, Math.PI * 1.25).rotateX(Math.PI / 2)),
      material("ponion", { color: "#a3478f", roughness: 0.3, clearcoat: 0.6 })),
    tomatoes: () => {
      const geo = memo("geo:ptomato", () => new T.CylinderGeometry(0.16, 0.16, 0.05, 28));
      const face = material("ptomato", {
        roughness: 0.25, clearcoat: 0.8,
        map: canvasTexture("ptomato", 128, (c, s, r) => {
          c.fillStyle = "#d2190e"; c.fillRect(0, 0, s, s);
          for (let i = 0; i < 4; i++) { c.fillStyle = "#ff6a4d"; c.beginPath(); c.arc(64 + Math.cos(i * 1.57) * 28, 64 + Math.sin(i * 1.57) * 28, 19, 0, TAU); c.fill(); }
          speckle(c, s, r, ["#ffd98a"], 28, 2, 3.5);
        })
      });
      return mesh(geo, [material("ptomato-skin", { color: "#c01208", clearcoat: 0.8 }), face, face]);
    },
    jalapenos: () => {
      const g = new T.Group();
      g.add(mesh(memo("geo:jal", () => new T.TorusGeometry(0.095, 0.032, 10, 28).rotateX(Math.PI / 2)), material("pjal", { color: "#4b9a12", roughness: 0.3, clearcoat: 0.7 })));
      g.add(mesh(memo("geo:jal-in", () => new T.CylinderGeometry(0.08, 0.08, 0.025, 20)), material("pjal-in", { color: "#cfe58e", roughness: 0.4 })));
      return g;
    },
    corn: () => {
      const g = new T.Group(), geo = memo("geo:corn", () => new T.SphereGeometry(0.05, 12, 8).scale(1, 0.75, 1.3));
      const mat = material("corn", { color: "#ffc81e", roughness: 0.25, clearcoat: 0.8 });
      [[0, 0], [0.095, 0.03], [-0.02, 0.12]].forEach(([x, z], i) => { const m = mesh(geo, mat, x, 0, z); m.rotation.y = i * 1.7; g.add(m); });
      return g;
    }
  };

  const COUNTS = { pepperoni: 15, beef: 24, chicken: 14, sausage: 14, turkey: 10, mushrooms: 13, peppers: 15, olives: 18, onions: 12, tomatoes: 11, jalapenos: 13, corn: 18 };

  // Scatter pieces evenly, but the same way every time for the same topping
  function scatter(id, amount, radius, order) {
    const random = rng("place-" + id), count = Math.round(COUNTS[id] * amount), g = new T.Group();
    const turn = random() * TAU;
    for (let i = 0; i < count; i++) {
      const piece = PIECES[id]();
      const r = Math.min(radius, radius * Math.sqrt((i + 0.5) / count) * (0.9 + random() * 0.2));
      const a = turn + i * 2.39996 + (random() - 0.5) * 0.5;
      piece.position.set(Math.cos(a) * r, order * 0.006 + random() * 0.012, Math.sin(a) * r);
      piece.rotation.set((random() - 0.5) * 0.18, random() * TAU, (random() - 0.5) * 0.18);
      g.add(piece);
    }
    return g;
  }

  function build(config) {
    const group = new T.Group(), extras = config.items;
    const crust = CRUSTS[config.crust];
    const inner = R - crust.rim * 1.35;
    const add = (key, obj, y) => {
      const layer = new T.Group();
      layer.add(obj);
      layer.position.y = y;
      layer.userData.key = key;
      group.add(layer);
    };

    add("dough-" + config.crust, dough(config.crust), 0);
    let y = crust.h + 0.008;
    add("sauce-" + config.sauce, topLayer("sauce-layer-" + config.crust, inner + 0.04, 0.012, sauceMaterial(config.sauce)), y);
    if (extras["extra-sauce"]) add("extra-sauce", topLayer("sauce-extra-" + config.crust, inner * 0.97, 0.035, sauceMaterial(config.sauce)), y + 0.004);
    y += extras["extra-sauce"] ? 0.044 : 0.018;
    add("cheese-" + config.cheese, topLayer("cheese-layer-" + config.crust, inner * 0.97, 0.045, cheeseMaterial(config.cheese, false)), y);
    if (extras["extra-cheese"]) add("extra-cheese", topLayer("cheese-extra-" + config.crust, inner * 0.94, 0.075, cheeseMaterial(config.cheese, true)), y + 0.012);
    y += extras["extra-cheese"] ? 0.08 : 0.055;

    const boost = extras["extra-toppings"] ? 1.5 : 1;
    const chosen = Object.keys(COUNTS).filter((id) => extras[id]);
    const room = Math.min(1, 6 / chosen.length); // fewer pieces of each when there are many kinds
    chosen.forEach((id, order) => {
      const amount = (extras[id] > 1 ? 1.7 : 1) * boost * room;
      add(`${id}-${amount}`, scatter(id, amount, inner - 0.17, order), y);
    });

    // fresh basil leaves (used by the Margherita on the menu)
    if (config.basil) {
      const leaves = new T.Group(), leaf = memo("geo:basil", () => new T.SphereGeometry(0.17, 16, 10).scale(0.65, 0.12, 1.25));
      const green = material("basil", { color: "#2f7d1f", roughness: 0.4, clearcoat: 0.5 });
      [[0, 0], [0.75, 0.35], [-0.7, 0.5], [0.35, -0.75], [-0.55, -0.55], [0.1, 0.8]].forEach(([x, z], i) => {
        const m = mesh(leaf, green, x, 0.01, z);
        m.rotation.y = i * 1.3;
        leaves.add(m);
      });
      add("basil", leaves, y);
    }

    const scale = { small: 0.82, medium: 1, large: 1.14 }[config.size];
    group.scale.setScalar(scale);
    group.userData.height = (y + 0.2) * scale;
    return group;
  }

  return { build };
})();
