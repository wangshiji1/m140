import { useRef, useState, useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Billboard, Html } from '@react-three/drei';
import * as THREE from 'three';
import type { Device, DeviceData, DeviceType } from '../../../shared/types';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';

interface DeviceModelProps {
  device: Device;
  onClick?: () => void;
}

const deviceColors: Record<DeviceType, { main: string; emissive: string }> = {
  light: { main: '#ffd666', emissive: '#faad14' },
  ac: { main: '#69c0ff', emissive: '#1890ff' },
  ventilation: { main: '#87e8de', emissive: '#13c2c2' },
  audio: { main: '#b37feb', emissive: '#722ed1' },
  security: { main: '#ff85c0', emissive: '#eb2f96' },
};

const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  light: '灯光',
  ac: '空调',
  ventilation: '新风',
  audio: '音响',
  security: '安防',
};

function FaultIndicator({ device, index }: { device: Device; index: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const alertRingRef = useRef<THREE.Mesh>(null);

  const offsetY = device.position[1] + 1.5 + index * 1.2;

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (groupRef.current) {
      groupRef.current.position.y = offsetY + Math.sin(t * 2 + index) * 0.15;
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.5 + Math.sin(t * 5 + index * 1.5) * 0.3;
    }
    if (alertRingRef.current) {
      alertRingRef.current.rotation.z = t * 2;
      const s = 1 + Math.sin(t * 4) * 0.3;
      alertRingRef.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={groupRef} position={[device.position[0], offsetY, device.position[2]]}>
      <Billboard follow lockX={false} lockY={false} lockZ={false}>
        <mesh ref={ringRef}>
          <ringGeometry args={[0.35, 0.45, 24]} />
          <meshBasicMaterial color="#ff4d4f" transparent opacity={0.7} side={THREE.DoubleSide} depthTest={false} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.32, 24]} />
          <meshBasicMaterial color="#1a0000" transparent opacity={0.85} depthTest={false} />
        </mesh>
        <mesh ref={alertRingRef}>
          <ringGeometry args={[0.45, 0.55, 24]} />
          <meshBasicMaterial color="#ff1f1f" transparent opacity={0.3} side={THREE.DoubleSide} depthTest={false} />
        </mesh>
        <Html center position={[0, 0, 0.01]} distanceFactor={10} style={{ pointerEvents: 'none' }}>
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            color: '#ff4d4f', fontSize: '10px', fontWeight: 700,
            fontFamily: 'monospace', whiteSpace: 'nowrap', textShadow: '0 0 6px #ff1f1f',
          }}>
            <span style={{ fontSize: '13px' }}>⚠</span>
            <span>{device.name}</span>
          </div>
        </Html>
      </Billboard>
    </group>
  );
}

function FaultIndicators() {
  const devices = useDigitalTwinStore((state) => state.devices);
  const faultDevices = useMemo(() => devices.filter((d) => d.status === 'fault'), [devices]);

  if (faultDevices.length === 0) return null;

  return (
    <group>
      {faultDevices.map((device, i) => (
        <FaultIndicator key={device.id} device={device} index={i} />
      ))}
    </group>
  );
}

function LightDevice({ device, onClick }: DeviceModelProps) {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const deviceData = useDigitalTwinStore((state) => state.deviceDataMap[device.id]);
  const isSelected = useDigitalTwinStore((state) => state.selectedDeviceId === device.id);
  const isFault = device.status === 'fault';

  useFrame((state) => {
    if (meshRef.current && isFault) {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.5 + 0.5;
      meshRef.current.children.forEach((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat.emissive) {
            mat.emissiveIntensity = pulse * 1.5;
          }
        }
      });
    }
  });

  const isOn = device.status === 'on';
  const brightness = deviceData?.parameters.brightness || 80;
  const emissiveIntensity = isOn ? (isSelected ? 1.5 : 0.8) * (brightness / 100) : 0.1;
  const color = isFault ? '#ff4d4f' : deviceColors[device.type].main;
  const emissive = isFault ? '#ff1f1f' : deviceColors[device.type].emissive;

  if (device.name.includes('轨道灯')) {
    return (
      <group
        ref={meshRef}
        position={device.position}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
      >
        <mesh position={[0, 0.15, 0]}>
          <cylinderGeometry args={[0.15, 0.15, 0.3, 8]} />
          <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.15, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.2, 0.4, 8, 1, true]} />
          <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={0.5} roughness={0.3} side={THREE.DoubleSide} />
        </mesh>
        {isOn && (
          <mesh position={[0, -1.5, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0, 1.2, 24]} />
            <meshBasicMaterial color={emissive} transparent opacity={0.2 * (brightness / 100)} side={THREE.DoubleSide} />
          </mesh>
        )}
      </group>
    );
  }

  if (device.name.includes('洗墙灯')) {
    return (
      <group
        ref={meshRef}
        position={device.position}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
      >
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <boxGeometry args={[0.3, 3, 0.15]} />
          <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={0.7} roughness={0.3} />
        </mesh>
        {isOn && (
          <mesh position={[0, 0, -0.5]} rotation={[0, Math.PI / 2, 0]}>
            <boxGeometry args={[0.1, 3, 1]} />
            <meshBasicMaterial color={emissive} transparent opacity={0.3 * (brightness / 100)} />
          </mesh>
        )}
      </group>
    );
  }

  return (
    <group
      ref={meshRef}
      position={device.position}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
    >
      <mesh>
        <cylinderGeometry args={[0.3, 0.4, 0.2, 10]} />
        <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 0.3, 10]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={0.5} roughness={0.3} />
      </mesh>
      {isOn && (
        <mesh position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0, 2, 24]} />
          <meshBasicMaterial color={emissive} transparent opacity={0.25 * (brightness / 100)} side={THREE.DoubleSide} />
        </mesh>
      )}
    </group>
  );
}

