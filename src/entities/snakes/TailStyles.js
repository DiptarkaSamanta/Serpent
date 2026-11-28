import * as THREE from 'three';

export const TAIL_STYLE_CATALOG = [
  { id: 'auto', name: 'Signature Default' },
  { id: 'classic', name: 'Classic Taper' },
  { id: 'blade', name: 'Blade Fin' },
  { id: 'crystal', name: 'Crystal Spines' },
  { id: 'energy', name: 'Energy Trail' },
  { id: 'feather', name: 'Swept Plume' },
  { id: 'ring', name: 'Mech Ring Tail' },
  { id: 'whip', name: 'Whip Filament' },
  { id: 'flame', name: 'Flame Plume' }
];

const SIGNATURE_DEFAULTS = {
  cobra: 'whip',
  viper: 'classic',
  dragon: 'blade',
  mech: 'ring'
};

/**
 * Builds streamlined curved tail tip attachments with ZERO detached square plates.
 * Organic snakes (Cobra whip / Viper classic) handle the primary taper natively on the
 * continuous deformable spline mesh, while Dragon/Mech & alternate custom styles mount
 * flush via overlapping socket cones aligned strictly with the curved spline tip tangent.
 */
export class TailAssembly {
  constructor(creatureType, styleId, materials) {
    this.creatureType = creatureType;
    this.materials = materials;
    this.group = new THREE.Group();
    this.disposables = [];
    this.animatedParts = [];
    this.rawStyle = styleId || 'auto';
    this.styleId = this.resolveStyle(styleId);
    this._lookTarget = new THREE.Vector3();

    this.build(this.styleId);
  }

  resolveStyle(rawStyle) {
    if (!rawStyle || rawStyle === 'auto' || rawStyle === 'fin') {
      return SIGNATURE_DEFAULTS[this.creatureType] || 'classic';
    }
    if (rawStyle === 'fork') return 'feather';
    if (TAIL_STYLE_CATALOG.some((t) => t.id === rawStyle)) return rawStyle;
    return SIGNATURE_DEFAULTS[this.creatureType] || 'classic';
  }

  /**
   * True when an organic snake should taper completely on its own continuous Catmull-Rom spline
   * rather than terminating early in a separate rigid attachment mesh.
   */
  usesContinuousOrganicTaper() {
    if (this.creatureType === 'cobra' && this.styleId === 'whip') return true;
    if (this.creatureType === 'viper' && this.styleId === 'classic') return true;
    return false;
  }

  track(res) {
    this.disposables.push(res);
    return res;
  }

  setStyle(rawStyle) {
    this.rawStyle = rawStyle || 'auto';
    const resolved = this.resolveStyle(rawStyle);
    if (resolved === this.styleId) return;
    this.styleId = resolved;
    this.clearMeshes();
    this.build(resolved);
  }

