import * as THREE from 'three';
import { createRose, createSunflower, createTulip } from './flowers.js';

/**
 * Builds the 3D Two-Tier Birthday Cake with glowing "18" Candles,
 * animated teardrop flames, warm flickering PointLights, and a floral ring
 * of Sunflowers, Red/Pink Roses, and Tulips.
 */

function createDigit1Geometry() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.07, 0);
  shape.lineTo(0.07, 0);
  shape.lineTo(0.07, 0.56);
  shape.lineTo(-0.09, 0.44);
  shape.lineTo(-0.09, 0.33);
  shape.lineTo(-0.02, 0.37);
  shape.lineTo(-0.02, 0);
  shape.closePath();

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
}

function createDigit8Geometry() {
  const shape = new THREE.Shape();
  // Outer rounded silhouette of 8
  shape.absellipse(0, 0.15, 0.14, 0.15, 0, Math.PI * 2, false, 0);
  const topShape = new THREE.Shape();
  topShape.absellipse(0, 0.42, 0.12, 0.14, 0, Math.PI * 2, false, 0);

  // Merge cleanly as two stacked rounded rings with holes
  const holeBottom = new THREE.Path();
  holeBottom.absellipse(0, 0.15, 0.06, 0.07, 0, Math.PI * 2, true, 0);
  shape.holes.push(holeBottom);

  const holeTop = new THREE.Path();
  holeTop.absellipse(0, 0.42, 0.05, 0.06, 0, Math.PI * 2, true, 0);
  topShape.holes.push(holeTop);

  const extrudeOpts = {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 2,
  };

  return {
    bottomGeo: new THREE.ExtrudeGeometry(shape, extrudeOpts),
    topGeo: new THREE.ExtrudeGeometry(topShape, extrudeOpts),
  };
}

function createFlameMesh() {
  const flameGroup = new THREE.Group();

  // Inner bright white-gold core
  const coreGeo = new THREE.ConeGeometry(0.036, 0.14, 10);
  coreGeo.translate(0, 0.07, 0);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
  const core = new THREE.Mesh(coreGeo, coreMat);
  flameGroup.add(core);

  // Outer warm amber halo
  const haloGeo = new THREE.SphereGeometry(0.065, 12, 12);
  haloGeo.scale(0.85, 1.45, 0.85);
  haloGeo.translate(0, 0.075, 0);
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xff9e3d,
    transparent: true,
    opacity: 0.58,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  flameGroup.add(halo);

  return flameGroup;
}

