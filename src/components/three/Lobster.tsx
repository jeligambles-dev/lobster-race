'use client';

import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface LobsterProps {
  color: string;
  position: [number, number, number];
  progress: number;
  isRacing: boolean;
  isWinner: boolean;
}

export default function Lobster({
  color,
  position,
  progress,
  isRacing,
  isWinner,
}: LobsterProps) {
  const groupRef = useRef<THREE.Group>(null!);
  const legsRef = useRef<THREE.Group>(null!);
  const leftClawRef = useRef<THREE.Group>(null!);
  const rightClawRef = useRef<THREE.Group>(null!);

  const lobsterMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.2 }),
    [color],
  );

  const darkMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color).multiplyScalar(0.6),
        roughness: 0.7,
        metalness: 0.1,
      }),
    [color],
  );

  const antennaMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color).multiplyScalar(0.8),
        roughness: 0.5,
        metalness: 0.1,
      }),
    [color],
  );

  useFrame((state) => {
    if (!groupRef.current) return;
    const t = state.clock.elapsedTime;

    if (isWinner) {
      // Celebration bounce
      groupRef.current.position.y = position[1] + Math.abs(Math.sin(t * 6)) * 0.4;
      groupRef.current.rotation.z = Math.sin(t * 8) * 0.15;
      // Claws open and close excitedly
      if (leftClawRef.current) {
        leftClawRef.current.rotation.y = Math.sin(t * 10) * 0.4;
      }
      if (rightClawRef.current) {
        rightClawRef.current.rotation.y = -Math.sin(t * 10) * 0.4;
      }
    } else if (isRacing) {
      // Scuttle animation: body wobble
      groupRef.current.rotation.z = Math.sin(t * 12) * 0.06;
      groupRef.current.position.y = position[1] + Math.sin(t * 16) * 0.02;

      // Leg movement
      if (legsRef.current) {
        legsRef.current.children.forEach((leg, i) => {
          const phase = (i * Math.PI) / 4;
          leg.rotation.x = Math.sin(t * 14 + phase) * 0.4;
        });
      }

      // Claw movement while racing
      if (leftClawRef.current) {
        leftClawRef.current.rotation.y = Math.sin(t * 5) * 0.1;
      }
      if (rightClawRef.current) {
        rightClawRef.current.rotation.y = -Math.sin(t * 5) * 0.1;
      }
    } else {
      // Idle: subtle breathing/sway
      groupRef.current.position.y = position[1] + Math.sin(t * 2) * 0.01;
      groupRef.current.rotation.z = 0;

      if (legsRef.current) {
        legsRef.current.children.forEach((leg) => {
          leg.rotation.x = 0;
        });
      }
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Entire lobster faces +X direction */}
      <group scale={[0.5, 0.5, 0.5]}>
        {/* === BODY === */}
        {/* Main body: ellipsoid elongated along X (facing direction) */}
        <mesh scale={[1.4, 0.7, 0.9]} material={lobsterMaterial}>
          <sphereGeometry args={[0.5, 16, 12]} />
        </mesh>

        {/* Body segments - slight ridges along the top */}
        {[0.15, 0.0, -0.15].map((xOff, i) => (
          <mesh
            key={`segment-${i}`}
            position={[xOff, 0.28, 0]}
            scale={[0.2, 0.06, 0.7]}
            material={darkMaterial}
          >
            <boxGeometry args={[1, 1, 1]} />
          </mesh>
        ))}

        {/* === HEAD === */}
        <mesh position={[0.55, 0.05, 0]} scale={[0.5, 0.5, 0.6]} material={lobsterMaterial}>
          <sphereGeometry args={[0.35, 12, 10]} />
        </mesh>

        {/* Eyes */}
        <mesh position={[0.7, 0.2, 0.12]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#111111" />
        </mesh>
        <mesh position={[0.7, 0.2, -0.12]}>
          <sphereGeometry args={[0.06, 8, 8]} />
          <meshStandardMaterial color="#111111" />
        </mesh>
        {/* Eye stalks */}
        <mesh position={[0.65, 0.17, 0.1]} rotation={[0, 0, 0.5]}>
          <cylinderGeometry args={[0.025, 0.03, 0.12, 6]} />
          <primitive object={darkMaterial} attach="material" />
        </mesh>
        <mesh position={[0.65, 0.17, -0.1]} rotation={[0, 0, 0.5]}>
          <cylinderGeometry args={[0.025, 0.03, 0.12, 6]} />
          <primitive object={darkMaterial} attach="material" />
        </mesh>

        {/* === ANTENNAE === */}
        {/* Long antennae */}
        <mesh
          position={[0.95, 0.12, 0.08]}
          rotation={[0.2, 0, 0.8]}
          material={antennaMaterial}
        >
          <cylinderGeometry args={[0.01, 0.005, 0.9, 4]} />
        </mesh>
        <mesh
          position={[0.95, 0.12, -0.08]}
          rotation={[-0.2, 0, 0.8]}
          material={antennaMaterial}
        >
          <cylinderGeometry args={[0.01, 0.005, 0.9, 4]} />
        </mesh>
        {/* Short antennae */}
        <mesh
          position={[0.82, 0.08, 0.14]}
          rotation={[0.4, 0, 0.6]}
          material={antennaMaterial}
        >
          <cylinderGeometry args={[0.008, 0.004, 0.4, 4]} />
        </mesh>
        <mesh
          position={[0.82, 0.08, -0.14]}
          rotation={[-0.4, 0, 0.6]}
          material={antennaMaterial}
        >
          <cylinderGeometry args={[0.008, 0.004, 0.4, 4]} />
        </mesh>

        {/* === CLAWS === */}
        {/* Left claw (positive Z side) */}
        <group ref={leftClawRef} position={[0.5, -0.05, 0.35]}>
          {/* Arm segment */}
          <mesh position={[0.2, 0, 0.05]} rotation={[0.3, 0, 0]} material={lobsterMaterial}>
            <cylinderGeometry args={[0.06, 0.05, 0.35, 8]} />
          </mesh>
          {/* Claw pincer - upper */}
          <mesh
            position={[0.38, 0.04, 0.1]}
            scale={[1.3, 0.5, 0.8]}
            material={lobsterMaterial}
          >
            <sphereGeometry args={[0.12, 10, 8]} />
          </mesh>
          {/* Claw pincer - lower */}
          <mesh
            position={[0.38, -0.04, 0.1]}
            scale={[1.3, 0.4, 0.7]}
            material={darkMaterial}
          >
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
        </group>

        {/* Right claw (negative Z side) */}
        <group ref={rightClawRef} position={[0.5, -0.05, -0.35]}>
          {/* Arm segment */}
          <mesh position={[0.2, 0, -0.05]} rotation={[-0.3, 0, 0]} material={lobsterMaterial}>
            <cylinderGeometry args={[0.06, 0.05, 0.35, 8]} />
          </mesh>
          {/* Claw pincer - upper */}
          <mesh
            position={[0.38, 0.04, -0.1]}
            scale={[1.3, 0.5, 0.8]}
            material={lobsterMaterial}
          >
            <sphereGeometry args={[0.12, 10, 8]} />
          </mesh>
          {/* Claw pincer - lower */}
          <mesh
            position={[0.38, -0.04, -0.1]}
            scale={[1.3, 0.4, 0.7]}
            material={darkMaterial}
          >
            <sphereGeometry args={[0.1, 10, 8]} />
          </mesh>
        </group>

        {/* === LEGS (8 total, 4 per side) === */}
        <group ref={legsRef}>
          {/* Left legs (positive Z) */}
          {[0.25, 0.08, -0.08, -0.25].map((xOff, i) => (
            <mesh
              key={`left-leg-${i}`}
              position={[xOff, -0.25, 0.3]}
              rotation={[0.6, 0, 0.3]}
              material={darkMaterial}
            >
              <cylinderGeometry args={[0.02, 0.015, 0.4, 5]} />
            </mesh>
          ))}
          {/* Right legs (negative Z) */}
          {[0.25, 0.08, -0.08, -0.25].map((xOff, i) => (
            <mesh
              key={`right-leg-${i}`}
              position={[xOff, -0.25, -0.3]}
              rotation={[-0.6, 0, -0.3]}
              material={darkMaterial}
            >
              <cylinderGeometry args={[0.02, 0.015, 0.4, 5]} />
            </mesh>
          ))}
        </group>

        {/* === TAIL === */}
        {/* Tail segments (tapering toward the back) */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={`tail-seg-${i}`}
            position={[-0.55 - i * 0.2, 0.02 + i * 0.02, 0]}
            scale={[0.8 - i * 0.15, 0.5 - i * 0.1, 0.9 - i * 0.15]}
            material={i % 2 === 0 ? lobsterMaterial : darkMaterial}
          >
            <sphereGeometry args={[0.25, 10, 8]} />
          </mesh>
        ))}

        {/* Tail fan - center piece */}
        <mesh
          position={[-1.05, 0.08, 0]}
          rotation={[0, 0, -0.2]}
          scale={[1.4, 0.15, 1]}
          material={lobsterMaterial}
        >
          <sphereGeometry args={[0.18, 10, 8]} />
        </mesh>

        {/* Tail fan - side pieces */}
        <mesh
          position={[-1.0, 0.08, 0.14]}
          rotation={[0.3, 0, -0.15]}
          scale={[1.2, 0.12, 0.8]}
          material={darkMaterial}
        >
          <sphereGeometry args={[0.15, 10, 8]} />
        </mesh>
        <mesh
          position={[-1.0, 0.08, -0.14]}
          rotation={[-0.3, 0, -0.15]}
          scale={[1.2, 0.12, 0.8]}
          material={darkMaterial}
        >
          <sphereGeometry args={[0.15, 10, 8]} />
        </mesh>
      </group>
    </group>
  );
}
