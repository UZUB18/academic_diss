"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

type SpectralGhostProps = {
  size?: number;
  zIndex?: number;
};

type TrailUserData = {
  life: number;
  decay: number;
  driftX: number;
  driftY: number;
  driftZ: number;
  spin: number;
  baseScale: number;
  swirlPhase: number;
};

type TrailParticle = THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> & {
  userData: TrailUserData;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export default function SpectralGhost({ size = 170, zIndex = 90 }: SpectralGhostProps) {
  const ghostHostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = ghostHostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(size, size, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.pointerEvents = "none";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.set(0, 0, 8);

    const ghostGroup = new THREE.Group();
    scene.add(ghostGroup);

    const trailGroup = new THREE.Group();
    trailGroup.renderOrder = 0;
    scene.add(trailGroup);

    const ghostGeometry = new THREE.SphereGeometry(1.35, 42, 42);
    const positionAttribute = ghostGeometry.getAttribute("position");
    const positions = positionAttribute.array as Float32Array;
    for (let i = 0; i < positions.length; i += 3) {
      if (positions[i + 1] < -0.15) {
        const x = positions[i];
        const z = positions[i + 2];
        const waveA = Math.sin(x * 5.1) * 0.2;
        const waveB = Math.cos(z * 4.3) * 0.16;
        positions[i + 1] = -1.45 + waveA + waveB;
      }
    }
    ghostGeometry.computeVertexNormals();

    const ghostMaterial = new THREE.MeshStandardMaterial({
      color: 0x102028,
      transparent: true,
      opacity: 0.9,
      emissive: 0xff5c00,
      emissiveIntensity: 1.6,
      roughness: 0.15,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const ghostBody = new THREE.Mesh(ghostGeometry, ghostMaterial);
    ghostBody.renderOrder = 1;
    ghostGroup.add(ghostBody);

    const eyeGroup = new THREE.Group();
    ghostGroup.add(eyeGroup);

    const socketGeometry = new THREE.SphereGeometry(0.22, 12, 12);
    const socketMaterial = new THREE.MeshBasicMaterial({ color: 0x000000 });

    const leftSocket = new THREE.Mesh(socketGeometry, socketMaterial);
    leftSocket.position.set(-0.38, 0.22, 1.15);
    leftSocket.scale.set(1.2, 1.0, 0.5);
    eyeGroup.add(leftSocket);

    const rightSocket = new THREE.Mesh(socketGeometry, socketMaterial);
    rightSocket.position.set(0.38, 0.22, 1.15);
    rightSocket.scale.set(1.2, 1.0, 0.5);
    eyeGroup.add(rightSocket);

    const eyeGeometry = new THREE.SphereGeometry(0.14, 12, 12);
    const eyeGlowGeometry = new THREE.SphereGeometry(0.28, 12, 12);

    const leftEyeMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    });
    const rightEyeMaterial = leftEyeMaterial.clone();

    const leftEye = new THREE.Mesh(eyeGeometry, leftEyeMaterial);
    leftEye.position.set(-0.38, 0.22, 1.24);
    eyeGroup.add(leftEye);

    const rightEye = new THREE.Mesh(eyeGeometry, rightEyeMaterial);
    rightEye.position.set(0.38, 0.22, 1.24);
    eyeGroup.add(rightEye);

    const leftOuterEyeMaterial = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.18,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    });
    const rightOuterEyeMaterial = leftOuterEyeMaterial.clone();

    const leftOuterGlow = new THREE.Mesh(eyeGlowGeometry, leftOuterEyeMaterial);
    leftOuterGlow.position.set(-0.38, 0.22, 1.2);
    eyeGroup.add(leftOuterGlow);

    const rightOuterGlow = new THREE.Mesh(eyeGlowGeometry, rightOuterEyeMaterial);
    rightOuterGlow.position.set(0.38, 0.22, 1.2);
    eyeGroup.add(rightOuterGlow);

    const ambientLight = new THREE.AmbientLight(0x6a7498, 0.7);
    scene.add(ambientLight);

    const rimLight = new THREE.DirectionalLight(0x9edcff, 1.2);
    rimLight.position.set(1.5, 1.8, 2.6);
    scene.add(rimLight);

    const edgeLight = new THREE.DirectionalLight(0x4b6eff, 0.3);
    edgeLight.position.set(-2, 1, -1);
    scene.add(edgeLight);

    const MAX_TRAIL_PARTICLES = 72;
    const trailGeometry = new THREE.SphereGeometry(0.08, 8, 8);
    const trailPool: TrailParticle[] = [];
    const activeTrail: TrailParticle[] = [];
    const trailDirection = new THREE.Vector2(0, 1);

    const createTrailParticle = (): TrailParticle => {
      const material = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      });
      const particle = new THREE.Mesh(trailGeometry, material) as TrailParticle;
      particle.visible = false;
      particle.userData = {
        life: 0,
        decay: 0.025,
        driftX: 0,
        driftY: 0,
        driftZ: 0,
        spin: 0,
        baseScale: 1,
        swirlPhase: 0,
      };
      trailGroup.add(particle);
      return particle;
    };

    for (let i = 0; i < MAX_TRAIL_PARTICLES; i++) {
      trailPool.push(createTrailParticle());
    }

    const recycleTrailParticle = (particle: TrailParticle) => {
      particle.visible = false;
      particle.material.opacity = 0;
      trailPool.push(particle);
    };

    const acquireTrailParticle = (): TrailParticle | null => {
      if (trailPool.length > 0) {
        return trailPool.pop() ?? null;
      }
      if (activeTrail.length > 0) {
        return activeTrail.shift() ?? null;
      }
      return null;
    };

    const spawnTrailParticle = (speed: number) => {
      const particle = acquireTrailParticle();
      if (!particle) return;

      const speedStrength = clamp(speed / 2.2, 0, 1);
      const data = particle.userData;
      data.life = 1;
      data.decay = 0.012 + Math.random() * 0.01;
      data.baseScale = 1.2 + Math.random() * 0.9;
      data.driftX =
        trailDirection.x * (0.012 + speedStrength * 0.03) +
        (Math.random() - 0.5) * 0.01;
      data.driftY =
        trailDirection.y * (0.01 + speedStrength * 0.028) +
        0.005 +
        (Math.random() - 0.5) * 0.01;
      data.driftZ = -0.002 - Math.random() * 0.004;
      data.spin = (Math.random() - 0.5) * 0.12;
      data.swirlPhase = Math.random() * Math.PI * 2;

      particle.position.set(
        (Math.random() - 0.5) * 0.35 - trailDirection.x * (0.45 + Math.random() * 0.2),
        ghostGroup.position.y +
          (Math.random() - 0.5) * 0.26 -
          trailDirection.y * (0.24 + Math.random() * 0.14),
        -0.55 - Math.random() * 0.75,
      );
      particle.scale.setScalar(data.baseScale);
      particle.visible = true;
      particle.material.opacity = 0;

      activeTrail.push(particle);
    };

    const isDesktopPointer =
      window.matchMedia("(pointer: fine)").matches &&
      window.matchMedia("(hover: hover)").matches;

    let rafId = 0;
    let angle = 0;
    let glowMomentum = 0;
    let lastTrailSpawnTime = 0;

    const targetPosition = new THREE.Vector2(
      window.innerWidth * 0.78,
      window.innerHeight * 0.35,
    );
    const ghostPosition = targetPosition.clone();
    const previousGhostPosition = ghostPosition.clone();
    const previousPointer = targetPosition.clone();

    const placeGhost = () => {
      host.style.transform = `translate3d(${ghostPosition.x - size / 2}px, ${ghostPosition.y - size / 2}px, 0)`;
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!isDesktopPointer) return;
      const nextX = clamp(event.clientX + 24, size / 2, window.innerWidth - size / 2);
      const nextY = clamp(event.clientY - 30, size / 2, window.innerHeight - size / 2);
      targetPosition.set(nextX, nextY);

      const pointerSpeed = Math.hypot(nextX - previousPointer.x, nextY - previousPointer.y);
      glowMomentum = clamp(glowMomentum + pointerSpeed / 180, 0, 1);
      previousPointer.set(nextX, nextY);
    };

    const onResize = () => {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(size, size, false);
      targetPosition.set(
        clamp(targetPosition.x, size / 2, window.innerWidth - size / 2),
        clamp(targetPosition.y, size / 2, window.innerHeight - size / 2),
      );
      ghostPosition.copy(targetPosition);
      previousGhostPosition.copy(ghostPosition);
      placeGhost();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);
    placeGhost();

    const animate = (timestamp: number) => {
      rafId = window.requestAnimationFrame(animate);
      const time = timestamp * 0.001;

      if (isDesktopPointer) {
        ghostPosition.lerp(targetPosition, 0.1);
      } else {
        angle += 0.01;
        targetPosition.set(
          window.innerWidth * 0.5 + Math.cos(angle) * 45,
          window.innerHeight * 0.4 + Math.sin(angle * 1.3) * 25,
        );
        ghostPosition.lerp(targetPosition, 0.04);
      }

      const velocityX = ghostPosition.x - previousGhostPosition.x;
      const velocityY = ghostPosition.y - previousGhostPosition.y;
      previousGhostPosition.copy(ghostPosition);

      placeGhost();

      ghostGroup.position.y = Math.sin(time * 2.1) * 0.1 + Math.cos(time * 1.35) * 0.04;

      const targetTiltZ = clamp(-velocityX * 0.01, -0.25, 0.25);
      const targetTiltX = clamp(velocityY * 0.01, -0.16, 0.16);
      ghostBody.rotation.z = THREE.MathUtils.lerp(ghostBody.rotation.z, targetTiltZ, 0.12);
      ghostBody.rotation.x = THREE.MathUtils.lerp(ghostBody.rotation.x, targetTiltX, 0.12);
      ghostBody.rotation.y = Math.sin(time * 1.2) * 0.08;

      const pulse = 0.5 + Math.sin(time * 2.6) * 0.5;
      const bodyScale = 1 + Math.sin(time * 1.8) * 0.025;
      ghostBody.scale.setScalar(bodyScale);
      ghostMaterial.emissiveIntensity = 1.3 + pulse * 1.2;

      glowMomentum *= 0.94;
      const eyeOpacity = clamp(0.32 + pulse * 0.28 + glowMomentum * 0.22, 0.28, 0.9);
      leftEyeMaterial.opacity = eyeOpacity;
      rightEyeMaterial.opacity = eyeOpacity;
      leftOuterEyeMaterial.opacity = eyeOpacity * 0.55;
      rightOuterEyeMaterial.opacity = eyeOpacity * 0.55;

      const movementSpeed = Math.hypot(velocityX, velocityY);
      const shouldSpawnTrail = movementSpeed > 0.04 && timestamp - lastTrailSpawnTime >= 20;
      if (shouldSpawnTrail) {
        const invSpeed = 1 / movementSpeed;
        trailDirection.set(-velocityX * invSpeed, -velocityY * invSpeed);
        const spawnCount = movementSpeed > 2.2 ? 4 : movementSpeed > 1.2 ? 3 : 2;
        for (let i = 0; i < spawnCount; i++) {
          spawnTrailParticle(movementSpeed);
        }
        lastTrailSpawnTime = timestamp;
      }

      for (let i = activeTrail.length - 1; i >= 0; i--) {
        const particle = activeTrail[i];
        const data = particle.userData;
        data.life -= data.decay;

        if (data.life <= 0) {
          activeTrail.splice(i, 1);
          recycleTrailParticle(particle);
          continue;
        }

        particle.position.x += data.driftX + Math.sin(time * 2.2 + data.swirlPhase) * 0.0018;
        particle.position.y += data.driftY;
        particle.position.z += data.driftZ;
        particle.rotation.z += data.spin;

        const growth = (1 - data.life) * 1.9;
        particle.scale.setScalar(data.baseScale + growth);
        particle.material.opacity = clamp(data.life * 0.55, 0, 0.55);
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      activeTrail.length = 0;
      trailPool.length = 0;

      const disposedGeometries = new Set<THREE.BufferGeometry>();
      const disposedMaterials = new Set<THREE.Material>();
      scene.traverse((object: THREE.Object3D) => {
        if (!(object instanceof THREE.Mesh)) return;
        if (!disposedGeometries.has(object.geometry)) {
          object.geometry.dispose();
          disposedGeometries.add(object.geometry);
        }
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (disposedMaterials.has(material)) continue;
          material.dispose();
          disposedMaterials.add(material);
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [size]);

  return (
    <div
      aria-hidden
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        zIndex,
      }}
    >
      <div
        ref={ghostHostRef}
        style={{
          position: "absolute",
          width: `${size}px`,
          height: `${size}px`,
          willChange: "transform",
          filter: "drop-shadow(0 0 20px rgba(255, 120, 0, 0.35))",
        }}
      />
    </div>
  );
}
