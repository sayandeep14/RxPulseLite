"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import type { Line2 } from "three-stdlib";
import * as THREE from "three";

export type SceneVariant = "hero" | "subtle";

// ---- ECG waveform math (P wave, QRS complex, T wave) ----
function ecgWave(x: number): number {
  const period = 6;
  const t = ((x % period) + period) % period;
  let y = 0;
  y += 0.14 * Math.exp(-Math.pow((t - 1.0) / 0.25, 2)); // P wave
  y += -0.09 * Math.exp(-Math.pow((t - 2.0) / 0.08, 2)); // Q
  y += 1.0 * Math.exp(-Math.pow((t - 2.2) / 0.055, 2)); // R spike
  y += -0.28 * Math.exp(-Math.pow((t - 2.45) / 0.09, 2)); // S
  y += 0.26 * Math.exp(-Math.pow((t - 3.7) / 0.42, 2)); // T wave
  return y;
}

function EcgPulseLine({
  color,
  yOffset = 0,
  amplitude = 1.3,
  speed = 2.2,
  lineWidth = 2.4,
  phase = 0,
  z = 0,
}: {
  color: string;
  yOffset?: number;
  amplitude?: number;
  speed?: number;
  lineWidth?: number;
  phase?: number;
  z?: number;
}) {
  const N = 260;
  const WIDTH = 22;
  const lineRef = useRef<Line2>(null);

  const points = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1) - 0.5) * WIDTH;
      arr.push([x, yOffset, z]);
    }
    return arr;
  }, [yOffset, z]);

  const flat = useMemo(() => new Float32Array(N * 3), []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1) - 0.5) * WIDTH;
      const y = ecgWave(x - time * speed + phase) * amplitude + yOffset;
      flat[i * 3] = x;
      flat[i * 3 + 1] = y;
      flat[i * 3 + 2] = z;
    }
    lineRef.current?.geometry.setPositions(flat);
  });

  return <Line ref={lineRef} points={points} color={color} lineWidth={lineWidth} />;
}

function ParticleField({ count, color }: { count: number; color: string }) {
  const ref = useRef<THREE.Points>(null);

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 30;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 18;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 14 - 4;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (ref.current) {
      ref.current.rotation.y = state.clock.elapsedTime * 0.02;
      ref.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.05) * 0.05;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.055}
        color={color}
        transparent
        opacity={0.55}
        sizeAttenuation
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

function CameraRig() {
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    state.camera.position.x = Math.sin(t * 0.14) * 0.7 + state.pointer.x * 0.6;
    state.camera.position.y = Math.cos(t * 0.11) * 0.35 + state.pointer.y * 0.35;
    state.camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function PulseScene({ variant = "hero" }: { variant?: SceneVariant }) {
  const isHero = variant === "hero";
  return (
    <Canvas
      camera={{ position: [0, 0, 9], fov: 55 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      style={{ pointerEvents: "none" }}
    >
      {isHero && <color attach="background" args={["#04141b"]} />}
      {isHero && <fog attach="fog" args={["#04141b", 10, 26]} />}
      <ambientLight intensity={0.5} />

      <ParticleField count={isHero ? 900 : 380} color="#2dd4bf" />

      <EcgPulseLine color="#5eead4" amplitude={1.35} speed={2.2} lineWidth={isHero ? 2.6 : 1.8} />
      <EcgPulseLine
        color="#0d9488"
        yOffset={-2.4}
        amplitude={0.7}
        speed={1.5}
        phase={2}
        lineWidth={isHero ? 1.4 : 1}
        z={-3}
      />
      <EcgPulseLine
        color="#22d3ee"
        yOffset={2.6}
        amplitude={0.55}
        speed={2.8}
        phase={4}
        lineWidth={isHero ? 1.2 : 0.9}
        z={-2}
      />

      <CameraRig />

      <EffectComposer>
        <Bloom
          intensity={isHero ? 1.15 : 0.7}
          luminanceThreshold={0.12}
          luminanceSmoothing={0.9}
          mipmapBlur
        />
      </EffectComposer>
    </Canvas>
  );
}
