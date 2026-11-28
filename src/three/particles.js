import * as THREE from 'three';

/**
 * Particle Systems:
 * 1. Ambient Glowing Golden Pollen / Fireflies
 * 2. Falling 3D Flower Petals
 * 3. Burst System: Hearts, Petals, Golden Sparkles & Candle Smoke Wisps
 */

function createSoftCircleTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 250, 224, 1)');
  grad.addColorStop(0.35, 'rgba(255, 214, 128, 0.75)');
  grad.addColorStop(1, 'rgba(255, 160, 90, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function createHeartGeometry() {
  const shape = new THREE.Shape();
  const x = 0;
  const y = 0;
  shape.moveTo(x, y + 0.06);
  shape.bezierCurveTo(x, y + 0.14, x - 0.12, y + 0.14, x - 0.12, y + 0.04);
  shape.bezierCurveTo(x - 0.12, y - 0.05, x, y - 0.1, x, y - 0.15);
  shape.bezierCurveTo(x, y - 0.1, x + 0.12, y - 0.05, x + 0.12, y + 0.04);
  shape.bezierCurveTo(x + 0.12, y + 0.14, x, y + 0.14, x, y + 0.06);

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.03,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
}

function createFallingPetalGeometry() {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.11, 0.1, 0.02, 0.22);
  shape.quadraticCurveTo(-0.09, 0.12, 0, 0);
  return new THREE.ShapeGeometry(shape, 5);
}

export class GardenParticles {
  constructor(scene) {
    this.scene = scene;
    this.burstItems = [];
    this.smokeItems = [];
    this.heartGeo = createHeartGeometry();
    this.petalGeo = createFallingPetalGeometry();
    this.glowTex = createSoftCircleTexture();

    this._initPollen();
    this._initFallingPetals();
  }

  _initPollen() {
    const count = 240;
    const positions = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 20;
      positions[i * 3 + 1] = (Math.random() - 0.35) * 18 - 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 14 - 1;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.pollenPhases = phases;

    const mat = new THREE.PointsMaterial({
      size: 0.24,
      map: this.glowTex,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: 0xffe099,
    });

    this.pollenPoints = new THREE.Points(geo, mat);
    this.scene.add(this.pollenPoints);
  }

