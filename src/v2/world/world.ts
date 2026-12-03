// «Ала-Тоо» — 3D-мир Digital Detective: ночные горы, юрта-штаб, сеть мошенников в небе.
// Всё процедурное: без загрузки моделей, быстро на телефоне.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// ---------- шум ----------
function hash(x: number, y: number) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x: number, y: number) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function ridged(x: number, y: number, oct = 5) {
  let s = 0, amp = 0.5, f = 1;
  for (let i = 0; i < oct; i++) { const n = 1 - Math.abs(vnoise(x * f, y * f) * 2 - 1); s += n * n * amp; f *= 2.03; amp *= 0.5; }
  return s;
}

// ---------- канвас-текстуры ----------
function glowTexture(inner = "rgba(255,220,170,1)", outer = "rgba(255,140,90,0)") {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const g = c.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, inner.replace(/[\d.]+\)$/, "0.55)")); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** Войлок юрты с красным орнаментом «кочкор мүйүз». */
function yurtTexture() {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256; const g = c.getContext("2d")!;
  g.fillStyle = "#efe6d6"; g.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 4000; i++) { g.fillStyle = `rgba(120,100,80,${Math.random() * 0.05})`; g.fillRect(Math.random() * 1024, Math.random() * 256, 2, 2); }
  g.fillStyle = "#8f1430"; g.fillRect(0, 150, 1024, 64);
  g.strokeStyle = "#f3d9b0"; g.lineWidth = 5; g.lineCap = "round";
  for (let x = 0; x < 1024; x += 64) { // бараньи рога
    g.beginPath(); g.moveTo(x + 32, 206); g.lineTo(x + 32, 178);
    g.arc(x + 22, 178, 10, 0, Math.PI, true); g.arc(x + 17, 178, 5, Math.PI, 0, false);
    g.moveTo(x + 32, 178); g.arc(x + 42, 178, 10, Math.PI, 0, false); g.arc(x + 47, 178, 5, 0, Math.PI, true); g.stroke();
  }
  g.fillStyle = "#3a1f14"; for (let x = 0; x < 1024; x += 24) g.fillRect(x, 0, 3, 140); // решётка кереге (тень)
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function nodeTexture(icon: string, label: string, state: "locked" | "open" | "solved") {
  const c = document.createElement("canvas"); c.width = 512; c.height = 360; const g = c.getContext("2d")!;
  const col = state === "solved" ? "255,214,140" : state === "open" ? "255,90,110" : "150,155,200";
  const gr = g.createRadialGradient(256, 150, 20, 256, 150, 150); gr.addColorStop(0, `rgba(${col},.75)`); gr.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 512, 300);
  g.beginPath(); g.arc(256, 150, 74, 0, Math.PI * 2); g.fillStyle = state === "locked" ? "rgba(30,30,60,.92)" : "rgba(20,14,40,.95)"; g.fill();
  g.lineWidth = 8; g.strokeStyle = `rgb(${col})`; g.stroke();
  g.font = "84px 'Apple Color Emoji','Segoe UI Emoji',sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.globalAlpha = state === "locked" ? 0.35 : 1; g.fillText(state === "locked" ? "🔒" : icon, 256, 156); g.globalAlpha = 1;
  g.font = "700 40px -apple-system, 'Segoe UI', Roboto, sans-serif"; g.fillStyle = state === "locked" ? "rgba(200,205,240,.55)" : "#fff";
  g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 10; g.fillText(label, 256, 300);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export type NodeInfo = { icon: string; label: string };
export type WorldOpts = { mobile: boolean; nodes: NodeInfo[]; night?: boolean };

