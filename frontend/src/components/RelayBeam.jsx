import { useEffect, useRef } from 'react';
import {
  WebGLRenderer,
  PerspectiveCamera,
  Scene,
  BufferGeometry,
  Float32BufferAttribute,
  ShaderMaterial,
  Points,
  AdditiveBlending,
  Vector2,
} from 'three';

const vertexShader = `
  attribute float aSeed;
  attribute vec3 aSpread;
  attribute float aSize;
  attribute float aMix;
  uniform float uScroll;
  uniform float uTime;
  uniform float uPixelRatio;
  uniform vec2 uPointer;
  varying float vAlpha;
  varying float vMix;

  void main() {
    float t = fract(aSeed + uScroll * 1.65 + uTime * 0.016);
    float angle = t * 6.2831853 * 2.0;

    // Sweeping 3D ribbon path spanning top-to-bottom of viewport
    vec3 path = vec3(
      sin(angle * 0.5 + 0.35) * 3.6 + cos(angle * 1.25) * 0.75,
      (0.5 - t) * 11.5,
      cos(angle * 0.5) * 2.4 - 3.8 + sin(t * 6.2831853) * 1.2
    );

    // Subtle helical swirl around the 3D path
    float twist = angle * 2.0 + uTime * 0.35 + aSeed * 12.56637;
    float s = sin(twist);
    float c = cos(twist);
    vec3 offset = vec3(
      aSpread.x * c - aSpread.z * s,
      aSpread.y * 0.65,
      aSpread.x * s + aSpread.z * c
    );

    // Subtle scroll-velocity expansion feel
    vec3 pos = path + offset;
    pos.x += uPointer.x * (0.45 + 0.25 * sin(t * 3.14159));
    pos.y -= uPointer.y * 0.35;

    // Keep the ribbon in view on portrait screens without shrinking the dots.
    float aspect = projectionMatrix[1][1] / projectionMatrix[0][0];
    pos.x *= min(1.0, aspect / 1.4);

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float depth = max(1.0, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (11.5 / depth), 1.0, 5.5);

    float edgeFade = smoothstep(0.0, 0.12, t) * (1.0 - smoothstep(0.88, 1.0, t));
    float depthFade = 1.0 - smoothstep(3.0, 14.0, depth);
    vAlpha = edgeFade * depthFade * (0.32 + 0.45 * aMix);
    vMix = aMix;
  }
`;

const fragmentShader = `
  varying float vAlpha;
  varying float vMix;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;
    float glow = pow(1.0 - d, 1.85);
    vec3 forest = vec3(0.09, 0.18, 0.15);    // #172e26 forest glow
    vec3 emerald = vec3(0.573, 0.78, 0.667);     // #92c7aa sage
    vec3 mint = vec3(0.753, 0.855, 0.796); // #c0dacb secondary emerald
    vec3 col = vMix > 0.6 ? mix(emerald, mint, (vMix - 0.6) * 2.5) : mix(forest, emerald, vMix / 0.6);
    gl_FragColor = vec4(col, glow * vAlpha);
  }
`;

