// 5 Distinct 3D Tracks & Scenery Builders
const TRACK_CONFIGS = [
  {
    id: 'surrys-arena',
    name: "Surry's Arena",
    badge: 'STADIUM CIRCUIT',
    badgeColor: '#ff3b3b',
    vehicleType: 'kart',
    roadWidth: 16,
    skyColor: 0x0b1021,
    fogColor: 0x0b1021,
    groundColor: 0x1d4d2b,
    roadColor: 0x2a2d34,
    description: "Inspired by Strawberry Arena in Solna! Race beneath massive silver roof trusses, glowing floodlights, and roaring stadium stands.",
    points: [
      [0, 0, 0],
      [0, 0, -90],
      [45, 0, -150],
      [120, 0, -150],
      [165, 0, -90],
      [165, 0, 20],
      [125, 0, 85],
      [60, 0, 95],
      [15, 0, 65]
    ]
  },
  {
    id: 'south-school',
    name: 'South School',
    badge: 'CAMPUS CIRCUIT',
    badgeColor: '#ffce00',
    vehicleType: 'kart',
    roadWidth: 15,
    skyColor: 0x87ceeb,
    fogColor: 0x87ceeb,
    groundColor: 0x4b8b3b,
    roadColor: 0x3b3f46,
    description: "Race around the campus of Södertörns Friskola! Weave between red-brick & Nordic yellow school wings, courtyards, and football pitches.",
    points: [
      [0, 0, 0],
      [0, 0, -85],
      [-55, 0, -135],
      [-125, 0, -110],
      [-135, 0, -35],
      [-75, 0, 5],
      [-115, 0, 75],
      [-45, 0, 125],
      [25, 0, 80]
    ]
  },
  {
    id: 'funky-rivers',
    name: 'Funky Rivers',
    badge: 'BOAT RACE',
    badgeColor: '#00e5ff',
    vehicleType: 'boat',
    roadWidth: 22,
    skyColor: 0x4fc3f7,
    fogColor: 0x81d4fa,
    groundColor: 0x2e7d32,
    roadColor: 0x0288d1,
    description: "Hop into a speedboat! Sail down winding tropical rivers, dodge floating buoys, and speed past wooden docks to the finish line.",
    points: [
      [0, 0, 0],
      [15, 0, -95],
      [85, 0, -155],
      [175, 0, -130],
      [205, 0, -45],
      [145, 0, 25],
      [185, 0, 105],
      [105, 0, 155],
      [25, 0, 95]
    ]
  },
  {
    id: 'vivo-dreams',
    name: 'Vivo Dreams',
    badge: 'CANDY & RAINBOW',
    badgeColor: '#ff66c4',
    vehicleType: 'kart',
    roadWidth: 16,
    skyColor: 0xffb7e2,
    fogColor: 0xffcce9,
    groundColor: 0xfff0f7,
    roadColor: 0xff69b4,
    isRainbow: true,
    description: "Race through a sweet Candy Land and soar onto an elevated glowing Rainbow Road suspended high above giant lollipops!",
    points: [
      [0, 0, 0],
      [0, 4, -85],
      [55, 16, -155],
      [140, 24, -145],
      [185, 18, -65],
      [145, 6, 15],
      [165, 0, 95],
      [85, 0, 130],
      [15, 0, 75]
    ]
  },
  {
    id: 'cyber-neon-drift',
    name: 'Cyber Neon Drift',
    badge: 'BONUS CIRCUIT',
    badgeColor: '#a855f7',
    vehicleType: 'kart',
    roadWidth: 16,
    skyColor: 0x070414,
    fogColor: 0x0d0726,
    groundColor: 0x09051a,
    roadColor: 0x16122e,
    isNeon: true,
    description: "Midnight cyber-metropolis circuit featuring glowing laser guardrails, elevated skyline turns, and high-voltage synth towers.",
    points: [
      [0, 0, 0],
      [0, 0, -100],
      [-65, 8, -170],
      [-155, 12, -145],
      [-180, 4, -50],
      [-115, 0, 15],
      [-145, 0, 100],
      [-65, 0, 145],
      [10, 0, 80]
    ]
  }
];

class TrackBuilder {
  constructor(scene) {
    this.scene = scene;
    this.trackGroup = new THREE.Group();
    this.scene.add(this.trackGroup);
    this.itemBoxes = [];
    this.boostPads = [];
    this.curve = null;
    this.currentConfig = null;
  }

  clear() {
    while (this.trackGroup.children.length > 0) {
      this.trackGroup.remove(this.trackGroup.children[0]);
    }
    this.itemBoxes = [];
    this.boostPads = [];
  }