function ACDevice({ device, onClick }: DeviceModelProps) {
  const meshRef = useRef<THREE.Group>(null);
  const fanRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const isSelected = useDigitalTwinStore((state) => state.selectedDeviceId === device.id);
  const isFault = device.status === 'fault';
  const deviceData = useDigitalTwinStore((state) => state.deviceDataMap[device.id]);
  const fanSpeed = deviceData?.parameters.fanSpeed || 2;

  useFrame((state) => {
    if (fanRef.current && device.status === 'on') {
      fanRef.current.rotation.z += 0.05 * fanSpeed;
    }
    if (meshRef.current && isFault) {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.5 + 0.5;
      meshRef.current.children.forEach((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat.emissive) {
            mat.emissiveIntensity = pulse * 1.5;
          }
        }
      });
    }
  });

  const color = isFault ? '#ff4d4f' : deviceColors[device.type].main;
  const emissive = isFault ? '#ff1f1f' : deviceColors[device.type].emissive;
  const emissiveIntensity = device.status === 'on' ? (isSelected ? 1.2 : 0.6) : 0.1;

  return (
    <group
      ref={meshRef}
      position={device.position}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
    >
      <mesh castShadow>
        <boxGeometry args={[2.5, 0.8, 0.5]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.3} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.1, 0.26]}>
        <boxGeometry args={[2.3, 0.4, 0.03]} />
        <meshStandardMaterial color={emissive} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={0.5} roughness={0.2} />
      </mesh>
      <mesh ref={fanRef} position={[-0.8, 0, 0.35]}>
        <cylinderGeometry args={[0.15, 0.15, 0.1, 8]} />
        <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.2} />
      </mesh>
      {Array.from({ length: 3 }).map((_, i) => (
        <mesh key={i} ref={i === 0 ? fanRef : undefined} position={[0.8 - i * 0.8, 0, 0.35]}>
          <cylinderGeometry args={[0.15, 0.15, 0.1, 8]} />
          <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.2} />
        </mesh>
      ))}
      {device.status === 'on' && (
        <mesh position={[0, -0.5, 1]}>
          <boxGeometry args={[2.3, 0.05, 1.5]} />
          <meshBasicMaterial color="#91d5ff" transparent opacity={0.3} />
        </mesh>
      )}
      <mesh position={[1, 0.2, -0.3]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial
          color={deviceData?.parameters.status === 'on' ? '#52c41a' : '#595959'}
          emissive={deviceData?.parameters.status === 'on' ? '#52c41a' : '#000000'}
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
  );
}

