import * as THREE from 'three/webgpu';

const HOLDER_DISTANCE = 0.42;
const SIP_SECONDS = 1.7;
const FILL_SECONDS = 3;
const DRAIN_SECONDS = 2.2;
const INSPECT_SECONDS = 1.9;
const SIPS_PER_DRINK = 3;
const EMPTY_FILL = 0.012;

// A handheld ceramic mug with a deformable liquid surface. The large slosh is driven by
// a spring/inertia model; small ripples and foam are details on that surface.
export function createMug(camera) {
  const holder = new THREE.Group();
  holder.name = 'held-mug';
  holder.position.z = -HOLDER_DISTANCE;
  holder.visible = false;
  camera.add(holder);

  const { object, liquid } = createMugModel();
  holder.add(object);

  const slosh = new THREE.Vector2(); // x/z surface slope relative to the cup
  const sloshVelocity = new THREE.Vector2();
  const previousVelocity = new THREE.Vector2();
  const euler = new THREE.Euler();
  let previousYaw = null;
  let previousPitch = null;
  let swirlPhase = 0;
  let swirlVelocity = 0;
  let ripplePhase = 0;
  let agitation = 0;

  let fillLevel = 0;
  let fillTarget = 0;
  let sipElapsed = SIP_SECONDS;
  let inspectElapsed = INSPECT_SECONDS;
  let previousElapsed = null;

  function fillDrink(drink) {
    liquid.setDrink(drink.color);
    fillLevel = Math.max(fillLevel, 0.035);
    fillTarget = 1;
    sipElapsed = SIP_SECONDS;
    inspectElapsed = INSPECT_SECONDS;
    agitation = Math.max(agitation, 0.85);
    sloshVelocity.x += 0.28;
    sloshVelocity.y -= 0.2;
    swirlVelocity += 1.6;
  }

  function sip() {
    if (fillTarget <= EMPTY_FILL && fillLevel <= EMPTY_FILL) {
      inspectElapsed = 0;
      return true;
    }
    inspectElapsed = INSPECT_SECONDS;
    fillTarget = Math.max(0, fillTarget - 1 / SIPS_PER_DRINK);
    sipElapsed = 0;
    agitation = Math.max(agitation, 0.55);
    sloshVelocity.y += 0.18;
    return true;
  }

  function hasDrink() {
    return fillTarget > EMPTY_FILL || fillLevel > EMPTY_FILL;
  }

  function isFilling() {
    return fillTarget > fillLevel + 0.0001;
  }

  function isFull() {
    return fillTarget >= 1 && fillLevel >= 0.999;
  }

  function update(dt, elapsed, player) {
    const wallDt = previousElapsed === null ? dt : Math.max(0, elapsed - previousElapsed);
    previousElapsed = elapsed;

    const halfHeight = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * HOLDER_DISTANCE;
    const baseX = Math.min(0.24, halfHeight * camera.aspect - 0.08);
    const baseY = -halfHeight + 0.07;

    sipElapsed = Math.min(SIP_SECONDS, sipElapsed + wallDt);
    inspectElapsed = Math.min(INSPECT_SECONDS, inspectElapsed + wallDt);
    const sipAmount = raiseHoldLower(sipElapsed, 0.35, 0.65, 0.7);
    const inspectAmount = raiseHoldLower(inspectElapsed, 0.45, 0.9, 0.65);

    // The mug rides on the left so the flashlight owns the lower-right first-person silhouette.
    holder.visible = fillTarget > EMPTY_FILL || fillLevel > EMPTY_FILL || inspectElapsed < INSPECT_SECONDS;
    holder.position.x = -baseX * Math.max(0.18, 1 - sipAmount * 0.48 - inspectAmount * 0.82);
    holder.position.y = baseY + sipAmount * 0.078 + inspectAmount * 0.115;
    holder.position.z = -HOLDER_DISTANCE + sipAmount * 0.105 + inspectAmount * 0.07;

    updateLiquidPhysics(dt, player);
    ripplePhase += wallDt * (2.4 + agitation * 9);

    const idleX = Math.sin(elapsed * 1.7) * 0.018;
    const idleZ = Math.sin(elapsed * 1.15) * 0.025;
    const inspectHoldProgress = THREE.MathUtils.clamp((inspectElapsed - 0.45) / 0.9, 0, 1);
    const inspectWigglePhase = Math.sin(inspectHoldProgress * Math.PI * 2 * 2);
    const inspectWiggling = inspectElapsed >= 0.45 && inspectElapsed <= 1.35 ? 1 : 0;
    const inspectWiggle = inspectWigglePhase * inspectWiggling;
    const inspectCounterWiggle = inspectWigglePhase * inspectWiggling;
    object.rotation.x = 0.1 + idleX + sipAmount * 0.64 + inspectAmount * 0.95;
    object.rotation.z = -0.04 + idleZ - slosh.x * 0.18 + inspectWiggle * 0.12;
    object.rotation.y = -0.48 + Math.sin(elapsed * 0.9) * 0.015 + inspectCounterWiggle * 0.08;

    // Normally gravity keeps the surface mostly level; while drinking, seat it with the cup so the rim never exposes the underside.
    const levelness = 0.72 * (1 - sipAmount);
    liquid.mesh.rotation.x = -object.rotation.x * levelness;
    liquid.mesh.rotation.z = -object.rotation.z * levelness;

    updateFill(wallDt);
    liquid.setFill(fillLevel);
    liquid.update(elapsed, {
      tiltX: slosh.x,
      tiltZ: slosh.y,
      agitation,
      swirlPhase,
      swirlStrength: Math.min(1, Math.abs(swirlVelocity) * 0.45),
      ripplePhase,
      fill: fillLevel,
    });
  }

  function updateLiquidPhysics(dt, player) {
    const safeDt = Math.max(dt, 1e-4);
    const velocity = player?.velocity ?? previousVelocity;
    const accelX = (velocity.x - previousVelocity.x) / safeDt;
    const accelForward = (velocity.y - previousVelocity.y) / safeDt;
    previousVelocity.copy(velocity);

    euler.setFromQuaternion(camera.quaternion, 'YXZ');
    let yawRate = 0;
    let pitchRate = 0;
    if (previousYaw !== null) {
      yawRate = angleDelta(euler.y, previousYaw) / safeDt;
      pitchRate = angleDelta(euler.x, previousPitch) / safeDt;
    }
    previousYaw = euler.y;
    previousPitch = euler.x;

    const speed = velocity.length();
    const pace = Math.min(speed / 4, 1);
    const stride = Math.sin((player?.bobPhase ?? 0) * 2) * pace;
    const crossStride = Math.cos((player?.bobPhase ?? 0) * 2) * pace;
    const targetX = THREE.MathUtils.clamp(-accelX * 0.006 - pitchRate * 0.018 + crossStride * 0.055, -0.115, 0.115);
    const targetZ = THREE.MathUtils.clamp(accelForward * 0.006 + yawRate * 0.014 + stride * 0.09, -0.115, 0.115);

    // Forced damped spring: acceleration displaces the surface, then it overshoots and settles.
    sloshVelocity.x += ((targetX - slosh.x) * 80 - sloshVelocity.x * 7.5) * dt;
    sloshVelocity.y += ((targetZ - slosh.y) * 80 - sloshVelocity.y * 7.5) * dt;
    slosh.x += sloshVelocity.x * dt;
    slosh.y += sloshVelocity.y * dt;
    if (slosh.length() > 0.13) slosh.setLength(0.13);

    swirlVelocity += yawRate * dt * 1.35;
    swirlVelocity += (sloshVelocity.x - sloshVelocity.y) * dt * 0.18;
    swirlVelocity *= Math.exp(-dt * 1.45);
    swirlPhase += (swirlVelocity + stride * 8) * dt;

    const accelerationImpulse = Math.min(1, (Math.abs(accelX) + Math.abs(accelForward)) / 28) * 0.75;
    const rotationImpulse = Math.min(1, (Math.abs(yawRate) + Math.abs(pitchRate)) / 5) * 0.45;
    const walkingBaseline = pace * 0.8;
    agitation = Math.max(agitation, accelerationImpulse, rotationImpulse, walkingBaseline);
    agitation *= Math.exp(-dt * 1.4);
  }

  function updateFill(dt) {
    if (Math.abs(fillTarget - fillLevel) < 0.0001) {
      fillLevel = fillTarget;
    } else {
      const direction = Math.sign(fillTarget - fillLevel);
      const rate = direction > 0 ? 1 / FILL_SECONDS : 1 / DRAIN_SECONDS;
      fillLevel += direction * rate * dt;
      if ((direction > 0 && fillLevel > fillTarget) || (direction < 0 && fillLevel < fillTarget)) fillLevel = fillTarget;
    }

    if (fillTarget <= EMPTY_FILL && fillLevel <= EMPTY_FILL) {
      fillLevel = 0;
      fillTarget = 0;
    }
  }

  return { fillDrink, sip, hasDrink, isFilling, isFull, update };
}

