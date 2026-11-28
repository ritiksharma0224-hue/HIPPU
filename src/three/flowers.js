import * as THREE from 'three';

/**
 * Procedural 3D Botanical Flowers:
 * - Glowing Sunflowers (layered petals + Fibonacci seed disk + curved stem & leaves)
 * - Velvet Red & Pink Roses (golden-angle cupped spiral petals + sepals)
 * - Dreamy Tulips (overlapping 6-petal chalice bloom + arching leaves)
 *
 * Every flower registers petal pivots in `userData.petalPivots` so clicking/tapping
 * smoothly blooms the petals outward!
 */

function createStemAndLeaves(height, curveOffset, leafCount = 2) {
  const stemGroup = new THREE.Group();

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -height, 0),
    new THREE.Vector3(curveOffset * 0.45, -height * 0.55, curveOffset * 0.2),
    new THREE.Vector3(-curveOffset * 0.25, -height * 0.2, -curveOffset * 0.15),
    new THREE.Vector3(0, 0, 0),
  ]);

  const stemGeo = new THREE.TubeGeometry(curve, 18, 0.048, 8, false);
  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x2d6a4f,
    roughness: 0.65,
    metalness: 0.05,
    emissive: 0x0b291c,
    emissiveIntensity: 0.35,
  });
  const stemMesh = new THREE.Mesh(stemGeo, stemMat);
  stemGroup.add(stemMesh);

  // Leaf shape
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.22, 0.28, 0.04, 0.68);
  leafShape.quadraticCurveTo(-0.18, 0.32, 0, 0);

  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.015,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x40916c,
    roughness: 0.52,
    metalness: 0.05,
    emissive: 0x123b28,
    emissiveIntensity: 0.3,
    side: THREE.DoubleSide,
  });

  for (let i = 0; i < leafCount; i++) {
    const t = 0.32 + i * 0.28;
    const pos = curve.getPoint(t);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.position.copy(pos);
    const side = i % 2 === 0 ? 1 : -1;
    leaf.rotation.set(0.55, side * 0.9, side * 0.72);
    leaf.scale.setScalar(0.85 + i * 0.12);
    stemGroup.add(leaf);
  }

  return stemGroup;
}

function createPointedPetalGeometry(length = 0.68, width = 0.22) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width, length * 0.26, width * 0.95, length * 0.72, 0, length);
  shape.bezierCurveTo(-width * 0.95, length * 0.72, -width, length * 0.26, 0, 0);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function createCuppedPetalGeometry(radius = 0.42, height = 0.55) {
  // Curved spherical-patch petal for roses & tulips
  const geo = new THREE.SphereGeometry(
    radius,
    12,
    12,
    -Math.PI * 0.28,
    Math.PI * 0.56,
    Math.PI * 0.18,
    Math.PI * 0.55
  );
  geo.scale(1, height / radius, 0.85);
  geo.translate(0, -radius * 0.35, 0);
  return geo;
}

/**
 * Create a glowing 3D Sunflower
 */
