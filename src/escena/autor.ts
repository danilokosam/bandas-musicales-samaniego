import * as THREE from 'three';

/**
 * El creador del sitio: su ilustración sobre una malla que se deforma.
 * Respira, parpadea, inclina la cabeza hacia el puntero y toma fotos con flash.
 * Las coordenadas son los píxeles de la ilustración (500 × 500, y hacia abajo).
 */
const VERTICE = /* glsl */ `
  uniform float uT;
  uniform vec2 uMira;
  uniform float uFoto;
  varying vec2 vUv;
  varying vec2 vP;
  void main() {
    vUv = uv;
    vec2 p = vec2(uv.x, 1. - uv.y) * 500.;
    vP = p;
    float aire = sin(uT * 1.9);
    float torso = smoothstep(455., 250., p.y);
    p.x += (p.x - 240.) * aire * 0.008 * torso;
    p.y -= aire * 2.2 * torso;
    p.x += (uMira.x * 7. + sin(uT * 0.8) * 2.) * torso;
    // Cabeza: gira sobre el cuello.
    float cabeza = smoothstep(196., 158., p.y);
    float a = (uMira.x * 0.085 + sin(uT * 1.1) * 0.025) * cabeza;
    vec2 c = p - vec2(240., 186.);
    p = vec2(240., 186.) + mat2(cos(a), sin(a), -sin(a), cos(a)) * c;
    p.y += uMira.y * 3. * cabeza;
    // El pelo se mece más hacia las puntas.
    float pelo = smoothstep(105., 25., p.y);
    p.x += sin(uT * 2.3 + p.y * 0.05) * 2.6 * pelo;
    // El celular sube un poco al disparar.
    p.y -= uFoto * 7. * exp(-dot(vP - vec2(222., 215.), vP - vec2(222., 215.)) / 2600.);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x - 240., -p.y, 0., 1.);
  }
`;
const FRAGMENTO = /* glsl */ `
  uniform sampler2D uImagen;
  uniform float uParpado;
  varying vec2 vUv;
  varying vec2 vP;
  void main() {
    vec4 c = texture2D(uImagen, vUv);
    for (int i = 0; i < 2; i++) {
      vec2 d = vP - vec2(i == 0 ? 226. : 267., 117.);
      float dentro = 1. - smoothstep(0.85, 1.05, length(d / vec2(11., 10.)));
      float borde = -10. + 17. * uParpado;
      float tapa = dentro * step(0.01, uParpado) * (1. - smoothstep(borde - 0.5, borde + 0.5, d.y));
      c.rgb = mix(c.rgb, vec3(0.992, 0.835, 0.635), tapa);
      c.rgb = mix(c.rgb, vec3(0.09, 0.04, 0.03), dentro * step(0.01, uParpado) * (1. - smoothstep(0.8, 1.8, abs(d.y - borde))));
    }
    gl_FragColor = c;
  }
`;
const DESTELLO = /* glsl */ `
  uniform float uFoto;
  varying vec2 vUv;
  void main() {
    vec2 d = abs(vUv - 0.5) * 2.;
    float rayos = 0.02 / (d.x * d.y * 9. + 0.012) * (1. - smoothstep(0., 1., length(d)));
    float a = clamp(rayos + exp(-length(d) * 5.) * 1.5, 0., 1.) * uFoto;
    gl_FragColor = vec4(vec3(1.), a);
  }
`;
const COLORES = ['#f0327c', '#19a06b', '#4f7bff', '#fbf8ec', '#d8431f'];