function VentilationDevice({ device, onClick }: DeviceModelProps) {
  const meshRef = useRef<THREE.Group>(null);
  const bladeRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const isSelected = useDigitalTwinStore((state) => state.selectedDeviceId === device.id);
  const isFault = device.status === 'fault';
  const deviceData = useDigitalTwinStore((state) => state.deviceDataMap[device.id]);
  const fanSpeed = deviceData?.parameters.fanSpeed || 3;

  useFrame((state) => {
    if (bladeRef.current && device.status === 'on') {
      bladeRef.current.rotation.y += 0.03 * fanSpeed;
    }
    if (meshRef.current && isFault) {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.5 + 0.5;
      meshRef.current.children.forEach((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat.emissive) {
            mat.emissiveIntensity = pulse * 1.5;
          }
        }
      });
    }
  });

  const color = isFault ? '#ff4d4f' : deviceColors[device.type].main;
  const emissive = isFault ? '#ff1f1f' : deviceColors[device.type].emissive;
  const emissiveIntensity = device.status === 'on' ? (isSelected ? 1.2 : 0.6) : 0.1;

  if (device.name.includes('排风口')) {
    return (
      <group
        ref={meshRef}
        position={device.position}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
      >
        <mesh>
          <cylinderGeometry args={[0.5, 0.5, 0.15, 12]} />
          <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.3} metalness={0.8} roughness={0.2} />
        </mesh>
        <group ref={bladeRef}>
          {Array.from({ length: 5 }).map((_, i) => (
            <mesh key={i} rotation={[0, (i * Math.PI * 2) / 5, 0]}>
              <boxGeometry args={[0.05, 0.3, 0.05]} />
              <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.2} />
            </mesh>
          ))}
        </group>
      </group>
    );
  }

  return (
    <group
      ref={meshRef}
      position={device.position}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
    >
      <mesh castShadow>
        <boxGeometry args={[3, 0.6, 1.2]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.3} metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.61]}>
        <boxGeometry args={[2.8, 0.5, 0.02]} />
        <meshStandardMaterial color={emissive} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={0.5} roughness={0.2} />
      </mesh>
      <group ref={bladeRef} position={[0, 0, 0.65]}>
        {Array.from({ length: 6 }).map((_, i) => (
          <mesh key={i} rotation={[0, (i * Math.PI * 2) / 6, 0]}>
            <boxGeometry args={[0.08, 0.4, 0.08]} />
            <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.2} />
          </mesh>
        ))}
      </group>
      <mesh position={[-1, 0.2, -0.5]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial
          color={device.status === 'on' ? '#52c41a' : '#595959'}
          emissive={device.status === 'on' ? '#52c41a' : '#000000'}
          emissiveIntensity={0.5}
        />
      </mesh>
    </group>
  );
}

function AudioDevice({ device, onClick }: DeviceModelProps) {
  const meshRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const isSelected = useDigitalTwinStore((state) => state.selectedDeviceId === device.id);
  const isFault = device.status === 'fault';

  useFrame((state) => {
    if (meshRef.current && isFault) {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.5 + 0.5;
      meshRef.current.children.forEach((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat.emissive) {
            mat.emissiveIntensity = pulse * 1.5;
          }
        }
      });
    }
  });

  const color = isFault ? '#ff4d4f' : deviceColors[device.type].main;
  const emissive = isFault ? '#ff1f1f' : deviceColors[device.type].emissive;
  const emissiveIntensity = device.status === 'on' ? (isSelected ? 1.2 : 0.6) : 0.1;

  if (device.name.includes('吸顶喇叭')) {
    return (
      <group
        ref={meshRef}
        position={device.position}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
      >
        <mesh>
          <cylinderGeometry args={[0.25, 0.3, 0.15, 10]} />
          <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <cylinderGeometry args={[0.22, 0.22, 0.05, 10]} />
          <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={0.5} roughness={0.3} />
        </mesh>
        {device.status === 'on' && (
          <mesh position={[0, -0.1, 0]}>
            <ringGeometry args={[0.23, 0.4, 24]} />
            <meshBasicMaterial color={emissive} transparent opacity={0.3} />
          </mesh>
        )}
      </group>
    );
  }

  return (
    <group
      ref={meshRef}
      position={device.position}
      rotation={[0, device.position[0] > 0 ? -Math.PI / 4 : Math.PI / 4, 0]}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
    >
      <mesh castShadow>
        <boxGeometry args={[0.4, 1.2, 0.5]} />
        <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.3} metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.1, 0.26]}>
        <cylinderGeometry args={[0.15, 0.15, 0.02, 12]} />
        <meshStandardMaterial color={emissive} emissive={emissive} emissiveIntensity={emissiveIntensity} />
      </mesh>
      <mesh position={[0, -0.3, 0.26]}>
        <cylinderGeometry args={[0.1, 0.1, 0.02, 12]} />
        <meshStandardMaterial color={emissive} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.7} />
      </mesh>
      <mesh position={[0, 0.5, -0.2]}>
        <cylinderGeometry args={[0.03, 0.03, 0.3, 8]} />
        <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.2} />
      </mesh>
      {device.status === 'on' && (
        <mesh position={[0, 0, 0.6]}>
          <ringGeometry args={[0.1, 0.8, 24]} />
          <meshBasicMaterial color={emissive} transparent opacity={0.2} />
        </mesh>
      )}
    </group>
  );
}