  build(config) {
    this.clear();
    this.currentConfig = config;

    // Sky & Fog
    this.scene.background = new THREE.Color(config.skyColor);
    this.scene.fog = new THREE.FogExp2(config.fogColor, 0.0024);

    // Base Ground Plane
    const groundGeo = new THREE.PlaneGeometry(1400, 1400);
    const groundMat = new THREE.MeshStandardMaterial({
      color: config.groundColor,
      roughness: config.vehicleType === 'boat' ? 0.2 : 0.85
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = config.vehicleType === 'boat' ? -0.6 : -0.15;
    ground.receiveShadow = true;
    this.trackGroup.add(ground);

    // Create Smooth Closed Spline
    const vectors = config.points.map(p => new THREE.Vector3(p[0], p[1], p[2]));
    this.curve = new THREE.CatmullRomCurve3(vectors, true, 'catmullrom', 0.5);

    this.buildRoadMesh(config);
    this.buildStartFinishLine();
    this.placeItemBoxesAndBoosts();
    this.buildEnvironmentProps(config);

    return this.curve;
  }

  buildRoadMesh(config) {
    const segments = 320;
    const halfWidth = config.roadWidth / 2;
    const positions = [];
    const colors = [];
    const uvs = [];
    const indices = [];

    const rainbowColors = [
      new THREE.Color(0xff2a55),
      new THREE.Color(0xff8800),
      new THREE.Color(0xffea00),
      new THREE.Color(0x00e676),
      new THREE.Color(0x00b0ff),
      new THREE.Color(0xd500f9)
    ];

    const baseColor = new THREE.Color(config.roadColor);

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const pt = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

      const leftPt = pt.clone().addScaledVector(right, -halfWidth);
      const rightPt = pt.clone().addScaledVector(right, halfWidth);

      positions.push(leftPt.x, leftPt.y + 0.05, leftPt.z);
      positions.push(rightPt.x, rightPt.y + 0.05, rightPt.z);

      uvs.push(0, t * 40);
      uvs.push(1, t * 40);

      let c = baseColor;
      if (config.isRainbow) {
        const idx = Math.floor((t * 24)) % rainbowColors.length;
        c = rainbowColors[idx];
      }
      colors.push(c.r, c.g, c.b, c.r, c.g, c.b);

      if (i < segments) {
        const a = i * 2;
        const b = a + 1;
        const cIdx = a + 2;
        const d = a + 3;
        indices.push(a, b, cIdx);
        indices.push(b, d, cIdx);
      }

      // Curbs / Riverbanks / Neon Rails
      if (i % 2 === 0) {
        const curbColor = config.vehicleType === 'boat'
          ? 0xff5252
          : config.isNeon
            ? 0x00e5ff
            : (i % 4 === 0 ? 0xff3b3b : 0xffffff);

        const curbGeo = new THREE.BoxGeometry(0.9, config.vehicleType === 'boat' ? 1.1 : 0.45, 2.2);
        const curbMat = new THREE.MeshStandardMaterial({
          color: curbColor,
          emissive: config.isNeon || config.isRainbow ? curbColor : 0x000000,
          emissiveIntensity: 0.45
        });

        const leftCurb = new THREE.Mesh(curbGeo, curbMat);
        leftCurb.position.copy(leftPt).addScaledVector(right, -0.45);
        leftCurb.position.y += 0.2;
        leftCurb.lookAt(leftCurb.position.clone().add(tangent));
        this.trackGroup.add(leftCurb);

        const rightCurb = new THREE.Mesh(curbGeo, curbMat);
        rightCurb.position.copy(rightPt).addScaledVector(right, 0.45);
        rightCurb.position.y += 0.2;
        rightCurb.lookAt(rightCurb.position.clone().add(tangent));
        this.trackGroup.add(rightCurb);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: config.vehicleType === 'boat' ? 0.15 : 0.7,
      metalness: config.vehicleType === 'boat' ? 0.4 : 0.1,
      side: THREE.DoubleSide
    });

    const roadMesh = new THREE.Mesh(geo, mat);
    roadMesh.receiveShadow = true;
    this.trackGroup.add(roadMesh);
  }

  buildStartFinishLine() {
    const pt = this.curve.getPointAt(0);
    const tangent = this.curve.getTangentAt(0).normalize();
    const width = this.currentConfig.roadWidth;

    // Checkered Arch
    const archGroup = new THREE.Group();
    archGroup.position.copy(pt);
    archGroup.lookAt(pt.clone().add(tangent));

    const pillarGeo = new THREE.BoxGeometry(1.2, 9, 1.2);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xffce00 });
    const leftPillar = new THREE.Mesh(pillarGeo, pillarMat);
    leftPillar.position.set(-width / 2 - 0.8, 4.5, 0);
    const rightPillar = new THREE.Mesh(pillarGeo, pillarMat);
    rightPillar.position.set(width / 2 + 0.8, 4.5, 0);