export async function animarAutor(boton: HTMLElement) {
  const imagen = await new THREE.TextureLoader().loadAsync('/danilokosam.webp');
  const lienzo = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const escena = new THREE.Scene();
  const camara = new THREE.OrthographicCamera(-250, 250, 30, -452, -100, 100);

  // Estrella de la plaza, girando detrás.
  const forma = new THREE.Shape();
  for (let i = 0; i < 32; i++) {
    const r = i % 2 ? 150 : 215;
    const a = (i / 32) * Math.PI * 2;
    forma[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  const estrella = new THREE.Mesh(new THREE.ShapeGeometry(forma), new THREE.MeshBasicMaterial({ color: '#f0327c' }));
  const centro = new THREE.Mesh(new THREE.CircleGeometry(132, 64), new THREE.MeshBasicMaterial({ color: '#fbf8ec' }));
  estrella.position.set(0, -205, -50);
  centro.position.set(0, -205, -49);
  escena.add(estrella, centro);

  const N = 46;
  const papel = new THREE.InstancedMesh(new THREE.PlaneGeometry(9, 14), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N);
  papel.frustumCulled = false;
  const hojas = Array.from({ length: N }, (_, i) => {
    papel.setColorAt(i, new THREE.Color(COLORES[i % COLORES.length]));
    return { x: Math.random(), y: Math.random() * 520, v: 22 + Math.random() * 30, g: Math.random() * 6 };
  });
  escena.add(papel);

  const u = {
    uT: { value: 0 },
    uMira: { value: new THREE.Vector2() },
    uFoto: { value: 0 },
    uParpado: { value: 0 },
    uImagen: { value: imagen },
  };
  const figura = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1, 50, 50),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERTICE, fragmentShader: FRAGMENTO, transparent: true, depthTest: false }),
  );
  figura.frustumCulled = false;
  figura.renderOrder = 1;
  const destello = new THREE.Mesh(
    new THREE.PlaneGeometry(330, 330),
    new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: DESTELLO,
      transparent: true,
      depthTest: false,
    }),
  );
  destello.position.set(-4, -178, 10);
  destello.renderOrder = 2;
  escena.add(figura, destello);

  let ancho = 500;
  const medir = () => {
    const { clientWidth: w, clientHeight: h } = boton;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    ancho = (482 * w) / h;
    camara.left = -ancho / 2;
    camara.right = ancho / 2;
    camara.updateProjectionMatrix();
  };

  const mira = new THREE.Vector2();
  addEventListener('pointermove', (e) => {
    const r = boton.getBoundingClientRect();
    mira.set((e.clientX - r.left - r.width / 2) / innerWidth, (e.clientY - r.top - r.height * 0.25) / innerHeight).clampScalar(-1, 1);
  }, { passive: true });

  let proximaFoto = 1.4;
  boton.addEventListener('click', () => (proximaFoto = 0));

  let parpadeo = -2;
  let antes = 0;
  const giro = new THREE.Object3D();
  const cuadro = (ms: number) => {
    const dt = Math.min(0.05, (ms - antes) / 1000);
    antes = ms;
    const t = (u.uT.value += dt);
    u.uMira.value.lerp(mira, 1 - Math.exp(-6 * dt));
    if ((parpadeo += dt) > 0.24) parpadeo = -1.6 - Math.random() * 2.8;
    u.uParpado.value = parpadeo > 0 ? Math.sin((parpadeo / 0.24) * Math.PI) : 0;
    u.uFoto.value *= Math.exp(-4.5 * dt);
    if ((proximaFoto -= dt) <= 0) {
      u.uFoto.value = 1;
      proximaFoto = 6 + Math.random() * 3;
    }
    estrella.rotation.z = t * 0.16;
    estrella.scale.setScalar(1 + u.uFoto.value * 0.09);
    hojas.forEach((h, i) => {
      h.y = (h.y + h.v * dt) % 520;
      giro.position.set((h.x - 0.5) * ancho + Math.sin(t + h.g) * 12, 40 - h.y, -20);
      giro.rotation.set(t * 1.7 + h.g, t * 1.1 + h.g, h.g);
      giro.updateMatrix();
      papel.setMatrixAt(i, giro.matrix);
    });
    papel.instanceMatrix.needsUpdate = true;
    renderer.render(escena, camara);
  };

  medir();
  new ResizeObserver(medir).observe(boton);
  boton.append(lienzo);
  boton.classList.add('vivo');
  // Solo trabaja mientras está a la vista.
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? cuadro : null)).observe(boton);
}
