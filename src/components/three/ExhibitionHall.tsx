import { useRef, useMemo, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { rooms } from '../../../shared/mockData';

let _floorTexture: THREE.CanvasTexture | null = null;
let _wallMaterial: THREE.MeshStandardMaterial | null = null;

function getFloorTexture(roomWidth: number, roomDepth: number) {
  if (_floorTexture) return _floorTexture;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 256, 256);
  gradient.addColorStop(0, '#1a2634');
  gradient.addColorStop(0.5, '#0f1722');
  gradient.addColorStop(1, '#1a2634');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#1890ff33';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 16) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(roomWidth / 4, roomDepth / 4);
  _floorTexture = texture;
  return texture;
}

function getWallMaterial() {
  if (_wallMaterial) return _wallMaterial;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createLinearGradient(0, 0, 128, 128);
  gradient.addColorStop(0, '#0d1520');
  gradient.addColorStop(0.5, '#0a1018');
  gradient.addColorStop(1, '#0d1520');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 1);
  _wallMaterial = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8, metalness: 0.2 });
  return _wallMaterial;
}

export function ExhibitionHall() {
  const room = rooms[0];
  const gridRef = useRef<THREE.Group>(null);
  const [ready, setReady] = useState(false);

  const floorTexture = useMemo(() => getFloorTexture(room.width, room.depth), [room.width, room.depth]);
  const wallMaterial = useMemo(() => getWallMaterial(), []);

  useEffect(() => {
    requestAnimationFrame(() => setReady(true));
  }, []);

  useFrame((state) => {
    if (gridRef.current) {
      const t = state.clock.elapsedTime;
      gridRef.current.children.forEach((child, i) => {
        const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
        if (mat.emissive) {
          mat.emissiveIntensity = Math.sin(t * 2 + i * 0.5) * 0.1 + 0.1;
        }
      });
    }
  });

  const sharedFloorMat = useMemo(() => new THREE.MeshStandardMaterial({
    map: floorTexture, roughness: 0.7, metalness: 0.3,
  }), [floorTexture]);

  const sharedCeilingMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#0a0f16', roughness: 0.9,
  }), []);

  const sharedPillarMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#142130', roughness: 0.6, metalness: 0.4,
  }), []);

  const sharedPillarCapMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#1890ff', emissive: '#1890ff', emissiveIntensity: 0.2,
  }), []);

  const sharedExhibitMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#1a2634', roughness: 0.4, metalness: 0.6,
  }), []);

  const sharedExhibitBMat = useMemo(() => new THREE.MeshStandardMaterial({
    color: '#142130', roughness: 0.5, metalness: 0.5,
  }), []);

  return (
    <group frustumCulled={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow material={sharedFloorMat}>
        <planeGeometry args={[room.width, room.depth]} />
      </mesh>

      <mesh position={[0, room.height / 2, -room.depth / 2]} material={wallMaterial} receiveShadow>
        <boxGeometry args={[room.width, room.height, 0.2]} />
      </mesh>
      <mesh position={[0, room.height / 2, room.depth / 2]} material={wallMaterial} receiveShadow>
        <boxGeometry args={[room.width, room.height, 0.2]} />
      </mesh>
      <mesh position={[-room.width / 2, room.height / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={wallMaterial} receiveShadow>
        <boxGeometry args={[room.depth, room.height, 0.2]} />
      </mesh>
      <mesh position={[room.width / 2, room.height / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={wallMaterial} receiveShadow>
        <boxGeometry args={[room.depth, room.height, 0.2]} />
      </mesh>

      <mesh position={[0, room.height, 0]} rotation={[Math.PI / 2, 0, 0]} receiveShadow material={sharedCeilingMat}>
        <planeGeometry args={[room.width, room.depth]} />
      </mesh>

      {ready && (
        <group ref={gridRef}>
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh key={i} position={[(i - 2.5) * 8, room.height - 0.3, 6]} castShadow>
              <boxGeometry args={[1.5, 0.1, 0.4]} />
              <meshStandardMaterial color="#1890ff" emissive="#1890ff" emissiveIntensity={0.5} metalness={0.8} roughness={0.2} />
            </mesh>
          ))}
        </group>
      )}

      <mesh position={[0, 2.5, room.depth / 2 - 0.15]}>
        <boxGeometry args={[3, 4, 0.3]} />
        <meshStandardMaterial color="#0a1628" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh position={[0, 4.6, room.depth / 2 - 0.1]}>
        <boxGeometry args={[3.2, 0.15, 0.35]} />
        <meshStandardMaterial color="#1890ff" emissive="#1890ff" emissiveIntensity={0.3} />
      </mesh>

      {Array.from({ length: 3 }).map((_, i) => (
        <group key={`pillar-${i}`} position={[-15 + i * 15, 0, -5]}>
          <mesh position={[0, room.height / 2, 0]} castShadow receiveShadow material={sharedPillarMat}>
            <boxGeometry args={[0.6, room.height, 0.6]} />
          </mesh>
          <mesh position={[0, 0.3, 0]} material={sharedPillarCapMat}>
            <cylinderGeometry args={[0.5, 0.6, 0.1, 8]} />
          </mesh>
          <mesh position={[0, room.height - 0.3, 0]} material={sharedPillarCapMat}>
            <cylinderGeometry args={[0.6, 0.5, 0.1, 8]} />
          </mesh>
        </group>
      ))}

      {Array.from({ length: 5 }).map((_, i) => (
        <mesh key={`exhibit-${i}`} position={[-14 + i * 7, 0.4, 2]} castShadow receiveShadow material={sharedExhibitMat}>
          <boxGeometry args={[1.5, 0.8, 1]} />
        </mesh>
      ))}

      {Array.from({ length: 4 }).map((_, i) => (
        <mesh key={`exhibit-b-${i}`} position={[-12 + i * 8, 0.3, -6]} castShadow receiveShadow material={sharedExhibitBMat}>
          <cylinderGeometry args={[0.8, 1, 0.6, 8]} />
        </mesh>
      ))}
    </group>
  );
}