function SecurityDevice({ device, onClick }: DeviceModelProps) {
  const meshRef = useRef<THREE.Group>(null);
  const cameraRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);
  const isSelected = useDigitalTwinStore((state) => state.selectedDeviceId === device.id);
  const isFault = device.status === 'fault';

  useFrame((state) => {
    if (cameraRef.current && !device.name.includes('烟雾') && !device.name.includes('门磁')) {
      cameraRef.current!.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.5;
    }
    if (meshRef.current && isFault) {
      const pulse = Math.sin(state.clock.elapsedTime * 4) * 0.5 + 0.5;
      meshRef.current.children.forEach((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
          if (mat.emissive) {
            mat.emissiveIntensity = pulse * 1.5;
          }
        }
      });
    }
  });

  const color = isFault ? '#ff4d4f' : deviceColors[device.type].main;
  const emissive = isFault ? '#ff1f1f' : deviceColors[device.type].emissive;
  const emissiveIntensity = device.status === 'on' ? (isSelected ? 1.2 : 0.6) : 0.1;

  if (device.name.includes('烟雾')) {
    return (
      <group
        ref={meshRef}
        position={device.position}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
      >
        <mesh>
          <cylinderGeometry args={[0.25, 0.3, 0.1, 10]} />
          <meshStandardMaterial color="#f5f5f5" metalness={0.5} roughness={0.5} />
        </mesh>
        <mesh position={[0, -0.08, 0]}>
          <cylinderGeometry args={[0.2, 0.25, 0.08, 10]} />
          <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={0.5} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.15, 0]}>
          <sphereGeometry args={[0.05, 8, 8]} />
          <meshStandardMaterial
            color={device.status === 'on' ? '#ff4d4f' : '#595959'}
            emissive={device.status === 'on' ? '#ff1f1f' : '#000000'}
            emissiveIntensity={0.8}
          />
        </mesh>
      </group>
    );
  }

  if (device.name.includes('门磁')) {
    return (
      <group
        ref={meshRef}
        position={device.position}
        onClick={(e) => { e.stopPropagation(); onClick?.(); }}
        onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
      >
        <mesh>
          <boxGeometry args={[0.05, 0.6, 0.08]} />
          <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.3} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.2, 0]}>
          <boxGeometry args={[0.08, 0.08, 0.1]} />
          <meshStandardMaterial
            color={device.status === 'on' ? '#52c41a' : '#ff4d4f'}
            emissive={device.status === 'on' ? '#52c41a' : '#ff1f1f'}
            emissiveIntensity={0.8}
          />
        </mesh>
      </group>
    );
  }

  return (
    <group
      ref={meshRef}
      position={device.position}
      onClick={(e) => { e.stopPropagation(); onClick?.(); }}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { setHovered(false); document.body.style.cursor = 'auto'; }}
    >
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.4, 8]} />
        <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.2} />
      </mesh>
      <group ref={cameraRef}>
        <mesh position={[0, 0, 0]}>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshStandardMaterial color={color} emissive={emissive} emissiveIntensity={emissiveIntensity * 0.3} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0, 0.15]}>
          <cylinderGeometry args={[0.1, 0.12, 0.08, 12]} />
          <meshStandardMaterial color={emissive} emissive={emissive} emissiveIntensity={emissiveIntensity} metalness={0.5} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.22]}>
          <circleGeometry args={[0.08, 12]} />
          <meshStandardMaterial color="#000000" emissive="#1890ff" emissiveIntensity={0.5} />
        </mesh>
      </group>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[0.3, 0.03, 0.3]} />
        <meshStandardMaterial color="#2a3a4a" metalness={0.8} roughness={0.2} />
      </mesh>
    </group>
  );
}

export function DeviceModel({ device, onClick }: DeviceModelProps) {
  switch (device.type) {
    case 'light':
      return <LightDevice device={device} onClick={onClick} />;
    case 'ac':
      return <ACDevice device={device} onClick={onClick} />;
    case 'ventilation':
      return <VentilationDevice device={device} onClick={onClick} />;
    case 'audio':
      return <AudioDevice device={device} onClick={onClick} />;
    case 'security':
      return <SecurityDevice device={device} onClick={onClick} />;
    default:
      return null;
  }
}

export { FaultIndicators };