  _initFallingPetals() {
    const palette = [0xffc300, 0xff5c8a, 0xff8fab, 0xffd166, 0xe63946];
    this.fallingPetals = [];
    const group = new THREE.Group();

    for (let i = 0; i < 85; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: palette[i % palette.length],
        emissive: palette[i % palette.length],
        emissiveIntensity: 0.3,
        roughness: 0.45,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      });
      const mesh = new THREE.Mesh(this.petalGeo, mat);
      mesh.position.set(
        (Math.random() - 0.5) * 18,
        Math.random() * 14 - 4,
        (Math.random() - 0.5) * 10
      );
      mesh.scale.setScalar(0.75 + Math.random() * 0.7);
      mesh.userData = {
        fallSpeed: 0.35 + Math.random() * 0.45,
        swayFreq: 0.8 + Math.random() * 1.2,
        swayAmp: 0.35 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        spinX: (Math.random() - 0.5) * 1.8,
        spinY: (Math.random() - 0.5) * 1.8,
      };
      group.add(mesh);
      this.fallingPetals.push(mesh);
    }

    this.fallingGroup = group;
    this.scene.add(group);
  }

  /**
   * Spawn a burst of 3D hearts, petals, and golden sparkles from a 3D world point
   */
  spawnFlowerBurst(origin, { count = 26, includeHearts = true, spread = 2.8 } = {}) {
    const palette = [0xff4d6d, 0xff8fab, 0xffd166, 0xffb3c6, 0xffc300];

    for (let i = 0; i < count; i++) {
      const isHeart = includeHearts && i % 3 === 0;
      const color = palette[i % palette.length];
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.3,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1,
      });

      const mesh = new THREE.Mesh(isHeart ? this.heartGeo : this.petalGeo, mat);
      mesh.position.copy(origin);
      const scale = isHeart ? 0.75 + Math.random() * 0.55 : 0.85 + Math.random() * 0.65;
      mesh.scale.setScalar(scale);

      const angle = Math.random() * Math.PI * 2;
      const upVel = 1.6 + Math.random() * spread;
      const horizVel = 0.6 + Math.random() * spread * 0.85;

      this.scene.add(mesh);
      this.burstItems.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * horizVel, upVel, Math.sin(angle) * horizVel),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5,
          (Math.random() - 0.5) * 5
        ),
        life: 0,
        maxLife: 1.9 + Math.random() * 1.2,
      });
    }
  }

  /**
   * Spawn curling smoke wisps when candles are blown out
   */
  spawnCandleSmoke(worldOrigin, count = 22) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.glowTex,
        color: 0xd8d2e1,
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(worldOrigin);
      sprite.position.x += (Math.random() - 0.5) * 0.08;
      sprite.scale.setScalar(0.16 + Math.random() * 0.14);

      this.scene.add(sprite);
      this.smokeItems.push({
        sprite,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.25,
          0.65 + Math.random() * 0.55,
          (Math.random() - 0.5) * 0.2
        ),
        life: 0,
        maxLife: 2.2 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, elapsed, cameraY = 0) {
    // Update drifting golden pollen
    const posAttr = this.pollenPoints.geometry.getAttribute('position');
    for (let i = 0; i < this.pollenPhases.length; i++) {
      const p = this.pollenPhases[i];
      let y = posAttr.getY(i) + Math.sin(elapsed * 0.8 + p) * 0.004;
      const x = posAttr.getX(i) + Math.cos(elapsed * 0.6 + p) * 0.004;
      if (y < cameraY - 9) y = cameraY + 9;
      if (y > cameraY + 9) y = cameraY - 9;
      posAttr.setXY(i, x, y);
    }
    posAttr.needsUpdate = true;

    // Update falling flower petals
    for (const petal of this.fallingPetals) {
      const d = petal.userData;
      petal.position.y -= d.fallSpeed * dt;
      petal.position.x += Math.sin(elapsed * d.swayFreq + d.phase) * d.swayAmp * dt;
      petal.rotation.x += d.spinX * dt;
      petal.rotation.y += d.spinY * dt;

      if (petal.position.y < cameraY - 8.5) {
        petal.position.y = cameraY + 8.5;
        petal.position.x = (Math.random() - 0.5) * 18;
      }
    }

    // Update active bursts (hearts & petals)
    for (let i = this.burstItems.length - 1; i >= 0; i--) {
      const item = this.burstItems[i];
      item.life += dt;
      const t = item.life / item.maxLife;
      if (t >= 1) {
        this.scene.remove(item.mesh);
        item.mesh.material.dispose();
        this.burstItems.splice(i, 1);
        continue;
      }

      item.vel.y -= 2.3 * dt; // gentle floaty gravity
      item.mesh.position.addScaledVector(item.vel, dt);
      item.mesh.rotation.x += item.rotVel.x * dt;
      item.mesh.rotation.y += item.rotVel.y * dt;
      item.mesh.rotation.z += item.rotVel.z * dt;
      item.mesh.material.opacity = 1 - Math.pow(t, 2);
    }

    // Update candle smoke wisps
    for (let i = this.smokeItems.length - 1; i >= 0; i--) {
      const s = this.smokeItems[i];
      s.life += dt;
      const t = s.life / s.maxLife;
      if (t >= 1) {
        this.scene.remove(s.sprite);
        s.sprite.material.dispose();
        this.smokeItems.splice(i, 1);
        continue;
      }

      s.sprite.position.addScaledVector(s.vel, dt);
      s.sprite.position.x += Math.sin(elapsed * 2.5 + s.phase) * 0.2 * dt;
      const grow = 1 + t * 2.4;
      s.sprite.scale.setScalar(0.18 * grow);
      s.sprite.material.opacity = 0.48 * (1 - t);
    }
  }
}
