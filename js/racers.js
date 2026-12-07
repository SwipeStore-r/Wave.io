// 3D Kart & Boat Racer Controller (Player + AI)
class Racer {
  constructor(options) {
    this.name = options.name;
    this.color = options.color;
    this.isPlayer = options.isPlayer || false;
    this.vehicleType = options.vehicleType || 'kart';
    this.laneOffset = options.laneOffset || 0;
    this.aiSpeedFactor = options.aiSpeedFactor || 0.92;

    this.mesh = this.createVehicleMesh();
    this.position = new THREE.Vector3();
    this.heading = 0;
    this.speed = 0;
    this.maxSpeed = 58;
    this.driftCharge = 0;
    this.isDrifting = false;
    this.boostTimer = 0;
    this.spinTimer = 0;
    this.heldItem = null;

    // Lap & Spline Progress Tracking
    this.lap = 1;
    this.splineT = 0;
    this.totalProgress = 0;
    this.finished = false;
    this.finishTime = 0;
  }

  createVehicleMesh() {
    const group = new THREE.Group();

    if (this.vehicleType === 'boat') {
      // Sleek 3D Speedboat Hull
      const hullGeo = new THREE.BoxGeometry(2.3, 0.9, 4.4);
      const hullMat = new THREE.MeshStandardMaterial({ color: this.color, roughness: 0.3 });
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.y = 0.55;
      hull.castShadow = true;

      const bowGeo = new THREE.ConeGeometry(1.15, 1.8, 4);
      const bow = new THREE.Mesh(bowGeo, hullMat);
      bow.rotation.x = Math.PI / 2;
      bow.rotation.y = Math.PI / 4;
      bow.position.set(0, 0.55, 2.9);

      const windshield = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.55, 0.9),
        new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.9, roughness: 0.1 })
      );
      windshield.position.set(0, 1.15, 0.8);

      group.add(hull, bow, windshield);
    } else {
      // 3D Racing Kart Chassis
      const bodyGeo = new THREE.BoxGeometry(2.2, 0.75, 3.6);
      const bodyMat = new THREE.MeshStandardMaterial({ color: this.color, roughness: 0.35 });
      const body = new THREE.Mesh(bodyGeo, bodyMat);
      body.position.y = 0.65;
      body.castShadow = true;

      // Spoiler Wing
      const spoiler = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.2, 0.6),
        new THREE.MeshStandardMaterial({ color: 0x111111 })
      );
      spoiler.position.set(0, 1.35, -1.5);

      // 4 Wheels
      const wheelGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.42, 16);
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x181818 });
      const wheelPositions = [
        [-1.2, 0.48, 1.15],
        [1.2, 0.48, 1.15],
        [-1.2, 0.48, -1.15],
        [1.2, 0.48, -1.15]
      ];
      wheelPositions.forEach(pos => {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(pos[0], pos[1], pos[2]);
        group.add(w);
      });

      group.add(body, spoiler);
    }

    // Driver Helmet
    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    helmet.position.set(0, 1.45, -0.1);
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.25, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x00e5ff })
    );
    visor.position.set(0, 1.48, 0.35);

    group.add(helmet, visor);
    return group;
  }

  resetOnTrack(curve, startT, offset) {
    const pt = curve.getPointAt(startT);
    const tangent = curve.getTangentAt(startT).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

    this.position.copy(pt).addScaledVector(right, offset);
    this.heading = Math.atan2(tangent.x, tangent.z);
    this.speed = 0;
    this.driftCharge = 0;
    this.isDrifting = false;
    this.boostTimer = 0;
    this.spinTimer = 0;
    this.heldItem = null;
    this.lap = 1;
    this.splineT = startT;
    this.totalProgress = startT - 1;
    this.finished = false;

    this.syncMesh();
  }

  syncMesh() {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    if (this.vehicleType === 'boat') {
      // Gentle wave bobbing
      this.mesh.position.y += Math.sin(performance.now() * 0.006 + this.laneOffset) * 0.12;
    }
  }

  update(dt, curve, trackConfig, input, allRacers, hazards) {
    if (this.spinTimer > 0) {
      this.spinTimer -= dt;
      this.heading += dt * 12;
      this.speed *= 0.92;
      this.syncMesh();
      return;
    }

    if (this.boostTimer > 0) {
      this.boostTimer -= dt;
    }

    const effectiveMax = this.boostTimer > 0 ? this.maxSpeed * 1.42 : this.maxSpeed;

    if (this.isPlayer && !this.finished) {
      this.updatePlayerControls(dt, input, effectiveMax, allRacers, hazards);
    } else {
      this.updateAI(dt, curve, effectiveMax);
    }

    // Move forward
    const forward = new THREE.Vector3(Math.sin(this.heading), 0, Math.cos(this.heading));
    this.position.addScaledVector(forward, this.speed * dt);

    // Snap height to track & keep inside track boundaries
    this.constrainToTrack(curve, trackConfig.roadWidth);
    this.syncMesh();
  }

  updatePlayerControls(dt, input, effectiveMax, allRacers, hazards) {
    const accel = 36;
    const brake = 48;
    const drag = 14;

    if (input.forward) {
      this.speed = Math.min(effectiveMax, this.speed + accel * dt);
    } else if (input.backward) {
      this.speed = Math.max(-18, this.speed - brake * dt);
    } else {
      if (this.speed > 0) this.speed = Math.max(0, this.speed - drag * dt);
      if (this.speed < 0) this.speed = Math.min(0, this.speed + drag * dt);
    }

    if (this.boostTimer > 0) {
      this.speed = Math.max(this.speed, effectiveMax * 0.95);
    }

    // Steering & Drifting
    const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    if (input.drift && Math.abs(steerInput) > 0 && this.speed > 24 && this.vehicleType === 'kart') {
      this.isDrifting = true;
      this.driftCharge = Math.min(1, this.driftCharge + dt * 0.75);
      this.heading += steerInput * 2.35 * dt;
    } else {
      if (this.isDrifting && this.driftCharge > 0.45) {
        // Release Mini-Turbo!
        this.boostTimer = 1.1;
        window.soundEngine.playBoost();
      }
      this.isDrifting = false;
      this.driftCharge = 0;
      const turnRate = this.vehicleType === 'boat' ? 1.65 : 1.95;
      const reverseFactor = this.speed >= 0 ? 1 : -1;
      if (Math.abs(this.speed) > 1) {
        this.heading += steerInput * turnRate * reverseFactor * dt;
      }
    }

    // Use Held Item
    if (input.useItem && this.heldItem) {
      this.activateItem(allRacers, hazards);
      input.useItem = false;
    }
  }

  updateAI(dt, curve, effectiveMax) {
    const lookAheadT = (this.splineT + 0.035) % 1;
    const targetPt = curve.getPointAt(lookAheadT);
    const tangent = curve.getTangentAt(lookAheadT).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    targetPt.addScaledVector(right, this.laneOffset);

    const desiredHeading = Math.atan2(targetPt.x - this.position.x, targetPt.z - this.position.z);
    let diff = desiredHeading - this.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    this.heading += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff * 4 * dt));
    const targetSpeed = effectiveMax * this.aiSpeedFactor;
    this.speed += (targetSpeed - this.speed) * 2.2 * dt;
  }

  activateItem(allRacers, hazards) {
    const item = this.heldItem;
    this.heldItem = null;

    if (item === 'TURBO MUSHROOM') {
      this.boostTimer = 1.8;
      if (this.isPlayer) window.soundEngine.playBoost();
    } else if (item === 'HOMING SHELL') {
      // Hit nearest racer ahead
      let target = null;
      let minDist = Infinity;
      allRacers.forEach(other => {
        if (other !== this && other.totalProgress > this.totalProgress) {
          const d = this.position.distanceTo(other.position);
          if (d < minDist) {
            minDist = d;
            target = other;
          }
        }
      });
      if (target) {
        target.spinTimer = 1.3;
        if (this.isPlayer) window.soundEngine.playHit();
      }
    } else if (item === 'BANANA PEEL') {
      const behind = this.position.clone().add(
        new THREE.Vector3(-Math.sin(this.heading) * 3.5, 0.3, -Math.cos(this.heading) * 3.5)
      );
      hazards.push(behind);
    }
  }

  constrainToTrack(curve, roadWidth) {
    // Find closest sample on spline (160 samples for fast accuracy)
    const samples = 160;
    let bestT = this.splineT;
    let minDistSq = Infinity;

    for (let i = 0; i < samples; i++) {
      const t = i / samples;
      const pt = curve.getPointAt(t);
      const dx = pt.x - this.position.x;
      const dz = pt.z - this.position.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDistSq) {
        minDistSq = dSq;
        bestT = t;
      }
    }

    // Track lap crossings
    const deltaT = bestT - this.splineT;
    if (deltaT < -0.65) {
      this.lap += 1;
    } else if (deltaT > 0.65) {
      this.lap -= 1;
    }

    this.splineT = bestT;
    this.totalProgress = (this.lap - 1) + this.splineT;

    const closestPt = curve.getPointAt(bestT);
    const tangent = curve.getTangentAt(bestT).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

    // Smooth elevation match
    this.position.y += (closestPt.y - this.position.y) * 0.25;

    // Lateral wall clamp
    const offsetVec = this.position.clone().sub(closestPt);
    const lateral = offsetVec.dot(right);
    const maxLateral = roadWidth * 0.46;

    if (Math.abs(lateral) > maxLateral) {
      const clamped = Math.sign(lateral) * maxLateral;
      this.position.x = closestPt.x + right.x * clamped;
      this.position.z = closestPt.z + right.z * clamped;
      this.speed *= 0.94;
    }
  }
}

window.Racer = Racer;