function createMugModel() {
  const group = new THREE.Group();
  const ceramic = new THREE.MeshPhysicalMaterial({
    color: 0xf0ede5,
    roughness: 0.34,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
    side: THREE.DoubleSide,
  });

  const profile = [
    [0, 0], [0.028, 0], [0.035, 0.004], [0.041, 0.018], [0.044, 0.072],
    [0.047, 0.096], [0.047, 0.102], [0.041, 0.104], [0.039, 0.096],
    [0.036, 0.026], [0.029, 0.019], [0, 0.019],
  ];
  const cup = new THREE.Mesh(
    new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), 48),
    ceramic,
  );
  group.add(cup);

  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.039, 0.083, 0),
    new THREE.Vector3(0.061, 0.081, 0),
    new THREE.Vector3(0.076, 0.061, 0),
    new THREE.Vector3(0.076, 0.041, 0),
    new THREE.Vector3(0.061, 0.021, 0),
    new THREE.Vector3(0.039, 0.023, 0),
  ]);
  const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 32, 0.0055, 10, false), ceramic);
  group.add(handle);

  const liquid = createLiquidSurface();
  group.add(liquid.mesh);

  group.traverse((node) => {
    if (node.isMesh) node.raycast = () => {};
  });
  return { object: group, liquid };
}

