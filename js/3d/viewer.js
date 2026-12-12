// viewer.js: the 3D studio scene (lights, plate, camera) and preview pictures
const Viewer3D = (() => {
  const { T, canvasTexture, material, mesh, puck, rng } = Kit;
  const models = { burger: BurgerModel, pizza: PizzaModel };
  // sides, drinks and desserts are only loaded on pages that show them
  if (typeof ExtrasModel !== "undefined") Object.assign(models, ExtrasModel);
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function createRenderer() {
    const renderer = new T.WebGLRenderer({ antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    return renderer;
  }

  const wood = () => canvasTexture("wood", 512, (c, s) => {
    const random = rng("wood");
    c.fillStyle = "#b67a43"; c.fillRect(0, 0, s, s);
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = random() > 0.5 ? "rgba(90,45,15,.28)" : "rgba(235,180,120,.25)";
      c.lineWidth = 1 + random() * 5;
      const y = random() * s;
      c.beginPath(); c.moveTo(0, y);
      c.bezierCurveTo(s * 0.3, y + random() * 30 - 15, s * 0.7, y + random() * 30 - 15, s, y);
      c.stroke();
    }
  });

  function createScene(renderer, type) {
    const scene = new T.Scene();
    scene.background = new T.Color("#f7e8d6");
    const pmrem = new T.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    const key = new T.DirectionalLight("#fff1dc", 2.1);
    key.position.set(4, 7, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -4, right: 4, top: 5, bottom: -3 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 5;
    const rim = new T.DirectionalLight("#ffd2a0", 0.9);
    rim.position.set(-5, 3, -4);
    scene.add(key, rim);

    const radius = type === "pizza" ? 2.25 : 1.75;
    const board = mesh(puck(radius, 0.16, 0.05), material("board", { map: wood(), roughness: 0.55, clearcoat: 0.2 }), 0, -0.165, 0);
    const floor = new T.Mesh(new T.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new T.ShadowMaterial({ opacity: 0.16 }));
    floor.position.y = -0.17;
    floor.receiveShadow = true;
    scene.add(board, floor);
    return scene;
  }

  // Point the camera so the whole food fits, tall or wide
  function frame(camera, type, height, aspect) {
    const target = new T.Vector3(0, type === "pizza" ? 0.1 : height / 2 - 0.18, 0);
    const half = Math.tan((camera.fov * Math.PI) / 360);
    const width = type === "pizza" ? 5.1 : 3.7;
    const tall = type === "pizza" ? 3.8 : height * 1.15 + 1.05;
    const distance = Math.max(width / (2 * half * aspect), tall / (2 * half));
    const tilt = type === "pizza" ? 0.82 : 0.3; // radians above the table
    camera.position.set(0, target.y + Math.sin(tilt) * distance, Math.cos(tilt) * distance);
    camera.lookAt(target);
    return { target, distance };
  }

  // The interactive viewer used by the studios
  function create(container, type, { zoom: canZoom = true } = {}) {
    const renderer = createRenderer();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute("aria-label", `3D preview of your ${type}. Drag to rotate, scroll or pinch to zoom.`);

    const scene = createScene(renderer, type);
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    Object.assign(controls, { enableDamping: true, enablePan: false, maxPolarAngle: Math.PI * 0.52, autoRotate: !reduceMotion, autoRotateSpeed: 1.1, enableZoom: canZoom });
    // let a finger still scroll the page over display-only viewers
    if (!canZoom) renderer.domElement.style.touchAction = "pan-y";

    let model = null, config = null, spread = 0, falling = [], dirty = true;

    function resize() {
      const { clientWidth: w, clientHeight: h } = container;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      dirty = true;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      if (model) reset();
    }
    function reset() {
      const { target, distance } = frame(camera, type, model.userData.height, camera.aspect);
      controls.target.copy(target);
      controls.minDistance = distance * 0.45;
      controls.maxDistance = distance * 1.7;
      // display-only viewers step back a little so wide boxes do not crop the dish
      if (!canZoom) camera.position.sub(target).multiplyScalar(1.2).add(target);
      controls.update();
      dirty = true;
    }
    // Show a new config; layers that were not there before drop into place
    function show(next) {
      config = next;
      const before = model ? new Set(model.children.map((c) => c.userData.key)) : null;
      const oldHeight = model?.userData.height;
      if (model) {
        scene.remove(model);
        model.traverse((o) => o.isInstancedMesh && o.dispose());
      }
      model = models[type].build(config, spread);
      falling = [];
      if (before && !reduceMotion) model.children.forEach((layer) => {
        if (before.has(layer.userData.key)) return;
        falling.push({ layer, y: layer.position.y });
        layer.position.y += 0.7;
      });
      scene.add(model);
      dirty = true;
      if (oldHeight === undefined) reset();
      else if (type === "burger" && Math.abs(model.userData.height - oldHeight) > 0.01) {
        // keep the viewing angle, refit the distance for the new height
        const direction = camera.position.clone().sub(controls.target).normalize();
        const { target, distance } = frame(camera, type, model.userData.height, camera.aspect);
        controls.target.copy(target);
        controls.minDistance = distance * 0.45;
        controls.maxDistance = distance * 1.7;
        camera.position.copy(target).addScaledVector(direction, distance * (canZoom ? 1 : 1.2));
        controls.update();
      }
    }
    function zoom(factor) {
      const offset = camera.position.clone().sub(controls.target);
      offset.setLength(T.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance));
      camera.position.copy(controls.target).add(offset);
      controls.update();
      dirty = true;
    }
    function turn(angle) {
      camera.position.sub(controls.target).applyAxisAngle(new T.Vector3(0, 1, 0), angle).add(controls.target);
      controls.update();
      dirty = true;
    }

    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    renderer.setAnimationLoop(() => {
      falling = falling.filter((f) => {
        f.layer.position.y += (f.y - f.layer.position.y) * 0.18;
        if (Math.abs(f.layer.position.y - f.y) > 0.004) return true;
        f.layer.position.y = f.y;
        return false;
      });
      // only redraw when something moved (saves battery)
      const moved = controls.update();
      if (moved || dirty || falling.length) renderer.render(scene, camera);
      dirty = falling.length > 0;
    });

    return {
      show, zoom, turn,
      dispose() {
        renderer.setAnimationLoop(null);
        observer.disconnect();
        controls.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
        renderer.domElement.remove();
      },
      reset() { reset(); },
      setSpread(value) { spread = value; show(config); },
      setAutoRotate(on) { controls.autoRotate = on; },
      get autoRotate() { return controls.autoRotate; },
      get layers() { return model.children.map((c) => c.userData.key); }
    };
  }

  // ---------- Preview pictures (cards, cart, publish dialog) ----------
  let shot = null;
  const pictures = new Map();
  function thumbnail(type, config) {
    const key = type + JSON.stringify(config);
    if (pictures.has(key)) return pictures.get(key);
    try {
      if (!shot) {
        const renderer = createRenderer();
        renderer.setSize(400, 300);
        shot = { renderer, scenes: {}, camera: new T.PerspectiveCamera(32, 4 / 3, 0.1, 100) };
      }
      const scene = (shot.scenes[type] ||= createScene(shot.renderer, type));
      const model = models[type].build(config);
      scene.add(model);
      frame(shot.camera, type, model.userData.height, 4 / 3);
      shot.renderer.render(scene, shot.camera);
      const url = shot.renderer.domElement.toDataURL("image/jpeg", 0.82);
      scene.remove(model);
      model.traverse((o) => o.isInstancedMesh && o.dispose());
      pictures.set(key, url);
      return url;
    } catch (error) {
      console.warn("3D preview unavailable:", error.message);
      return null;
    }
  }

  return { create, thumbnail };
})();