export default function RelayBeam() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

    const COUNT = 36000;

    let renderer;
    try {
      renderer = new WebGLRenderer({
        canvas,
        alpha: true,
        antialias: false,
        powerPreference: 'low-power',
      });
    } catch {
      return;
    }

    const scene = new Scene();
    const camera = new PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 40);
    camera.position.z = 5.2;

    const positions = new Float32Array(COUNT * 3);
    const seeds = new Float32Array(COUNT);
    const spreads = new Float32Array(COUNT * 3);
    const sizes = new Float32Array(COUNT);
    const mixes = new Float32Array(COUNT);

    for (let i = 0; i < COUNT; i++) {
      seeds[i] = Math.random();
      const radius = Math.pow(Math.random(), 1.65) * 1.15;
      const theta = Math.random() * Math.PI * 2;
      spreads[i * 3] = Math.cos(theta) * radius;
      spreads[i * 3 + 1] = (Math.random() - 0.5) * 0.65;
      spreads[i * 3 + 2] = Math.sin(theta) * radius;
      sizes[i] = 0.75 + Math.pow(Math.random(), 2.2) * 2.1;
      mixes[i] = Math.random() > 0.22 ? 0.55 + Math.random() * 0.45 : Math.random() * 0.4;
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('aSeed', new Float32BufferAttribute(seeds, 1));
    geometry.setAttribute('aSpread', new Float32BufferAttribute(spreads, 3));
    geometry.setAttribute('aSize', new Float32BufferAttribute(sizes, 1));
    geometry.setAttribute('aMix', new Float32BufferAttribute(mixes, 1));

    const pointer = new Vector2(0, 0);
    const targetPointer = new Vector2(0, 0);
    const uniforms = {
      uScroll: { value: 0 },
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
      uPointer: { value: pointer },
    };

    const material = new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });

    const points = new Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);

    let frameInterval;
    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const compact = w < 768;
      // Bound the cost of the full-screen transparent layer on high-DPI displays.
      const dpr = Math.min(window.devicePixelRatio || 1, compact ? 1 : 1.5, Math.sqrt(2000000 / (w * h)));
      geometry.setDrawRange(0, compact ? 14000 : COUNT);
      frameInterval = 1000 / (compact ? 20 : 30);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      uniforms.uPixelRatio.value = dpr;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    let targetScroll = 0;
    let currentScroll = 0;
    let resumeAt = 0;
    const onScroll = (event) => {
      // Keep the last particle frame behind the event list during native scrolling.
      if (event && canvas.closest('[data-page="events"]')) {
        resumeAt = performance.now() + 140;
        return;
      }
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      targetScroll = Math.min(1, Math.max(0, window.scrollY / max));
    };
    const onPointerMove = (e) => {
      targetPointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      targetPointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    resize();
    onScroll();
    currentScroll = targetScroll;

    let raf = 0;
    let last = performance.now();
    const tick = (now) => {
      raf = requestAnimationFrame(tick);
      // Leave frame budget for scrolling and foreground animations.
      if (now < resumeAt || now - last < frameInterval - 1) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      uniforms.uTime.value += dt;
      currentScroll += (targetScroll - currentScroll) * (1 - Math.pow(0.92, dt * 60));
      uniforms.uScroll.value = currentScroll;
      pointer.x += (targetPointer.x - pointer.x) * (1 - Math.pow(0.94, dt * 60));
      pointer.y += (targetPointer.y - pointer.y) * (1 - Math.pow(0.94, dt * 60));
      renderer.render(scene, camera);
    };
    // A focused form or open modal keeps the last frame, without a render loop.
    const updatePlayback = () => {
      cancelAnimationFrame(raf);
      canvas.hidden = reduced.matches;
      if (document.hidden || reduced.matches ||
          document.activeElement?.matches('input, textarea, select, [contenteditable="true"]') ||
          document.querySelector('dialog[open]')) return;
      last = performance.now() - frameInterval;
      raf = requestAnimationFrame(tick);
    };
    const onResize = () => {
      resize();
      onScroll();
      updatePlayback();
    };
    updatePlayback();
    reduced.addEventListener('change', updatePlayback);
    document.addEventListener('visibilitychange', updatePlayback);
    document.addEventListener('focusin', updatePlayback);
    document.addEventListener('focusout', updatePlayback);
    document.addEventListener('toggle', updatePlayback, true);
    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      cancelAnimationFrame(raf);
      reduced.removeEventListener('change', updatePlayback);
      document.removeEventListener('visibilitychange', updatePlayback);
      document.removeEventListener('focusin', updatePlayback);
      document.removeEventListener('focusout', updatePlayback);
      document.removeEventListener('toggle', updatePlayback, true);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={canvasRef} className="relay-canvas" aria-hidden="true" />;
}