export function createSunflower({ scale = 1, stemHeight = 2.2 } = {}) {
  const root = new THREE.Group();
  root.userData.flowerType = 'sunflower';
  root.userData.interactiveFlower = true;
  root.userData.petalPivots = [];
  root.userData.baseScale = scale;

  root.add(createStemAndLeaves(stemHeight, 0.18, 2));

  const head = new THREE.Group();
  head.rotation.x = 0.26;
  root.add(head);

  // Warm dark chocolate seed center
  const centerGeo = new THREE.CylinderGeometry(0.36, 0.32, 0.14, 24);
  centerGeo.rotateX(Math.PI / 2);
  const centerMat = new THREE.MeshStandardMaterial({
    color: 0x3b1f0e,
    roughness: 0.82,
    emissive: 0x4f2305,
    emissiveIntensity: 0.45,
  });
  const centerDisk = new THREE.Mesh(centerGeo, centerMat);
  head.add(centerDisk);

  // Golden Fibonacci seed dots across the face
  const seedGeo = new THREE.SphereGeometry(0.025, 6, 6);
  const seedMat = new THREE.MeshStandardMaterial({
    color: 0xd98a2b,
    emissive: 0xffa62b,
    emissiveIntensity: 0.55,
    roughness: 0.45,
  });
  const seedCount = 46;
  const seedInst = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
  const dummy = new THREE.Object3D();
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < seedCount; i++) {
    const r = 0.31 * Math.sqrt(i / seedCount);
    const theta = i * goldenAngle;
    dummy.position.set(Math.cos(theta) * r, Math.sin(theta) * r, 0.068 + (1 - r) * 0.02);
    dummy.updateMatrix();
    seedInst.setMatrixAt(i, dummy.matrix);
  }
  head.add(seedInst);

  // Double ring of golden sunflower petals
  const outerPetalGeo = createPointedPetalGeometry(0.72, 0.15);
  const innerPetalGeo = createPointedPetalGeometry(0.56, 0.13);

  const outerMat = new THREE.MeshStandardMaterial({
    color: 0xffc300,
    emissive: 0xff8c00,
    emissiveIntensity: 0.42,
    roughness: 0.38,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xffda3d,
    emissive: 0xffa600,
    emissiveIntensity: 0.5,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });

  const rings = [
    { count: 18, geo: outerPetalGeo, mat: outerMat, radius: 0.31, z: 0.01, baseTilt: 0.12 },
    { count: 16, geo: innerPetalGeo, mat: innerMat, radius: 0.28, z: 0.045, baseTilt: 0.26 },
  ];

  rings.forEach((ring, rIdx) => {
    for (let i = 0; i < ring.count; i++) {
      const angle = (i / ring.count) * Math.PI * 2 + rIdx * 0.18;
      const radialWrap = new THREE.Group();
      radialWrap.rotation.z = angle;

      const pivot = new THREE.Group();
      pivot.position.set(ring.radius, 0, ring.z);
      pivot.rotation.y = -ring.baseTilt;
      pivot.userData.baseRotY = -ring.baseTilt;
      pivot.userData.bloomOffset = -0.35;

      const petal = new THREE.Mesh(ring.geo, ring.mat);
      petal.rotation.z = -Math.PI / 2;
      petal.rotation.x = Math.PI / 2;
      pivot.add(petal);

      radialWrap.add(pivot);
      head.add(radialWrap);
      root.userData.petalPivots.push(pivot);
    }
  });

  root.scale.setScalar(scale);
  return root;
}

/**
 * Create a Velvet 3D Rose (Red or Pink)
 */