export class AlaTooWorld {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private composer?: EffectComposer;
  private clock = new THREE.Clock();
  private raf = 0;
  private nodes: { sprite: THREE.Sprite; info: NodeInfo; state: string; base: THREE.Vector3 }[] = [];
  private threads: THREE.Mesh[] = [];
  private threadTarget: number[] = [];
  private threadP: number[] = [];
  private fireflies!: THREE.Points;
  private sky!: THREE.Mesh;
  private camPos = new THREE.Vector3(0, 3.2, 15);
  private camLook = new THREE.Vector3(0, 3.5, 0);
  private wantPos = this.camPos.clone();
  private wantLook = this.camLook.clone();
  private tilt = new THREE.Vector2();
  private tiltSm = new THREE.Vector2();
  private visible = true;
  private lastView: "overview" | "yurt" | number = "overview";
  private win?: { door: THREE.MeshStandardMaterial; light: THREE.PointLight; spill: THREE.SpriteMaterial; halo: THREE.SpriteMaterial; tunduk: THREE.MeshStandardMaterial };
  /** Ночь: одно светящееся окно. 0 — холодный свет экрана, 1 — тёплый (Тимур). */
  setWarmth(w: number) {
    if (!this.win) return;
    const c = new THREE.Color(0x3a6fd8).lerp(new THREE.Color(0xff8a3d), Math.max(0, Math.min(1, w)));
    this.win.door.color.copy(c); this.win.door.emissive.copy(c); this.win.door.emissiveIntensity = 1.6 + w * 1.2;
    this.win.light.color.copy(c); this.win.light.intensity = 5 + w * 7;
    this.win.spill.color.copy(c); this.win.halo.color.copy(c); this.win.halo.opacity = 0.25 + w * 0.4;
    this.win.tunduk.emissive.copy(c); this.win.tunduk.emissiveIntensity = 0.6 + w;
  }
  private onVis = () => { this.visible = document.visibilityState === "visible"; };

