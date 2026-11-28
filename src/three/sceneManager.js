import * as THREE from 'three';
import gsap from 'gsap';
import { createSunflower, createRose, createTulip } from './flowers.js';
import { createBirthdayCake } from './cake.js';
import { GardenParticles } from './particles.js';

/**
 * Custom Night-to-Golden-Hour Sky Dome Shader
 */
function createSkyDome() {
  const geo = new THREE.SphereGeometry(48, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uGoldenMix: { value: 0 }, // 0 = starry midnight, 1 = golden hour sunset
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uGoldenMix;
      varying vec3 vWorldPos;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);

        // Midnight palette
        vec3 nightTop = vec3(0.05, 0.03, 0.13);
        vec3 nightMid = vec3(0.14, 0.07, 0.25);
        vec3 nightHorizon = vec3(0.28, 0.12, 0.32);

        vec3 nightCol = mix(nightHorizon, nightMid, smoothstep(0.15, 0.55, h));
        nightCol = mix(nightCol, nightTop, smoothstep(0.55, 0.95, h));

        // Golden Hour palette
        vec3 goldTop = vec3(0.18, 0.14, 0.34);
        vec3 goldMid = vec3(0.62, 0.27, 0.44);
        vec3 goldHorizon = vec3(1.0, 0.68, 0.42);

        vec3 goldCol = mix(goldHorizon, goldMid, smoothstep(0.18, 0.58, h));
        goldCol = mix(goldCol, goldTop, smoothstep(0.58, 0.95, h));

        // Warm sun glow near horizon
        vec3 sunDir = normalize(vec3(0.28, 0.18, -0.94));
        float sunGlow = pow(max(dot(dir, sunDir), 0.0), 8.0);
        goldCol += vec3(1.0, 0.78, 0.45) * sunGlow * 0.55;

        vec3 col = mix(nightCol, goldCol, uGoldenMix);

        // Twinkling stars (strongest at midnight, softly visible in upper twilight)
        vec3 cell = floor(dir * 165.0);
        float starVal = hash(cell);
        if (starVal > 0.992 && h > 0.35) {
          float twinkle = 0.55 + 0.45 * sin(uTime * 2.4 + starVal * 120.0);
          float starFade = mix(1.0, 0.35, uGoldenMix);
          col += vec3(1.0, 0.94, 0.85) * twinkle * starFade * 0.9;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  return new THREE.Mesh(geo, mat);
}

/**
 * Soft Ambient Light Rays (Dreamy radial shafts)
 */
function createLightRays() {
  const group = new THREE.Group();
  const rayGeo = new THREE.PlaneGeometry(3.2, 24);

  for (let i = 0; i < 6; i++) {
    const rayMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xffd18c : 0xffa6c9,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const ray = new THREE.Mesh(rayGeo, rayMat);
    ray.position.set((i - 2.5) * 3.2, 4, -8 - (i % 3) * 1.5);
    ray.rotation.z = -0.35 + (i - 2.5) * 0.08;
    ray.userData.baseOpacity = 0.055 + (i % 2) * 0.025;
    ray.userData.phase = i * 0.9;
    group.add(ray);
  }

  return group;
}

export class SceneManager {
  constructor(canvas, onFlowerTap) {
    this.canvas = canvas;
    this.onFlowerTap = onFlowerTap;
    this.clock = new THREE.Clock();
    this.pointer = new THREE.Vector2(0, 0);
    this.targetPointer = new THREE.Vector2(0, 0);
    this.raycaster = new THREE.Raycaster();

    this.isUnlocked = false;
    this.activeStage = 'lock'; // lock | hero | garden | confession | wish
    this.interactiveFlowers = [];
    this.swayingGroups = [];

    this.cameraTargetPos = new THREE.Vector3(0, 0.7, 4.9);
    this.cameraLookTarget = new THREE.Vector3(0, 0.35, 0);
    this.currentLookAt = new THREE.Vector3(0, 0.35, 0);

    this._initRendererAndScene();
    this._initLights();
    this._initBouquetAndGarden();
    this._initCakeStage();
    this.particles = new GardenParticles(this.scene);

    this._bindEvents();
    this._animate();
  }

  _initRendererAndScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x1f112d, 0.024);

    const width = window.innerWidth;
    const height = window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 100);
    this.camera.position.copy(this.cameraTargetPos);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.skyDome = createSkyDome();
    this.scene.add(this.skyDome);

    this.lightRays = createLightRays();
    this.scene.add(this.lightRays);
  }

  _initLights() {
    this.ambientLight = new THREE.AmbientLight(0xffdfc4, 0.9);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(0xffd6a5, 0x3b1d4a, 0.95);
    this.scene.add(this.hemiLight);

    // Warm golden-hour key light
    this.sunLight = new THREE.DirectionalLight(0xffc98b, 1.9);
    this.sunLight.position.set(4, 7, 5);
    this.scene.add(this.sunLight);

    // Romantic rose rim light
    this.roseRimLight = new THREE.PointLight(0xff6b9d, 2.2, 18);
    this.roseRimLight.position.set(-4, 2.5, 3.5);
    this.scene.add(this.roseRimLight);

    // Soft golden fill near bouquet
    this.goldFillLight = new THREE.PointLight(0xffd166, 1.7, 16);
    this.goldFillLight.position.set(3.5, 1.2, 3.5);
    this.scene.add(this.goldFillLight);
  }

  _registerFlower(flower, basePos, baseRot, swaySpeed = 1.1, swayAmp = 0.05) {
    flower.position.copy(basePos);
    flower.rotation.set(baseRot.x, baseRot.y, baseRot.z);
    flower.userData.basePos = basePos.clone();
    flower.userData.baseRot = baseRot.clone();
    flower.userData.swaySpeed = swaySpeed;
    flower.userData.swayAmp = swayAmp;
    flower.userData.phase = Math.random() * Math.PI * 2;
    this.interactiveFlowers.push(flower);
    this.swayingGroups.push(flower);
    return flower;
  }

  _initBouquetAndGarden() {
    // 1. Central Hero Floating Bouquet (Lock Screen & Hero Stage)
    this.heroBouquet = new THREE.Group();
    this.scene.add(this.heroBouquet);

    const bouquetSpecs = [
      // Centerpiece Sunflower & Roses
      { type: 'sunflower', pos: [0, 0.55, 0], rot: [0.1, 0.05, 0], scale: 1.05 },
      { type: 'rose', variant: 'red', pos: [-0.95, 0.25, 0.35], rot: [0.15, 0.25, 0.22], scale: 1.0 },
      { type: 'rose', variant: 'pink', pos: [0.98, 0.22, 0.32], rot: [0.14, -0.25, -0.2], scale: 0.98 },
      { type: 'tulip', color: 0xff85a1, pos: [-0.52, 0.72, -0.35], rot: [0.1, 0.15, 0.12], scale: 1.02 },
      { type: 'tulip', color: 0xffb3c6, pos: [0.55, 0.68, -0.32], rot: [0.12, -0.15, -0.12], scale: 1.0 },
      // Outer lush framing blooms
      { type: 'sunflower', pos: [-1.75, -0.1, -0.4], rot: [0.18, 0.35, 0.28], scale: 0.84 },
      { type: 'sunflower', pos: [1.75, -0.05, -0.45], rot: [0.18, -0.35, -0.28], scale: 0.86 },
      { type: 'rose', variant: 'pink', pos: [-1.32, 0.75, -0.7], rot: [0.12, 0.3, 0.2], scale: 0.82 },
      { type: 'rose', variant: 'red', pos: [1.32, 0.75, -0.7], rot: [0.12, -0.3, -0.2], scale: 0.82 },
      { type: 'tulip', color: 0xff7096, pos: [0, -0.25, 0.65], rot: [0.22, 0, 0], scale: 0.86 },
    ];

    bouquetSpecs.forEach((spec, idx) => {
      let flower;
      if (spec.type === 'sunflower') {
        flower = createSunflower({ scale: spec.scale, stemHeight: 2.1 });
      } else if (spec.type === 'rose') {
        flower = createRose({ scale: spec.scale, stemHeight: 1.9, variant: spec.variant });
      } else {
        flower = createTulip({ scale: spec.scale, stemHeight: 1.9, colorHex: spec.color });
      }
      this._registerFlower(
        flower,
        new THREE.Vector3(...spec.pos),
        new THREE.Euler(...spec.rot),
        0.95 + (idx % 4) * 0.14,
        0.045
      );
      this.heroBouquet.add(flower);
    });

    // 2. Flanking Garden Blooms along lower scroll sections (Garden & Confession)
    this.gardenFlank = new THREE.Group();
    this.gardenFlank.position.set(0, -6.5, 0);
    this.scene.add(this.gardenFlank);

    const flankSpecs = [
      { type: 'sunflower', pos: [-3.4, 1.2, -1.2], rot: [0.15, 0.45, 0.15], scale: 0.95 },
      { type: 'rose', variant: 'red', pos: [3.4, 1.1, -1.1], rot: [0.15, -0.45, -0.15], scale: 0.95 },
      { type: 'tulip', color: 0xff8fab, pos: [-2.7, -1.5, -0.6], rot: [0.12, 0.35, 0.12], scale: 0.92 },
      { type: 'tulip', color: 0xffb3c6, pos: [2.7, -1.4, -0.6], rot: [0.12, -0.35, -0.12], scale: 0.92 },
      { type: 'rose', variant: 'pink', pos: [-3.5, -4.4, -1.0], rot: [0.16, 0.4, 0.14], scale: 0.96 },
      { type: 'sunflower', pos: [3.5, -4.2, -1.0], rot: [0.16, -0.4, -0.14], scale: 0.96 },
      { type: 'tulip', color: 0xff7096, pos: [-2.8, -6.4, -0.5], rot: [0.12, 0.3, 0.1], scale: 0.9 },
      { type: 'rose', variant: 'red', pos: [2.8, -6.4, -0.5], rot: [0.12, -0.3, -0.1], scale: 0.9 },
    ];

    flankSpecs.forEach((spec, idx) => {
      let flower;
      if (spec.type === 'sunflower') {
        flower = createSunflower({ scale: spec.scale, stemHeight: 2.3 });
      } else if (spec.type === 'rose') {
        flower = createRose({ scale: spec.scale, stemHeight: 2.1, variant: spec.variant });
      } else {
        flower = createTulip({ scale: spec.scale, stemHeight: 2.1, colorHex: spec.color });
      }
      this._registerFlower(
        flower,
        new THREE.Vector3(...spec.pos),
        new THREE.Euler(...spec.rot),
        1.0 + (idx % 3) * 0.15,
        0.055
      );
      this.gardenFlank.add(flower);
    });
  }

  _initCakeStage() {
    this.cakeGroup = createBirthdayCake();
    // Placed in the lower finale area so camera smoothly pans down to it
    this.cakeGroup.position.set(0, -16.8, 0.2);
    this.scene.add(this.cakeGroup);
  }

  /**
   * Bloom an interactive 3D flower & emit hearts/petals
   */
  bloomFlower(flowerRoot) {
    if (!flowerRoot || !flowerRoot.userData) return;

    const baseScale = flowerRoot.userData.baseScale || 1;
    gsap.killTweensOf(flowerRoot.scale);
    gsap.fromTo(
      flowerRoot.scale,
      { x: baseScale, y: baseScale, z: baseScale },
      {
        x: baseScale * 1.18,
        y: baseScale * 1.18,
        z: baseScale * 1.18,
        duration: 0.35,
        ease: 'back.out(2.4)',
        yoyo: true,
        repeat: 1,
      }
    );

    // Open petals outward with elastic spring
    const pivots = flowerRoot.userData.petalPivots || [];
    pivots.forEach((pivot) => {
      if (pivot.userData.baseRotY !== undefined) {
        gsap.to(pivot.rotation, {
          y: pivot.userData.baseRotY + pivot.userData.bloomOffset,
          duration: 0.45,
          ease: 'power2.out',
          onComplete: () => {
            gsap.to(pivot.rotation, {
              y: pivot.userData.baseRotY,
              duration: 1.1,
              ease: 'elastic.out(1, 0.5)',
            });
          },
        });
      }
      if (pivot.userData.baseRotX !== undefined) {
        gsap.to(pivot.rotation, {
          x: pivot.userData.baseRotX + pivot.userData.bloomOffset,
          duration: 0.45,
          ease: 'power2.out',
          onComplete: () => {
            gsap.to(pivot.rotation, {
              x: pivot.userData.baseRotX,
              duration: 1.1,
              ease: 'elastic.out(1, 0.5)',
            });
          },
        });
      }
    });

    const worldPos = new THREE.Vector3();
    flowerRoot.getWorldPosition(worldPos);
    worldPos.y += 0.25;
    this.particles.spawnFlowerBurst(worldPos, { count: 24, includeHearts: true, spread: 2.5 });
  }

  /**
   * Bloom all flowers matching a type ('sunflower' | 'rose' | 'tulip')
   */
  bloomByType(flowerType) {
    const matches = this.interactiveFlowers.filter((f) => f.userData.flowerType === flowerType);
    matches.forEach((flower, idx) => {
      window.setTimeout(() => this.bloomFlower(flower), idx * 70);
    });
  }

  /**
   * Midnight Countdown / Open Surprise Explosion & Sky Transition
   */
  triggerUnlockCelebration() {
    this.isUnlocked = true;

    // Sky transitions smoothly from starry night to golden hour
    gsap.to(this.skyDome.material.uniforms.uGoldenMix, {
      value: 1,
      duration: 2.8,
      ease: 'power2.inOut',
    });

    // Warm up ambient & directional golden sunlight
    gsap.to(this.sunLight, { intensity: 2.4, duration: 2.4 });
    gsap.to(this.scene.fog, { density: 0.016, duration: 2.4 });

    // Celebratory petal + heart explosion from bouquet center
    this.particles.spawnFlowerBurst(new THREE.Vector3(0, 0.6, 0.3), {
      count: 75,
      includeHearts: true,
      spread: 4.5,
    });

    // Bloom every flower in the hero bouquet
    this.heroBouquet.children.forEach((f, idx) => {
      window.setTimeout(() => this.bloomFlower(f), idx * 55);
    });

    // Smooth camera zoom out to reveal full hero garden
    this.setStage('hero');
  }

  /**
   * Update camera target smoothly based on current story section
   */
  setStage(stage) {
    this.activeStage = stage;
    const isMobile = window.innerWidth < 768;

    if (stage === 'lock') {
      this.cameraTargetPos.set(0, 0.7, isMobile ? 6.0 : 4.7);
      this.cameraLookTarget.set(0, 0.35, 0);
    } else if (stage === 'hero') {
      this.cameraTargetPos.set(0, 0.5, isMobile ? 7.4 : 5.8);
      this.cameraLookTarget.set(0, 0.1, 0);
    } else if (stage === 'garden') {
      this.cameraTargetPos.set(0, -5.8, isMobile ? 8.2 : 6.4);
      this.cameraLookTarget.set(0, -6.2, 0);
    } else if (stage === 'confession') {
      this.cameraTargetPos.set(0, -10.8, isMobile ? 8.4 : 6.6);
      this.cameraLookTarget.set(0, -11.2, 0);
    } else if (stage === 'wish') {
      this.cameraTargetPos.set(0, -15.3, isMobile ? 6.2 : 4.9);
      this.cameraLookTarget.set(0, -15.9, 0.2);
    }
  }

  /**
   * Blow out the "18" candles with smoke particles & grand heart/petal shower
   */
  blowOutCandles() {
    if (!this.cakeGroup.userData.candlesLit) return;
    this.cakeGroup.userData.candlesLit = false;

    const flames = this.cakeGroup.userData.flames || [];
    flames.forEach((flame) => {
      gsap.to(flame.scale, {
        x: 0.01,
        y: 0.01,
        z: 0.01,
        duration: 0.45,
        ease: 'power2.in',
        onComplete: () => {
          flame.visible = false;
        },
      });
    });

    gsap.to(this.cakeGroup.userData.candleLight, {
      intensity: 0.25,
      duration: 0.6,
    });

    // Smoke wisps from both wicks
    const wicks = this.cakeGroup.userData.wickWorldAnchors || [];
    wicks.forEach((wick) => {
      const wPos = new THREE.Vector3();
      wick.getWorldPosition(wPos);
      wPos.y += 0.06;
      this.particles.spawnCandleSmoke(wPos, 24);
    });

    // Grand celebratory heart & petal shower around the cake!
    const cakeCenter = this.cakeGroup.position.clone().add(new THREE.Vector3(0, 1.8, 0));
    this.particles.spawnFlowerBurst(cakeCenter, { count: 90, includeHearts: true, spread: 4.8 });
    window.setTimeout(() => {
      this.particles.spawnFlowerBurst(cakeCenter.clone().add(new THREE.Vector3(-1.1, 0.4, 0)), {
        count: 45,
        includeHearts: true,
        spread: 3.8,
      });
      this.particles.spawnFlowerBurst(cakeCenter.clone().add(new THREE.Vector3(1.1, 0.4, 0)), {
        count: 45,
        includeHearts: true,
        spread: 3.8,
      });
    }, 350);
  }

  relightCandles() {
    this.cakeGroup.userData.candlesLit = true;
    const flames = this.cakeGroup.userData.flames || [];
    flames.forEach((flame) => {
      flame.visible = true;
      gsap.to(flame.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 0.5,
        ease: 'back.out(2)',
      });
    });
    gsap.to(this.cakeGroup.userData.candleLight, {
      intensity: 2.8,
      duration: 0.6,
    });
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.setStage(this.activeStage);
    });

    const updatePointer = (clientX, clientY) => {
      this.targetPointer.x = (clientX / window.innerWidth) * 2 - 1;
      this.targetPointer.y = -(clientY / window.innerHeight) * 2 + 1;
    };

    window.addEventListener('pointermove', (e) => {
      updatePointer(e.clientX, e.clientY);
    });

    window.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches && e.touches[0]) {
          updatePointer(e.touches[0].clientX, e.touches[0].clientY);
        }
      },
      { passive: true }
    );

    // Click / Tap detection on 3D flowers
    let downPos = { x: 0, y: 0 };
    this.canvas.addEventListener('pointerdown', (e) => {
      downPos = { x: e.clientX, y: e.clientY };
    });

    this.canvas.addEventListener('pointerup', (e) => {
      const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      if (dist > 14) return; // ignore drags/scrolls

      const ndc = new THREE.Vector2(
        (e.clientX / window.innerWidth) * 2 - 1,
        -(e.clientY / window.innerHeight) * 2 + 1
      );
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.interactiveFlowers, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !obj.userData.interactiveFlower) {
          obj = obj.parent;
        }
        if (obj) {
          this.bloomFlower(obj);
          if (this.onFlowerTap) this.onFlowerTap(obj.userData.flowerType);
        }
      }
    });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // Smooth pointer parallax
    this.pointer.lerp(this.targetPointer, 0.06);

    // Update sky shader & light rays
    this.skyDome.material.uniforms.uTime.value = elapsed;
    this.lightRays.children.forEach((ray) => {
      ray.material.opacity =
        ray.userData.baseOpacity + Math.sin(elapsed * 0.7 + ray.userData.phase) * 0.02;
    });

    // Gentle sway for all flowers
    for (const flower of this.swayingGroups) {
      const d = flower.userData;
      const sway = Math.sin(elapsed * d.swaySpeed + d.phase) * d.swayAmp;
      const bob = Math.cos(elapsed * d.swaySpeed * 0.8 + d.phase) * 0.04;
      flower.rotation.z = d.baseRot.z + sway;
      flower.rotation.x = d.baseRot.x + sway * 0.5;
      flower.position.y = d.basePos.y + bob;
    }

    // Subtle rotation of hero bouquet responding to pointer
    this.heroBouquet.rotation.y = THREE.MathUtils.lerp(
      this.heroBouquet.rotation.y,
      this.pointer.x * 0.22 + Math.sin(elapsed * 0.28) * 0.08,
      0.05
    );
    this.heroBouquet.rotation.x = THREE.MathUtils.lerp(
      this.heroBouquet.rotation.x,
      -this.pointer.y * 0.1,
      0.05
    );

    // Rotate cake gently & flicker candle flames
    if (this.cakeGroup) {
      this.cakeGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.24 + this.pointer.x * 0.22;
      if (this.cakeGroup.userData.candlesLit) {
        const flames = this.cakeGroup.userData.flames || [];
        flames.forEach((flame, idx) => {
          const flicker = 1 + Math.sin(elapsed * 14 + idx * 2.1) * 0.12;
          flame.scale.set(0.95 + Math.cos(elapsed * 11) * 0.06, flicker, 0.95);
          flame.rotation.z = Math.sin(elapsed * 9 + idx) * 0.08;
        });
        this.cakeGroup.userData.candleLight.intensity =
          2.65 + Math.sin(elapsed * 12) * 0.35;
      }
    }

    // Smooth camera glide + subtle pointer parallax
    const parallaxCamPos = this.cameraTargetPos.clone();
    parallaxCamPos.x += this.pointer.x * 0.35;
    parallaxCamPos.y += this.pointer.y * 0.22;

    this.camera.position.lerp(parallaxCamPos, 0.055);
    this.currentLookAt.lerp(this.cameraLookTarget, 0.06);
    this.camera.lookAt(this.currentLookAt);

    // Keep sky dome & rays centered around camera vertical height
    this.skyDome.position.y = this.camera.position.y;
    this.lightRays.position.y = this.camera.position.y;

    // Update particles
    this.particles.update(dt, elapsed, this.camera.position.y);

    this.renderer.render(this.scene, this.camera);
  }
}