export function createBirthdayCake() {
  const cakeGroup = new THREE.Group();

  // Golden cake stand / plate
  const plateGeo = new THREE.CylinderGeometry(1.65, 1.48, 0.1, 40);
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    metalness: 0.65,
    roughness: 0.25,
    emissive: 0x704200,
    emissiveIntensity: 0.2,
  });
  const plate = new THREE.Mesh(plateGeo, goldMat);
  plate.position.y = -0.05;
  cakeGroup.add(plate);

  // Bottom tier (warm vanilla-blush frosting)
  const tier1Geo = new THREE.CylinderGeometry(1.18, 1.22, 0.72, 40);
  const tier1Mat = new THREE.MeshStandardMaterial({
    color: 0xffe5ec,
    roughness: 0.48,
    metalness: 0.05,
    emissive: 0x451828,
    emissiveIntensity: 0.18,
  });
  const tier1 = new THREE.Mesh(tier1Geo, tier1Mat);
  tier1.position.y = 0.36;
  cakeGroup.add(tier1);

  // Top tier (creamy peach-rose frosting)
  const tier2Geo = new THREE.CylinderGeometry(0.82, 0.86, 0.6, 36);
  const tier2Mat = new THREE.MeshStandardMaterial({
    color: 0xffccd5,
    roughness: 0.44,
    metalness: 0.05,
    emissive: 0x541b2c,
    emissiveIntensity: 0.2,
  });
  const tier2 = new THREE.Mesh(tier2Geo, tier2Mat);
  tier2.position.y = 1.02;
  cakeGroup.add(tier2);

  // Piped cream pearls around both tiers
  const pearlGeo = new THREE.SphereGeometry(0.055, 10, 10);
  const pearlMat = new THREE.MeshStandardMaterial({
    color: 0xfff8f0,
    emissive: 0xffe3b8,
    emissiveIntensity: 0.22,
    roughness: 0.35,
  });

  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const p1 = new THREE.Mesh(pearlGeo, pearlMat);
    p1.position.set(Math.cos(a) * 1.19, 0.72, Math.sin(a) * 1.19);
    cakeGroup.add(p1);
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const p2 = new THREE.Mesh(pearlGeo, pearlMat);
    p2.position.set(Math.cos(a) * 0.82, 1.32, Math.sin(a) * 0.82);
    cakeGroup.add(p2);
  }

  // "18" Candles on top
  const candleMat = new THREE.MeshStandardMaterial({
    color: 0xffd166,
    emissive: 0xff8c42,
    emissiveIntensity: 0.38,
    roughness: 0.3,
    metalness: 0.2,
  });

  // Digit 1
  const digit1 = new THREE.Mesh(createDigit1Geometry(), candleMat);
  digit1.position.set(-0.24, 1.33, -0.04);
  cakeGroup.add(digit1);

  // Digit 8
  const digit8Parts = createDigit8Geometry();
  const digit8Group = new THREE.Group();
  digit8Group.add(new THREE.Mesh(digit8Parts.bottomGeo, candleMat));
  digit8Group.add(new THREE.Mesh(digit8Parts.topGeo, candleMat));
  digit8Group.position.set(0.18, 1.33, -0.04);
  cakeGroup.add(digit8Group);

  // Candle wicks & animated flames
  const wickGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.08, 6);
  const wickMat = new THREE.MeshBasicMaterial({ color: 0x2a1810 });

  const wick1 = new THREE.Mesh(wickGeo, wickMat);
  wick1.position.set(-0.22, 1.92, 0);
  cakeGroup.add(wick1);

  const wick8 = new THREE.Mesh(wickGeo, wickMat);
  wick8.position.set(0.18, 1.92, 0);
  cakeGroup.add(wick8);

  const flame1 = createFlameMesh();
  flame1.position.set(-0.22, 1.95, 0);
  cakeGroup.add(flame1);

  const flame8 = createFlameMesh();
  flame8.position.set(0.18, 1.95, 0);
  cakeGroup.add(flame8);

  // Warm candlelight illuminating the cake & surrounding flowers
  const candleLight = new THREE.PointLight(0xffb347, 2.8, 7.5, 1.6);
  candleLight.position.set(0, 2.25, 0.25);
  cakeGroup.add(candleLight);

  // Surrounding floral ring of Sunflowers, Roses & Tulips on the base
  const ringCount = 9;
  for (let i = 0; i < ringCount; i++) {
    const angle = (i / ringCount) * Math.PI * 2;
    const radius = 1.44;
    let miniFlower;
    if (i % 3 === 0) {
      miniFlower = createSunflower({ scale: 0.34, stemHeight: 0.4 });
    } else if (i % 3 === 1) {
      miniFlower = createRose({ scale: 0.4, stemHeight: 0.35, variant: i % 2 === 0 ? 'red' : 'pink' });
    } else {
      miniFlower = createTulip({ scale: 0.42, stemHeight: 0.38, colorHex: 0xff8fab });
    }
    miniFlower.position.set(Math.cos(angle) * radius, 0.24, Math.sin(angle) * radius);
    miniFlower.rotation.y = -angle + Math.PI / 2;
    miniFlower.rotation.z = -0.18;
    cakeGroup.add(miniFlower);
  }

  cakeGroup.userData.flames = [flame1, flame8];
  cakeGroup.userData.candleLight = candleLight;
  cakeGroup.userData.wickWorldAnchors = [wick1, wick8];
  cakeGroup.userData.candlesLit = true;

  return cakeGroup;
}