    const bannerGeo = new THREE.BoxGeometry(width + 2.8, 2.2, 1.4);
    const bannerMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
    const banner = new THREE.Mesh(bannerGeo, bannerMat);
    banner.position.set(0, 8.5, 0);

    // Ground Finish Strip
    const stripGeo = new THREE.PlaneGeometry(width, 3);
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const strip = new THREE.Mesh(stripGeo, stripMat);
    strip.rotation.x = -Math.PI / 2;
    strip.position.y = 0.12;

    archGroup.add(leftPillar, rightPillar, banner, strip);
    this.trackGroup.add(archGroup);
  }

  placeItemBoxesAndBoosts() {
    const itemTValues = [0.16, 0.42, 0.68, 0.88];
    itemTValues.forEach(t => {
      const pt = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();

      [-3.5, 0, 3.5].forEach(offset => {
        const boxGeo = new THREE.BoxGeometry(1.6, 1.6, 1.6);
        const boxMat = new THREE.MeshStandardMaterial({
          color: 0x00e5ff,
          emissive: 0xff00cc,
          emissiveIntensity: 0.45,
          transparent: true,
          opacity: 0.88
        });
        const mesh = new THREE.Mesh(boxGeo, boxMat);
        mesh.position.copy(pt).addScaledVector(right, offset);
        mesh.position.y += 1.4;
        this.trackGroup.add(mesh);
        this.itemBoxes.push({ mesh, active: true, respawnTimer: 0 });
      });
    });

    // Boost Pads
    const boostTValues = [0.25, 0.55, 0.78];
    boostTValues.forEach(t => {
      const pt = this.curve.getPointAt(t);
      const tangent = this.curve.getTangentAt(t).normalize();
      const padGeo = new THREE.PlaneGeometry(4.5, 6);
      const padMat = new THREE.MeshBasicMaterial({
        color: 0xffea00,
        side: THREE.DoubleSide
      });
      const pad = new THREE.Mesh(padGeo, padMat);
      pad.position.copy(pt);
      pad.position.y += 0.14;
      pad.lookAt(pt.clone().add(tangent));
      pad.rotateX(Math.PI / 2);
      this.trackGroup.add(pad);
      this.boostPads.push(pad.position.clone());
    });
  }

  buildEnvironmentProps(config) {
    if (config.id === 'surrys-arena') {
      // Strawberry Arena in Solna: Giant Bowl Stadium + Silver Roof Trusses + Pitch + Floodlights
      const center = new THREE.Vector3(82, 0, -28);

      // Football Pitch inside infield
      const pitchGeo = new THREE.PlaneGeometry(68, 105);
      const pitchMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57 });
      const pitch = new THREE.Mesh(pitchGeo, pitchMat);
      pitch.rotation.x = -Math.PI / 2;
      pitch.position.set(center.x, 0.02, center.z);
      this.trackGroup.add(pitch);

      // Massive Stadium Bowl Walls & Silver Roof Ring
      const wallGeo = new THREE.CylinderGeometry(148, 138, 42, 48, 1, true);
      const wallMat = new THREE.MeshStandardMaterial({
        color: 0xd9e2ec,
        metalness: 0.65,
        roughness: 0.25,
        side: THREE.DoubleSide
      });
      const stadiumWall = new THREE.Mesh(wallGeo, wallMat);
      stadiumWall.position.set(center.x, 21, center.z);
      this.trackGroup.add(stadiumWall);

      // Iconic Silver Roof Rim
      const roofGeo = new THREE.TorusGeometry(145, 6, 12, 48);
      const roofMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.8, roughness: 0.2 });
      const roof = new THREE.Mesh(roofGeo, roofMat);
      roof.rotation.x = Math.PI / 2;
      roof.position.set(center.x, 42, center.z);
      this.trackGroup.add(roof);

      // Floodlights
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const lightPanel = new THREE.Mesh(
          new THREE.BoxGeometry(12, 3, 2),
          new THREE.MeshBasicMaterial({ color: 0xfff8dc })
        );
        lightPanel.position.set(
          center.x + Math.cos(angle) * 136,
          38,
          center.z + Math.sin(angle) * 136
        );
        lightPanel.lookAt(center);
        this.trackGroup.add(lightPanel);
      }
    } else if (config.id === 'south-school') {
      // Södertörns Friskola Campus: Nordic Red-Brick & Warm Yellow School Buildings + Courtyard
      const buildings = [
        { x: -65, z: -68, w: 38, h: 14, d: 22, color: 0xb84a39 }, // Main Brick Wing
        { x: -95, z: 38, w: 32, h: 12, d: 20, color: 0xe6b84c },  // Nordic Yellow Wing
        { x: -25, z: -25, w: 24, h: 10, d: 18, color: 0xd96b43 }, // Gymnasium / Cafeteria
        { x: -55, z: 82, w: 28, h: 11, d: 16, color: 0xf0c95c }   // Lower School Wing
      ];

      buildings.forEach(b => {
        const bGroup = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.BoxGeometry(b.w, b.h, b.d),
          new THREE.MeshStandardMaterial({ color: b.color, roughness: 0.7 })
        );
        body.position.y = b.h / 2;
        bGroup.add(body);

        // Sloped Nordic Roof
        const roof = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 1.5, 1.5, b.d + 1.5),
          new THREE.MeshStandardMaterial({ color: 0x2c353d })
        );
        roof.position.y = b.h + 0.75;
        bGroup.add(roof);

        bGroup.position.set(b.x, 0, b.z);
        this.trackGroup.add(bGroup);
      });

      // Campus Trees
      for (let i = 0; i < 45; i++) {
        const angle = (i / 45) * Math.PI * 2;
        const radius = 155 + (i % 5) * 14;
        this.addTree(-60 + Math.cos(angle) * radius, -10 + Math.sin(angle) * radius);
      }
    } else if (config.id === 'funky-rivers') {
      // River Islands, Palm/Pine Trees & Wooden Docks
      for (let i = 0; i < 40; i++) {
        const angle = (i / 40) * Math.PI * 2;
        const r = 175 + (i % 4) * 22;
        const x = 100 + Math.cos(angle) * r;
        const z = -10 + Math.sin(angle) * r;

        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(6 + (i % 4) * 2, 0),
          new THREE.MeshStandardMaterial({ color: 0x6d757d, roughness: 0.9 })
        );
        rock.position.set(x, 2, z);
        this.trackGroup.add(rock);
        this.addTree(x, z + 5);
      }
    } else if (config.id === 'vivo-dreams') {
      // Giant Lollipops, Candy Canes & Pastel Gumdrops
      const candyColors = [0xff2a85, 0x00e5ff, 0xffea00, 0xb388ff, 0x69f0ae];
      for (let i = 0; i < 42; i++) {
        const angle = (i / 42) * Math.PI * 2;
        const r = 65 + (i % 6) * 28;
        const x = 90 + Math.cos(angle) * r;
        const z = -15 + Math.sin(angle) * r;

        const stick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.45, 16, 8),
          new THREE.MeshStandardMaterial({ color: 0xffffff })
        );
        stick.position.set(x, 8, z);

        const swirl = new THREE.Mesh(
          new THREE.CylinderGeometry(5, 5, 1.6, 20),
          new THREE.MeshStandardMaterial({
            color: candyColors[i % candyColors.length],
            emissive: candyColors[i % candyColors.length],
            emissiveIntensity: 0.25
          })
        );
        swirl.rotation.x = Math.PI / 2;
        swirl.position.set(x, 16, z);

        this.trackGroup.add(stick, swirl);
      }
    } else if (config.id === 'cyber-neon-drift') {
      // Glowing Cyber Skyscrapers
      for (let i = 0; i < 36; i++) {
        const angle = (i / 36) * Math.PI * 2;
        const r = 135 + (i % 5) * 26;
        const x = -85 + Math.cos(angle) * r;
        const z = -20 + Math.sin(angle) * r;
        const h = 25 + (i % 6) * 14;

        const tower = new THREE.Mesh(
          new THREE.BoxGeometry(14, h, 14),
          new THREE.MeshStandardMaterial({
            color: 0x120d2b,
            emissive: i % 2 === 0 ? 0x00e5ff : 0xd500f9,
            emissiveIntensity: 0.25
          })
        );
        tower.position.set(x, h / 2, z);
        this.trackGroup.add(tower);
      }
    }
  }

  addTree(x, z) {
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.8, 4, 8),
      new THREE.MeshStandardMaterial({ color: 0x5d4037 })
    );
    trunk.position.set(x, 2, z);

    const leaves = new THREE.Mesh(
      new THREE.ConeGeometry(3.5, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0x2e7d32 })
    );
    leaves.position.set(x, 7, z);
    this.trackGroup.add(trunk, leaves);
  }

  update(dt) {
    // Rotate Item Boxes
    this.itemBoxes.forEach(item => {
      if (item.active) {
        item.mesh.rotation.y += dt * 2.2;
        item.mesh.rotation.x += dt * 1.1;
      } else {
        item.respawnTimer -= dt;
        if (item.respawnTimer <= 0) {
          item.active = true;
          item.mesh.visible = true;
        }
      }
    });
  }
}

window.TRACK_CONFIGS = TRACK_CONFIGS;
window.TrackBuilder = TrackBuilder;
