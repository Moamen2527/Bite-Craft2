// extras-model.js: 3D fries, drinks and desserts, drawn by code like the burger and pizza
const ExtrasModel = (() => {
  const { T, rng, material, roughen, puck, mesh } = Kit;
  const TAU = Math.PI * 2;
  const mat = (key, color, extra) => material("x-" + key, { color, roughness: 0.5, ...extra });

  function group(height, ...parts) {
    const g = new T.Group();
    parts.forEach((part, i) => { part.userData.key = "part-" + i; g.add(part); });
    g.userData.height = height;
    return g;
  }

  const fries = {
    build({ variant }) {
      const random = rng("fries"), box = new T.Group(), sticks = new T.Group();
      // a four-sided, open, tapered carton
      const carton = new T.CylinderGeometry(0.95, 0.68, 1.15, 4, 1, true).rotateY(Math.PI / 4);
      box.add(mesh(carton, mat("carton", "#FF7900", { side: T.DoubleSide, flatShading: true }), 0, 0.58, 0));
      box.add(mesh(new T.CylinderGeometry(0.69, 0.69, 0.06, 4).rotateY(Math.PI / 4), mat("carton-base", "#d96500"), 0, 0.03, 0));
      const stick = new T.BoxGeometry(0.11, 1.15, 0.11);
      for (let i = 0; i < 80; i++) {
        const x = (random() - 0.5) * 0.9, z = (random() - 0.5) * 0.9;
        const fry = mesh(stick, mat("fry" + (i % 3), ["#f6c453", "#eeb03a", "#fbd878"][i % 3]), x, 0.95 + random() * 0.45, z);
        fry.rotation.set(z * 0.45, random() * TAU, -x * 0.45);
        sticks.add(fry);
      }
      const parts = [box, sticks];
      if (variant === "cheese") {
        const sauce = new T.Group();
        for (let i = 0; i < 16; i++) {
          const blob = mesh(new T.SphereGeometry(0.13 + random() * 0.08, 16, 10), mat("cheddar", "#ffb21a", { roughness: 0.25 }),
            (random() - 0.5) * 0.7, 1.82 + random() * 0.14, (random() - 0.5) * 0.7);
          blob.scale.y = 0.5;
          sauce.add(blob);
        }
        parts.push(sauce);
      }
      return group(2.1, ...parts);
    }
  };

  const drink = {
    build({ variant }) {
      const color = variant === "orange" ? "#ff9d0a" : "#5a1e0c";
      const liquid = mesh(new T.CylinderGeometry(0.69, 0.53, 1.6, 48), mat("liquid-" + variant, color, { roughness: 0.2 }), 0, 0.84, 0);
      const glass = new T.Mesh(new T.CylinderGeometry(0.76, 0.57, 2, 48, 1, true),
        mat("glass", "#ffffff", { transparent: true, opacity: 0.28, roughness: 0.05, side: T.DoubleSide, depthWrite: false }));
      glass.position.y = 1;
      const rim = mesh(new T.TorusGeometry(0.76, 0.03, 12, 64).rotateX(Math.PI / 2), mat("rim", "#ffffff"), 0, 2, 0);
      const straw = mesh(new T.CylinderGeometry(0.06, 0.06, 2.1, 16), mat("straw", "#FF7900"), 0.2, 1.55, 0);
      straw.rotation.z = -0.2;
      const ice = new T.Group(), random = rng("ice");
      for (let i = 0; i < 5; i++) {
        const cube = mesh(new T.BoxGeometry(0.27, 0.27, 0.27), mat("ice", "#eaf8ff", { transparent: true, opacity: 0.75, roughness: 0.1 }),
          Math.cos(i * 1.4) * 0.35, 1.7 + random() * 0.07, Math.sin(i * 1.4) * 0.35);
        cube.rotation.set(random(), random(), random());
        ice.add(cube);
      }
      return group(2.5, liquid, ice, straw, glass, rim);
    }
  };

  const plate = () => mesh(puck(1.45, 0.1, 0.04), mat("plate", "#ffffff", { roughness: 0.2 }));

  const dessert = {
    build({ variant }) {
      if (variant === "cake") {
        const slice = new T.Group();
        const wedge = (radius, height, y, key, color) => {
          const shape = new T.Shape();
          shape.moveTo(0, 0);
          shape.absarc(0, 0, radius, -0.5, 0.5, false);
          shape.lineTo(0, 0);
          const geo = new T.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: 24 }).rotateX(-Math.PI / 2);
          slice.add(mesh(geo, mat(key, color, { roughness: 0.65 }), -radius / 2, y, 0));
        };
        wedge(2, 0.34, 0.1, "sponge", "#5b2c16");
        wedge(2, 0.1, 0.44, "cream", "#f6dcb4");
        wedge(2, 0.34, 0.54, "sponge", "#5b2c16");
        wedge(2.03, 0.13, 0.88, "frosting", "#35160a");
        slice.rotation.y = -0.7;
        const cherry = mesh(new T.SphereGeometry(0.16, 32, 16), mat("cherry", "#c4121d", { roughness: 0.15 }), 0.25, 1.15, -0.2);
        return group(1.5, plate(), slice, cherry);
      }
      const cup = mesh(new T.CylinderGeometry(0.95, 0.62, 0.85, 48), mat("cup", "#FF7900"), 0, 0.52, 0);
      const scoop = (key, color, x, y, z) => mesh(roughen(new T.SphereGeometry(0.55, 48, 32), 0.035, 6, x * 5), mat(key, color, { roughness: 0.75 }), x, y, z);
      return group(2.3, plate(), cup, scoop("vanilla", "#fbe9b8", -0.38, 1.15, 0.1),
        scoop("strawberry", "#f2848f", 0.42, 1.15, 0), scoop("choc", "#6b3a22", 0.02, 1.65, -0.05));
    }
  };

  return { fries, drink, dessert };
})();