export function createRose({ scale = 1, stemHeight = 2.0, variant = 'red' } = {}) {
  const root = new THREE.Group();
  root.userData.flowerType = 'rose';
  root.userData.interactiveFlower = true;
  root.userData.petalPivots = [];
  root.userData.baseScale = scale;

  root.add(createStemAndLeaves(stemHeight, -0.15, 2));

  const head = new THREE.Group();
  head.rotation.x = 0.2;
  root.add(head);

  const isPink = variant === 'pink';
  const mainColor = isPink ? 0xff6b9d : 0xd91e48;
  const emissiveColor = isPink ? 0xff3d7f : 0x8f0d2b;
  const innerColor = isPink ? 0xff9ebc : 0xf02e59;

  // Green calyx sepals under the rose
  const sepalGeo = createPointedPetalGeometry(0.32, 0.09);
  const sepalMat = new THREE.MeshStandardMaterial({
    color: 0x2d6a4f,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 5; i++) {
    const wrap = new THREE.Group();
    wrap.rotation.y = (i / 5) * Math.PI * 2;
    const sep = new THREE.Mesh(sepalGeo, sepalMat);
    sep.position.set(0.08, -0.05, 0);
    sep.rotation.z = -Math.PI * 0.38;
    wrap.add(sep);
    head.add(wrap);
  }

  // Central tight bud core
  const budGeo = new THREE.SphereGeometry(0.14, 14, 14);
  budGeo.scale(1, 1.35, 1);
  const budMat = new THREE.MeshStandardMaterial({
    color: innerColor,
    emissive: emissiveColor,
    emissiveIntensity: 0.45,
    roughness: 0.38,
  });
  const bud = new THREE.Mesh(budGeo, budMat);
  bud.position.y = 0.18;
  head.add(bud);

  const petalGeo = createCuppedPetalGeometry(0.34, 0.46);
  const outerMat = new THREE.MeshStandardMaterial({
    color: mainColor,
    emissive: emissiveColor,
    emissiveIntensity: 0.45,
    roughness: 0.36,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const midMat = new THREE.MeshStandardMaterial({
    color: innerColor,
    emissive: emissiveColor,
    emissiveIntensity: 0.5,
    roughness: 0.34,
    side: THREE.DoubleSide,
  });

  // 3 spiral layers of rose petals
  const layers = [
    { count: 5, radius: 0.13, y: 0.16, tilt: 0.24, pScale: 0.68, mat: midMat },
    { count: 7, radius: 0.21, y: 0.14, tilt: 0.48, pScale: 0.88, mat: outerMat },
    { count: 8, radius: 0.28, y: 0.1, tilt: 0.78, pScale: 1.05, mat: outerMat },
  ];

  layers.forEach((layer, lIdx) => {
    for (let i = 0; i < layer.count; i++) {
      const angle = (i / layer.count) * Math.PI * 2 + lIdx * 0.55;
      const wrap = new THREE.Group();
      wrap.rotation.y = angle;

      const pivot = new THREE.Group();
      pivot.position.set(0, layer.y, layer.radius);
      pivot.rotation.x = layer.tilt;
      pivot.userData.baseRotX = layer.tilt;
      pivot.userData.bloomOffset = 0.36;

      const petal = new THREE.Mesh(petalGeo, layer.mat);
      petal.scale.setScalar(layer.pScale);
      pivot.add(petal);

      wrap.add(pivot);
      head.add(wrap);
      root.userData.petalPivots.push(pivot);
    }
  });

  root.scale.setScalar(scale);
  return root;
}

/**
 * Create a Glowing 3D Tulip
 */
export function createTulip({ scale = 1, stemHeight = 2.0, colorHex = 0xff85a1 } = {}) {
  const root = new THREE.Group();
  root.userData.flowerType = 'tulip';
  root.userData.interactiveFlower = true;
  root.userData.petalPivots = [];
  root.userData.baseScale = scale;

  root.add(createStemAndLeaves(stemHeight, 0.12, 2));

  const head = new THREE.Group();
  head.rotation.x = 0.16;
  root.add(head);

  const petalGeo = createCuppedPetalGeometry(0.32, 0.62);
  const tulipMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.38,
    roughness: 0.3,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  // Soft warm stamen glow inside tulip cup
  const innerGlowGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const innerGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffe599,
  });
  const innerGlow = new THREE.Mesh(innerGlowGeo, innerGlowMat);
  innerGlow.position.y = 0.18;
  head.add(innerGlow);

  // 3 inner + 3 outer cupped tulip petals
  for (let i = 0; i < 6; i++) {
    const isOuter = i >= 3;
    const angle = ((i % 3) / 3) * Math.PI * 2 + (isOuter ? Math.PI / 3 : 0);
    const wrap = new THREE.Group();
    wrap.rotation.y = angle;

    const pivot = new THREE.Group();
    const baseTilt = isOuter ? 0.24 : 0.1;
    pivot.position.set(0, 0.14, isOuter ? 0.17 : 0.13);
    pivot.rotation.x = baseTilt;
    pivot.userData.baseRotX = baseTilt;
    pivot.userData.bloomOffset = 0.34;

    const petal = new THREE.Mesh(petalGeo, tulipMat);
    petal.scale.setScalar(isOuter ? 1.02 : 0.92);
    pivot.add(petal);

    wrap.add(pivot);
    head.add(wrap);
    root.userData.petalPivots.push(pivot);
  }

  root.scale.setScalar(scale);
  return root;
}