  clearMeshes() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    for (const d of this.disposables) {
      if (d && typeof d.dispose === 'function') d.dispose();
    }
    this.disposables = [];
    this.animatedParts = [];
  }

  addSocketCone(radius, length, mat, zOverlap = 0.22) {
    const geo = this.track(new THREE.ConeGeometry(radius, length, 12));
    geo.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = -length * 0.5 + zOverlap;
    this.group.add(mesh);
    return mesh;
  }

  build(style) {
    const bodyMat =
      this.materials.dorsalSkin ||
      this.materials.titanium ||
      this.materials.hoodSkin;
    const crystalMat =
      this.materials.crystalSpines ||
      this.materials.cyanCowl ||
      this.materials.dorsalSkin ||
      bodyMat;
    const glowMat =
      this.materials.energyCore ||
      this.materials.innerVeins ||
      this.materials.energyChannels ||
      this.materials.hoodGlow ||
      crystalMat;
    const accentMat =
      this.materials.orangeAccent ||
      this.materials.edge ||
      glowMat;

    if (style === 'classic') {
      this.addSocketCone(0.14, 0.95, bodyMat);
      return;
    }

    if (style === 'whip') {
      this.addSocketCone(0.12, 0.72, bodyMat);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0.12),
        new THREE.Vector3(0.05, 0.01, -0.45),
        new THREE.Vector3(-0.08, 0.02, -1.05),
        new THREE.Vector3(0.06, 0.04, -1.65)
      ]);
      const whipGeo = this.track(new THREE.TubeGeometry(curve, 18, 0.055, 8, false));
      const pos = whipGeo.attributes.position;
      const v = new THREE.Vector3();
      const c = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        const ring = Math.floor(i / 9);
        const t = Math.min(1, ring / 18);
        curve.getPointAt(t, c);
        v.fromBufferAttribute(pos, i).sub(c).multiplyScalar(1 - t * 0.9).add(c);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      whipGeo.computeVertexNormals();
      this.group.add(new THREE.Mesh(whipGeo, bodyMat));
      return;
    }

    if (style === 'blade') {
      // Sculpted organic teardrop Dragon tail fin merging seamlessly from the tapered spine tip
      this.addSocketCone(0.09, 0.65, bodyMat, 0.2);

      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0.14, 0.02);
      bladeShape.quadraticCurveTo(-0.18, 0.14, -0.52, 0.22);
      bladeShape.quadraticCurveTo(-0.88, 0.24, -1.24, 0.08);
      bladeShape.quadraticCurveTo(-0.92, -0.02, -0.58, -0.08);
      bladeShape.quadraticCurveTo(-0.24, -0.06, 0.14, -0.02);
      bladeShape.closePath();

      const bladeGeo = this.track(
        new THREE.ExtrudeGeometry(bladeShape, {
          depth: 0.032,
          bevelEnabled: true,
          bevelThickness: 0.012,
          bevelSize: 0.01,
          bevelSegments: 2,
          curveSegments: 14
        })
      );
      bladeGeo.rotateY(Math.PI / 2);
      bladeGeo.translate(-0.016, 0.01, 0);
      this.group.add(new THREE.Mesh(bladeGeo, crystalMat));

      // Subtle lateral horizontal fin webbing tapering cleanly to the tip
      const sideWebShape = new THREE.Shape();
      sideWebShape.moveTo(0, 0.12);
      sideWebShape.quadraticCurveTo(0.22, -0.18, 0.14, -0.62);
      sideWebShape.quadraticCurveTo(0.08, -0.95, 0, -1.22);
      sideWebShape.quadraticCurveTo(-0.08, -0.95, -0.14, -0.62);
      sideWebShape.quadraticCurveTo(-0.22, -0.18, 0, 0.12);
      sideWebShape.closePath();

      const webGeo = this.track(
        new THREE.ExtrudeGeometry(sideWebShape, {
          depth: 0.024,
          bevelEnabled: true,
          bevelThickness: 0.008,
          bevelSize: 0.008,
          bevelSegments: 2,
          curveSegments: 12
        })
      );
      webGeo.rotateX(-Math.PI / 2);
      this.group.add(new THREE.Mesh(webGeo, bodyMat));
      return;
    }

    if (style === 'crystal') {
      this.addSocketCone(0.14, 1.05, bodyMat);
      const spikeGeo = this.track(new THREE.ConeGeometry(0.048, 0.24, 5));
      for (let i = 0; i < 5; i++) {
        const t = i / 4;
        const s = new THREE.Mesh(spikeGeo, crystalMat);
        s.rotation.x = -0.58;
        s.scale.setScalar(1.0 - t * 0.55);
        s.position.set(0, 0.1 - t * 0.06, -0.02 - i * 0.18);
        this.group.add(s);
      }
      return;
    }

    if (style === 'energy') {
      this.addSocketCone(0.12, 0.72, bodyMat);
      const streakGeo = this.track(new THREE.ConeGeometry(0.042, 0.98, 6));
      streakGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 3; i++) {
        const angle = (i - 1) * 0.22;
        const streak = new THREE.Mesh(streakGeo, glowMat);
        streak.rotation.y = angle;
        streak.position.set(Math.sin(angle) * 0.14, i === 1 ? 0.02 : 0, -0.45);
        this.group.add(streak);
        this.animatedParts.push({ mesh: streak, type: 'pulse', phase: i * 0.9 });
      }
      return;
    }

    if (style === 'feather') {
      // Smooth curved tapered plume vanes (NO square boxes!)
      this.addSocketCone(0.12, 0.92, bodyMat);
      const plumeShape = new THREE.Shape();
      plumeShape.moveTo(0, 0.12);
      plumeShape.bezierCurveTo(0.28, -0.1, 0.3, -0.68, 0, -1.16);
      plumeShape.bezierCurveTo(-0.3, -0.68, -0.28, -0.1, 0, 0.12);
      const plumeGeo = this.track(
        new THREE.ExtrudeGeometry(plumeShape, {
          depth: 0.024,
          bevelEnabled: true,
          bevelThickness: 0.008,
          bevelSize: 0.008,
          bevelSegments: 2,
          curveSegments: 14
        })
      );
      plumeGeo.rotateX(-Math.PI / 2);
      this.group.add(new THREE.Mesh(plumeGeo, crystalMat));
      return;
    }

    if (style === 'ring') {
      // Compact articulated Mech Bot tapering rings + emitter stinger cone
      this.addSocketCone(0.14, 0.95, bodyMat);
      this.addSocketCone(0.075, 0.9, glowMat);
      for (let i = 0; i < 4; i++) {
        const t = i / 3;
        const r = 0.16 - t * 0.085;
        const z = -0.02 - i * 0.18;
        const collar = new THREE.Mesh(
          this.track(new THREE.TorusGeometry(r, 0.026, 8, 14)),
          bodyMat
        );
        collar.position.set(0, 0, z);
        this.group.add(collar);

        const glowRing = new THREE.Mesh(
          this.track(new THREE.TorusGeometry(r * 0.9, 0.018, 6, 14)),
          i === 2 ? accentMat : glowMat
        );
        glowRing.position.set(0, 0, z - 0.08);
        this.group.add(glowRing);
        this.animatedParts.push({ mesh: glowRing, type: 'spin', speed: (i % 2 === 0 ? 1 : -1) * 3.0 });
      }

      // Integrated rear finned titanium emitter blades matching Mech Tail artwork
      const finGeo = this.track(new THREE.ConeGeometry(0.036, 0.34, 4));
      finGeo.rotateX(-Math.PI / 2);
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(finGeo, bodyMat);
        fin.scale.set(0.35, 1.35, 1.0);
        fin.rotation.y = side * 0.14;
        fin.position.set(side * 0.08, 0.01, -0.58);
        this.group.add(fin);
      }
      return;
    }

    if (style === 'flame') {
      this.addSocketCone(0.12, 0.72, bodyMat);
      const tongueGeo = this.track(new THREE.ConeGeometry(0.095, 0.88, 6));
      tongueGeo.rotateX(-Math.PI / 2);
      for (let i = 0; i < 4; i++) {
        const f = new THREE.Mesh(tongueGeo, i % 2 === 0 ? crystalMat : glowMat);
        f.position.set(
          Math.sin(i * 1.5) * 0.06,
          0.02 + (i % 2) * 0.03,
          -0.44 - (i % 2) * 0.14
        );
        f.scale.setScalar(1.0 - i * 0.14);
        this.group.add(f);
        this.animatedParts.push({ mesh: f, type: 'flame', phase: i * 1.3 });
      }
    }
  }

  /**
   * Attaches seamlessly at (attachPos) facing forward along (tan),
   * optionally scaling along its length axis by tailLengthScale.
   */
  update(attachPos, tan, scale, time, dt, tailLengthScale = 1.0) {
    this.group.position.copy(attachPos);
    const wag = Math.sin(time * 7.8) * 0.14;
    this._lookTarget.set(
      attachPos.x + tan.x - tan.z * wag,
      attachPos.y + tan.y * 0.5,
      attachPos.z + tan.z + tan.x * wag
    );
    this.group.lookAt(this._lookTarget);
    this.group.scale.set(scale, scale, scale * tailLengthScale);

    for (const p of this.animatedParts) {
      if (p.type === 'spin') {
        p.mesh.rotation.z += dt * p.speed;
      } else if (p.type === 'pulse') {
        const s = 0.85 + 0.25 * Math.sin(time * 10 + p.phase);
        p.mesh.scale.set(1, 1, s);
      } else if (p.type === 'flame') {
        const s = 0.8 + 0.35 * Math.sin(time * 14 + p.phase);
        p.mesh.scale.set(0.9, 0.9, s);
      }
    }
  }

  dispose() {
    this.clearMeshes();
  }
}
