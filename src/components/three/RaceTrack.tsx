'use client';

import React, { useMemo } from 'react';
import { Text } from '@react-three/drei';

const TRACK_LENGTH = 50;
const LANE_COUNT = 6;
const LANE_SPACING = 2;
const TRACK_WIDTH = LANE_COUNT * LANE_SPACING + 2;

function Seaweed({ position }: { position: [number, number, number] }) {
  const color = useMemo(
    () => (Math.random() > 0.5 ? '#2d6a4f' : '#40916c'),
    [],
  );

  const blades = useMemo(() => {
    const result: { height: number; offset: [number, number]; rotation: number }[] = [];
    const count = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < count; i++) {
      result.push({
        height: 0.5 + Math.random() * 1.2,
        offset: [(Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3],
        rotation: (Math.random() - 0.5) * 0.4,
      });
    }
    return result;
  }, []);

  return (
    <group position={position}>
      {blades.map((blade, i) => (
        <mesh
          key={i}
          position={[blade.offset[0], blade.height / 2, blade.offset[1]]}
          rotation={[blade.rotation, 0, blade.rotation * 0.5]}
        >
          <cylinderGeometry args={[0.03, 0.06, blade.height, 5]} />
          <meshStandardMaterial color={color} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

function Rock({ position, scale }: { position: [number, number, number]; scale: number }) {
  const color = useMemo(() => {
    const colors = ['#6b705c', '#7f8074', '#a5a58d', '#808078'];
    return colors[Math.floor(Math.random() * colors.length)];
  }, []);

  return (
    <mesh position={position} scale={[scale, scale * 0.6, scale * 0.9]}>
      <dodecahedronGeometry args={[0.4, 0]} />
      <meshStandardMaterial color={color} roughness={0.9} flatShading />
    </mesh>
  );
}

export default function RaceTrack() {
  // Pre-compute decorative element positions so they are stable across renders
  const decorations = useMemo(() => {
    const seaweeds: [number, number, number][] = [];
    const rocks: { pos: [number, number, number]; scale: number }[] = [];

    // Seaweed along the edges of the track
    for (let i = 0; i < 18; i++) {
      const x = Math.random() * TRACK_LENGTH - 2;
      const side = Math.random() > 0.5 ? 1 : -1;
      const z =
        side * (TRACK_WIDTH / 2 + 0.5 + Math.random() * 2);
      seaweeds.push([x, 0, z]);
    }

    // Rocks scattered along edges
    for (let i = 0; i < 12; i++) {
      const x = Math.random() * TRACK_LENGTH - 2;
      const side = Math.random() > 0.5 ? 1 : -1;
      const z =
        side * (TRACK_WIDTH / 2 + 1 + Math.random() * 3);
      rocks.push({ pos: [x, 0.1, z], scale: 0.4 + Math.random() * 0.8 });
    }

    return { seaweeds, rocks };
  }, []);

  // Lane center Z positions: centered around z=0
  const laneCenters = useMemo(() => {
    const centers: number[] = [];
    for (let i = 0; i < LANE_COUNT; i++) {
      centers.push((i - (LANE_COUNT - 1) / 2) * LANE_SPACING);
    }
    return centers;
  }, []);

  return (
    <group>
      {/* === SANDY OCEAN FLOOR === */}
      <mesh position={[TRACK_LENGTH / 2 - 2, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[TRACK_LENGTH + 20, TRACK_WIDTH + 16]} />
        <meshStandardMaterial color="#c2b280" roughness={1} metalness={0} />
      </mesh>

      {/* Slightly different sand under the track for contrast */}
      <mesh position={[TRACK_LENGTH / 2 - 2, -0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[TRACK_LENGTH + 4, TRACK_WIDTH]} />
        <meshStandardMaterial color="#b8a876" roughness={0.95} metalness={0} />
      </mesh>

      {/* === LANE DIVIDERS === */}
      {laneCenters.map((z, i) => {
        // Draw lane divider lines between lanes (and at edges)
        const lines: React.ReactNode[] = [];

        // Lane boundary at z + LANE_SPACING/2
        if (i < LANE_COUNT) {
          const zLine = z + LANE_SPACING / 2;
          lines.push(
            <mesh
              key={`divider-${i}`}
              position={[TRACK_LENGTH / 2 - 2, 0.001, zLine]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[TRACK_LENGTH + 2, 0.04]} />
              <meshStandardMaterial
                color="#d4c98a"
                transparent
                opacity={0.6}
              />
            </mesh>,
          );
        }

        // Lane boundary at z - LANE_SPACING/2 (only for first lane to close the edge)
        if (i === 0) {
          const zLine = z - LANE_SPACING / 2;
          lines.push(
            <mesh
              key="divider-first"
              position={[TRACK_LENGTH / 2 - 2, 0.001, zLine]}
              rotation={[-Math.PI / 2, 0, 0]}
            >
              <planeGeometry args={[TRACK_LENGTH + 2, 0.04]} />
              <meshStandardMaterial
                color="#d4c98a"
                transparent
                opacity={0.6}
              />
            </mesh>,
          );
        }

        return <group key={`lane-group-${i}`}>{lines}</group>;
      })}

      {/* === LANE NUMBERS === */}
      {laneCenters.map((z, i) => (
        <Text
          key={`lane-num-${i}`}
          position={[-2.5, 0.02, z]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.6}
          color="#ffffff"
          anchorX="center"
          anchorY="middle"
          fontWeight={700}
        >
          {i + 1}
        </Text>
      ))}

      {/* === START LINE === */}
      <mesh
        position={[0, 0.005, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[0.3, TRACK_WIDTH]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      <Text
        position={[0, 0.5, -TRACK_WIDTH / 2 - 0.8]}
        rotation={[0, 0, 0]}
        fontSize={0.5}
        color="#ffffff"
        anchorX="center"
        anchorY="middle"
        fontWeight={700}
      >
        START
      </Text>

      {/* === FINISH LINE === */}
      {/* Checkered pattern using small alternating squares */}
      {(() => {
        const squares: React.ReactNode[] = [];
        const checkerSize = 0.3;
        const rows = Math.ceil(TRACK_WIDTH / checkerSize);
        const cols = 3;
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const isWhite = (row + col) % 2 === 0;
            squares.push(
              <mesh
                key={`checker-${row}-${col}`}
                position={[
                  TRACK_LENGTH + col * checkerSize - 0.3,
                  0.006,
                  -TRACK_WIDTH / 2 + row * checkerSize + checkerSize / 2,
                ]}
                rotation={[-Math.PI / 2, 0, 0]}
              >
                <planeGeometry args={[checkerSize, checkerSize]} />
                <meshStandardMaterial
                  color={isWhite ? '#ffffff' : '#1a1a1a'}
                />
              </mesh>,
            );
          }
        }
        return squares;
      })()}
      <Text
        position={[TRACK_LENGTH, 0.5, -TRACK_WIDTH / 2 - 0.8]}
        rotation={[0, 0, 0]}
        fontSize={0.5}
        color="#ef4444"
        anchorX="center"
        anchorY="middle"
        fontWeight={700}
      >
        FINISH
      </Text>

      {/* === DECORATIONS === */}
      {decorations.seaweeds.map((pos, i) => (
        <Seaweed key={`seaweed-${i}`} position={pos} />
      ))}
      {decorations.rocks.map((r, i) => (
        <Rock key={`rock-${i}`} position={r.pos} scale={r.scale} />
      ))}

      {/* Small pebbles on the track for texture */}
      {useMemo(() => {
        const pebbles: React.ReactNode[] = [];
        for (let i = 0; i < 40; i++) {
          const x = Math.random() * TRACK_LENGTH;
          const z = (Math.random() - 0.5) * TRACK_WIDTH;
          pebbles.push(
            <mesh key={`pebble-${i}`} position={[x, 0.01, z]}>
              <sphereGeometry args={[0.04 + Math.random() * 0.04, 5, 5]} />
              <meshStandardMaterial
                color={Math.random() > 0.5 ? '#a09070' : '#8a7a60'}
                roughness={1}
              />
            </mesh>,
          );
        }
        return pebbles;
      }, [])}
    </group>
  );
}