  constructor(private canvas: HTMLCanvasElement, private opts: WorldOpts) {
    const mobile = opts.mobile;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, powerPreference: "high-performance", alpha: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.6 : 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = opts.night ? 0.9 : 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
    this.scene.fog = new THREE.FogExp2(opts.night ? 0x05060b : 0x2a2160, opts.night ? 0.016 : 0.011);
    this.build();
    this.resize();
    if (!mobile) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(512, 512), 0.55, 0.6, 0.72));
      this.composer.addPass(new OutputPass());
    }
    document.addEventListener("visibilitychange", this.onVis);
    this.loop();
  }

  private build() {
    const S = this.scene;
    // небо: градиент + звёзды + мерцание в шейдере
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: { value: 0 } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec3 vP; uniform float uTime;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.55); }
        void main(){
          float y = vP.y;
          vec3 zen = vec3(.035,.03,.12), mid = vec3(.16,.11,.38), hor = vec3(.55,.33,.62), warm = vec3(1.,.55,.42);
          ${this.opts.night ? "zen = vec3(.006,.008,.018); mid = vec3(.018,.022,.045); hor = vec3(.05,.055,.09); warm = vec3(.12,.1,.12);" : ""}
          vec3 c = mix(hor, mid, smoothstep(-.02, .22, y)); c = mix(c, zen, smoothstep(.2, .75, y));
          c += warm * .35 * exp(-abs(y) * 14.) * smoothstep(.0, .6, -vP.z);
          vec2 uv = vec2(atan(vP.z, vP.x) * 80., asin(vP.y) * 80.);
          vec2 id = floor(uv); float r = h(id);
          if (r > .985 && y > .05) { vec2 f = fract(uv) - .5; float d = length(f);
            float tw = .6 + .4 * sin(uTime * (1. + r * 3.) + r * 40.); c += vec3(1.,.95,.9) * smoothstep(.12, .0, d) * tw * smoothstep(.05, .3, y); }
          // лёгкое «северное» свечение
          float a = sin(vP.x * 6. + uTime * .08) * .5 + .5; c += vec3(.25,.6,.7) * .06 * a * smoothstep(.15,.35,y) * smoothstep(.6,.35,y);
          gl_FragColor = vec4(c, 1.); }`,
    }));
    S.add(this.sky);
    // луна
    const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,245,225,1)", "rgba(200,190,255,0)"), depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    moon.position.set(-38, 34, -120); moon.scale.set(26, 26, 1); S.add(moon);
    const moonCore = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), new THREE.MeshBasicMaterial({ color: 0xfff6e8, fog: false }));
    moonCore.position.copy(moon.position).add(new THREE.Vector3(0, 0, 1)); moonCore.lookAt(0, 3, 15); S.add(moonCore);

    // свет: лунный ключ + холодный заполняющий + тёплый от юрты
    const NL = this.opts.night ? 0.22 : 1;
    const hemi = new THREE.HemisphereLight(this.opts.night ? 0x4a5a8a : 0x8a7cff, 0x1a1030, 0.9 * NL); S.add(hemi);
    const moonLight = new THREE.DirectionalLight(this.opts.night ? 0xaab8e0 : 0xd4ccff, 2.6 * NL * 1.3); moonLight.position.set(-30, 40, -20); S.add(moonLight);
    const rim = new THREE.DirectionalLight(0xff9ec0, 1.1 * NL * 0.4); rim.position.set(40, 18, -60); S.add(rim);
    const front = new THREE.DirectionalLight(0x6f86ff, 0.55 * NL); front.position.set(5, 10, 30); S.add(front);

    // горы: три гребня, плоские грани (аниме-лоуполи), снег по высоте
    const ridge = (z: number, width: number, height: number, seed: number, rock: THREE.Color, snowAt: number, segs: number) => {
      const geo = new THREE.PlaneGeometry(width, height * 2.2, segs, Math.round(segs / 4));
      const pos = geo.attributes.position; const colors: number[] = [];
      const snow = new THREE.Color(0xe9e6ff), r2 = rock.clone();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y0 = pos.getY(i);
        const t = (y0 / (height * 2.2)) + 0.5; // 0 низ … 1 верх
        const center = Math.exp(-Math.pow(x / (width * 0.32), 2));
        const hgt = ridged(x * 0.06 + seed, seed * 1.7, 5) * height * (0.55 + 0.75 * center);
        const yy = Math.min(t, 0.999) * hgt;
        pos.setXYZ(i, x, yy, (1 - t) * 4 * Math.sin(x * 0.2 + seed));
        const c = yy > snowAt + vnoise(x * 0.3, seed) * 1.6 ? snow : r2.clone().multiplyScalar(0.65 + 0.5 * t);
        colors.push(c.r, c.g, c.b);
      }
      geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.92, metalness: 0 }));
      m.position.set(0, -0.2, z); S.add(m); return m;
    };
    ridge(-95, 320, 46, 3.1, new THREE.Color(0x4a3f8c), 26, 140);
    ridge(-55, 240, 28, 7.7, new THREE.Color(0x352f78), 17, 120);
    ridge(-28, 160, 11, 12.4, new THREE.Color(0x1f1b4a), 9.5, 100);

    // долина
    const gGeo = new THREE.PlaneGeometry(160, 90, 80, 40); gGeo.rotateX(-Math.PI / 2);
    const gp = gGeo.attributes.position; const gc: number[] = [];
    for (let i = 0; i < gp.count; i++) {
      const x = gp.getX(i), z = gp.getZ(i);
      const y = (vnoise(x * 0.08, z * 0.08) - 0.5) * 1.6 * Math.min(1, Math.hypot(x, z - 2) / 10);
      gp.setY(i, y);
      const c = new THREE.Color(0x1d2a52).lerp(new THREE.Color(0x2c4a5e), vnoise(x * 0.2, z * 0.2) * 0.6);
      gc.push(c.r, c.g, c.b);
    }
    gGeo.setAttribute("color", new THREE.Float32BufferAttribute(gc, 3)); gGeo.computeVertexNormals();
    const ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
    ground.position.set(0, 0, -10); S.add(ground);
    // река: светящаяся лента
    const riverPts = Array.from({ length: 12 }, (_, i) => new THREE.Vector3(-40 + i * 7, 0.08, -26 + Math.sin(i * 0.9) * 4 + i * 1.6));
    const river = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(riverPts), 120, 0.35, 6), new THREE.MeshBasicMaterial({ color: 0x7fb8ff, transparent: true, opacity: 0.45 }));
    river.scale.y = 0.15; S.add(river);

    // юрта-штаб
    const yurt = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.05, 48, 1, true), new THREE.MeshStandardMaterial({ map: yurtTexture(), roughness: 0.95, side: THREE.DoubleSide }));
    wall.position.y = 0.52; yurt.add(wall);
    const roofProfile = [new THREE.Vector2(1.62, 0), new THREE.Vector2(1.4, 0.25), new THREE.Vector2(0.9, 0.62), new THREE.Vector2(0.38, 0.82), new THREE.Vector2(0.3, 0.84)];
    const roof = new THREE.Mesh(new THREE.LatheGeometry(roofProfile, 48), new THREE.MeshStandardMaterial({ color: 0xe8ddca, roughness: 0.9, side: THREE.DoubleSide }));
    roof.position.y = 1.04; yurt.add(roof);
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.53, 0.05, 6, 64), new THREE.MeshStandardMaterial({ color: 0x8f1430, roughness: 0.6 }));
    band.rotation.x = Math.PI / 2; band.position.y = 1.05; yurt.add(band);
    const tunduk = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 32), new THREE.MeshStandardMaterial({ color: 0xffb36b, emissive: 0xff8a3d, emissiveIntensity: 2.4 }));
    tunduk.rotation.x = Math.PI / 2; tunduk.position.y = 1.87; yurt.add(tunduk);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.78), new THREE.MeshStandardMaterial({ color: 0xffb070, emissive: 0xff9a4a, emissiveIntensity: 3 }));
    door.position.set(0, 0.4, 1.505); yurt.add(door);
    const doorLight = new THREE.PointLight(0xffa860, 14, 10, 1.6); doorLight.position.set(0, 0.7, 2.2); yurt.add(doorLight);
    const spill = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,170,100,.9)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    spill.position.set(0, 0.6, 1.7); spill.scale.set(5, 3.2, 1); yurt.add(spill);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture("rgba(255,190,120,.8)"), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.position.y = 2.1; halo.scale.set(2.6, 2.6, 1); yurt.add(halo);

    yurt.position.set(0, 0, 2); yurt.rotation.y = 0.15; S.add(yurt);
    this.win = { door: door.material as THREE.MeshStandardMaterial, light: doorLight, spill: spill.material, halo: halo.material, tunduk: tunduk.material as THREE.MeshStandardMaterial };
    if (this.opts.night) { river.visible = false; moonCore.visible = false; moon.scale.set(14, 14, 1); this.setWarmth(0); }

    // светлячки
    const N = this.opts.mobile ? 140 : 260; const fp = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) { fp[i * 3] = (Math.random() - 0.5) * 30; fp[i * 3 + 1] = Math.random() * 5 + 0.2; fp[i * 3 + 2] = (Math.random() - 0.5) * 24 - 2; }
    const fg = new THREE.BufferGeometry(); fg.setAttribute("position", new THREE.BufferAttribute(fp, 3));
    this.fireflies = new THREE.Points(fg, new THREE.PointsMaterial({ size: 0.16, map: glowTexture("rgba(255,230,150,1)"), color: 0xffe0a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    if (!this.opts.night) S.add(this.fireflies);

    // сеть мошенников: узлы в небе над долиной
    const narrow = (this.canvas.clientWidth || innerWidth) / (this.canvas.clientHeight || innerHeight) < 0.8;
    const base = narrow
      ? [new THREE.Vector3(-3.4, 5.4, -3), new THREE.Vector3(-1.4, 8.6, -6), new THREE.Vector3(1.9, 6.9, -5), new THREE.Vector3(3.2, 10.2, -8)]
      : [new THREE.Vector3(-6.5, 6.2, -4), new THREE.Vector3(-2.2, 8.2, -7), new THREE.Vector3(2.4, 7.4, -6), new THREE.Vector3(6.6, 9.2, -9)];
    this.opts.nodes.forEach((info, i) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: nodeTexture(info.icon, info.label, "locked"), transparent: true, depthWrite: false }));
      sp.scale.set(3.4, 2.4, 1); sp.position.copy(base[i]); S.add(sp);
      this.nodes.push({ sprite: sp, info, state: "locked", base: base[i].clone() });
    });
    // нити: от юрты к первому узлу и между узлами
    const anchors = [new THREE.Vector3(0, 2.2, 2), ...base];
    for (let i = 0; i < anchors.length - 1; i++) {
      const a = anchors[i], b = anchors[i + 1];
      const mid = a.clone().lerp(b, 0.5).add(new THREE.Vector3(0, -1.1, 0.6));
      const geo = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 64, 0.045, 6);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xff2e55, transparent: true, opacity: 0.95 }));
      geo.setDrawRange(0, 0); S.add(m); this.threads.push(m); this.threadTarget.push(0); this.threadP.push(0);
    }
  }

  /** progress — сколько глав раскрыто (0..4); current — подсвеченный узел или -1. */
  setProgress(progress: number, current: number) {
    this.nodes.forEach((n, i) => {
      const state = i < progress ? "solved" : i === current ? "open" : "locked";
      if (state !== n.state) { n.state = state; (n.sprite.material as THREE.SpriteMaterial).map?.dispose(); (n.sprite.material as THREE.SpriteMaterial).map = nodeTexture(n.info.icon, n.info.label, state as "locked"); (n.sprite.material as THREE.SpriteMaterial).needsUpdate = true; }
    });
    const lit = Math.max(progress, current + 1);
    this.threads.forEach((_, i) => { this.threadTarget[i] = i < lit ? 1 : 0; });
  }

  view(mode: "overview" | "yurt" | number) {
    const narrow = this.camera.aspect < 0.8;
    if (mode === "overview") { if (narrow) { this.wantPos.set(0, 2.6, 12); this.wantLook.set(0, 4.4, -2); } else { this.wantPos.set(0, 3.4, 15.5); this.wantLook.set(0, 4.2, -2); } }
    else if (mode === "yurt") { this.wantPos.set(0, 1.0, 4.6); this.wantLook.set(0, 0.6, 2); }
    else { const n = this.nodes[mode]?.base; if (n) { this.wantPos.set(n.x * (narrow ? 0.8 : 0.55), n.y - 1.6, n.z + (narrow ? 8 : 9.5)); this.wantLook.copy(n).add(new THREE.Vector3(0, -0.6, 0)); } }
    this.lastView = mode;
  }
  setTilt(x: number, y: number) { this.tilt.set(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))); }

  resize() {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.8 ? 62 : 50; // на узком экране шире угол
    this.camera.updateProjectionMatrix(); this.composer?.setSize(w, h); this.view(this.lastView);
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.visible) return;
    const dt = Math.min(0.05, this.clock.getDelta()), t = this.clock.elapsedTime;
    (this.sky.material as THREE.ShaderMaterial).uniforms.uTime.value = t;
    // камера: плавный полёт + дыхание + наклон телефона
    const k = 1 - Math.pow(0.0015, dt);
    this.camPos.lerp(this.wantPos, k * 0.9); this.camLook.lerp(this.wantLook, k);
    this.tiltSm.lerp(this.tilt, 1 - Math.pow(0.02, dt));
    const sway = new THREE.Vector3(Math.sin(t * 0.13) * 0.35 + this.tiltSm.x * 2.2, Math.sin(t * 0.21) * 0.12 - this.tiltSm.y * 1.2, 0);
    this.camera.position.copy(this.camPos).add(sway);
    this.camera.lookAt(this.camLook);
    // светлячки
    const p = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Math.sin(t * 0.8 + i) * 0.003);
    p.needsUpdate = true;
    // узлы парят и пульсируют
    this.nodes.forEach((n, i) => {
      n.sprite.position.set(n.base.x, n.base.y + Math.sin(t * 0.9 + i) * 0.18, n.base.z);
      const big = this.camera.aspect < 0.8 ? 1.35 : 1; const s = (n.state === "open" ? 1 + Math.sin(t * 3) * 0.07 : 1) * big; n.sprite.scale.set(3.4 * s, 2.4 * s, 1);
    });
    // нити «прорисовываются»
    this.threads.forEach((m, i) => {
      const g = m.geometry as THREE.TubeGeometry; const total = g.index ? g.index.count : 0;
      this.threadP[i] += (this.threadTarget[i] - this.threadP[i]) * Math.min(1, dt * 1.4);
      g.setDrawRange(0, Math.floor((this.threadP[i] * total) / 6) * 6);
      (m.material as THREE.MeshBasicMaterial).opacity = 0.75 + Math.sin(t * 4 + i) * 0.2;
    });
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf); document.removeEventListener("visibilitychange", this.onVis);
    this.scene.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose?.(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); }); });
    this.composer?.dispose(); this.renderer.dispose();
  }
}