function createLiquidSurface(radius = 0.038, rings = 10, segments = 48) {
  const positions = [0, 0, 0];
  const uvs = [0.5, 0.5];
  const vertices = [{ x: 0, z: 0, r: 0, theta: 0 }];
  const innerIndices = [];
  const outerIndices = [];

  for (let ring = 1; ring <= rings; ring++) {
    const r = ring / rings;
    for (let segment = 0; segment < segments; segment++) {
      const theta = (segment / segments) * Math.PI * 2;
      const x = Math.cos(theta) * radius * r;
      const z = Math.sin(theta) * radius * r;
      positions.push(x, 0, z);
      uvs.push(0.5 + x / (radius * 2), 0.5 + z / (radius * 2));
      vertices.push({ x, z, r, theta });
    }
  }

  for (let segment = 0; segment < segments; segment++) {
    innerIndices.push(0, 1 + ((segment + 1) % segments), 1 + segment);
  }
  for (let ring = 1; ring < rings; ring++) {
    const inner = 1 + (ring - 1) * segments;
    const outer = 1 + ring * segments;
    const target = ring >= rings - 1 ? outerIndices : innerIndices;
    for (let segment = 0; segment < segments; segment++) {
      const next = (segment + 1) % segments;
      target.push(inner + segment, outer + next, outer + segment);
      target.push(inner + segment, inner + next, outer + next);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setIndex([...innerIndices, ...outerIndices]);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  const colors = new Float32Array((positions.length / 3) * 3);
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();

  const materialSettings = {
    roughness: 0.18,
    metalness: 0,
    clearcoat: 0.35,
    clearcoatRoughness: 0.12,
    ior: 1.36,
    envMapIntensity: 0.55,
    side: THREE.FrontSide,
  };
  const drinkMaterial = new THREE.MeshPhysicalMaterial({ ...materialSettings, color: 0xffffff, vertexColors: true });
  const mesh = new THREE.Mesh(geometry, drinkMaterial);
  mesh.visible = false;

  const positionAttribute = geometry.getAttribute('position');
  const colorAttribute = geometry.getAttribute('color');
  const drinkColor = new THREE.Color();
  const foamColor = new THREE.Color();
  const foamHighlight = new THREE.Color(0xfff3dd);
  const vertexColor = new THREE.Color();

  function setDrink(colorHex) {
    drinkColor.setHex(colorHex);
    foamColor.setHex(colorHex).lerp(foamHighlight, 0.68);
    drinkMaterial.needsUpdate = true;
  }

  function setFill(fill) {
    const wasVisible = mesh.visible;
    mesh.visible = fill > EMPTY_FILL;
    if (mesh.visible && !wasVisible) drinkMaterial.needsUpdate = true;
    const y = THREE.MathUtils.lerp(0.027, 0.091, fill);
    const radiusScale = THREE.MathUtils.lerp(0.82, 1, fill);
    mesh.position.y = y;
    mesh.scale.set(radiusScale, 1, radiusScale);
  }

  function update(elapsed, { tiltX, tiltZ, agitation: rippleEnergy, swirlPhase: phase, swirlStrength, ripplePhase: wavePhase, fill }) {
    if (!mesh.visible) return;
    const waveDirection = phase * 0.37 + elapsed * 0.21;
    const dirX = Math.cos(waveDirection);
    const dirZ = Math.sin(waveDirection);
    const fillScale = 0.45 + fill * 0.55;
    const amplitude = (0.00022 + rippleEnergy * 0.00165 + Math.hypot(tiltX, tiltZ) * 0.003) * fillScale;

    for (const [i, vertex] of vertices.entries()) {
      const plane = (tiltX * vertex.x + tiltZ * vertex.z) * 1.4;
      const waveX = vertex.x * dirX + vertex.z * dirZ;
      const broad = Math.sin(waveX * 52 + wavePhase + phase) * amplitude * 1.9 * (1 - vertex.r * vertex.r);
      const fine = Math.sin(waveX * 165 + wavePhase * 1.6 - phase * 0.7) * amplitude * 0.22 * (1 - vertex.r * vertex.r);
      const directional = broad + fine;
      const circular = Math.sin(vertex.theta * 3 + vertex.r * 14 - phase * 1.7) * amplitude * 0.32 * vertex.r * (1 - vertex.r);
      const rimMeniscus = smoothstep(0.72, 1, vertex.r) * 0.00125 * fillScale;
      const vortexDip = (1 - vertex.r) * swirlStrength * 0.00075 * fillScale;
      const y = plane + directional + circular + rimMeniscus - vortexDip;
      positionAttribute.setY(i, y);

      vertexColor.copy(drinkColor);
      if (vertex.r > 0.76) {
        const foamTheta = vertex.theta - phase * 0.65;
        const noise = (
          Math.sin(foamTheta * 3 + vertex.r * 5.2) * 0.45
          + Math.sin(foamTheta * 7 - vertex.r * 8.1 + 1.7) * 0.35
          + Math.sin(foamTheta * 13 + 2.3) * 0.2
        ) * 0.5 + 0.5;
        const clumps = smoothstep(0.42, 0.82, noise);
        const rim = smoothstep(0.78, 0.96, vertex.r);
        const foamAmount = rim * clumps * 0.82;
        vertexColor.lerp(foamColor, foamAmount);
      }
      colorAttribute.setXYZ(i, vertexColor.r, vertexColor.g, vertexColor.b);
    }
    positionAttribute.needsUpdate = true;
    colorAttribute.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.getAttribute('normal').needsUpdate = true;
  }

  setDrink(0xc98f5f);
  return { mesh, setDrink, setFill, update };
}

function raiseHoldLower(elapsed, raiseSeconds, holdSeconds, lowerSeconds) {
  if (elapsed < raiseSeconds) return smoothstep(0, raiseSeconds, elapsed);
  if (elapsed < raiseSeconds + holdSeconds) return 1;
  return 1 - smoothstep(raiseSeconds + holdSeconds, raiseSeconds + holdSeconds + lowerSeconds, elapsed);
}

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}


function angleDelta(current, previous) {
  return Math.atan2(Math.sin(current - previous), Math.cos(current - previous));
}
