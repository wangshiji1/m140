import { Suspense, useRef, useEffect } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, ContactShadows } from '@react-three/drei';
import * as THREE from 'three';
import { ExhibitionHall } from './ExhibitionHall';
import { DeviceModel, FaultIndicators } from './DeviceModel';
import { CloudMapLayer } from './CloudMapLayer';
import { PostProcessingEffects } from './PostProcessingEffects';
import { FirstPersonControls } from './FirstPersonControls';
import { PatrolController } from './PatrolController';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';

function CameraController() {
  const { camera } = useThree();
  const selectedDeviceId = useDigitalTwinStore((state) => state.selectedDeviceId);
  const devices = useDigitalTwinStore((state) => state.devices);
  const isFirstPerson = useDigitalTwinStore((state) => state.isFirstPerson);
  const animatingRef = useRef(false);
  const targetPositionRef = useRef(new THREE.Vector3());
  const targetLookAtRef = useRef(new THREE.Vector3());

  useEffect(() => {
    if (selectedDeviceId && !isFirstPerson) {
      const device = devices.find((d) => d.id === selectedDeviceId);
      if (device) {
        targetPositionRef.current.set(
          device.position[0] + 3,
          device.position[1] + 2,
          device.position[2] + 3
        );
        targetLookAtRef.current.set(
          device.position[0],
          device.position[1],
          device.position[2]
        );
        animatingRef.current = true;
      }
    }
  }, [selectedDeviceId, devices, isFirstPerson]);

  useFrame((state, delta) => {
    if (animatingRef.current && !isFirstPerson) {
      const speed = 3;
      camera.position.lerp(targetPositionRef.current, delta * speed);

      const lookAt = new THREE.Vector3();
      camera.getWorldDirection(lookAt);
      lookAt.add(camera.position);
      lookAt.lerp(targetLookAtRef.current, delta * speed);
      camera.lookAt(lookAt);

      const dist = camera.position.distanceTo(targetPositionRef.current);
      if (dist < 0.1) {
        animatingRef.current = false;
      }
    }
  });

  return null;
}

function SceneContent() {
  const devices = useDigitalTwinStore((state) => state.getFilteredDevices());
  const selectedDeviceId = useDigitalTwinStore((state) => state.selectedDeviceId);
  const setSelectedDeviceId = useDigitalTwinStore((state) => state.setSelectedDeviceId);
  const isFirstPerson = useDigitalTwinStore((state) => state.isFirstPerson);

  const handleDeviceClick = (deviceId: string) => {
    setSelectedDeviceId(selectedDeviceId === deviceId ? null : deviceId);
  };

  return (
    <>
      <color attach="background" args={['#050a10']} />
      <fog attach="fog" args={['#050a10', 30, 80]} />

      <ambientLight intensity={0.3} color="#4a6fa5" />

      <directionalLight
        position={[0, 15, 5]}
        intensity={0.6}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-far={50}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
      />

      <rectAreaLight
        position={[0, 5.5, 0]}
        width={30}
        height={20}
        intensity={2}
        color="#1890ff"
      />

      {Array.from({ length: 6 }).map((_, i) => (
        <pointLight
          key={`pl-${i}`}
          position={[(i - 2.5) * 8, 4.2, 6]}
          intensity={1}
          distance={15}
          decay={2}
          color="#ffd666"
        />
      ))}

      <pointLight
        position={[0, 3, 0]}
        intensity={0.5}
        distance={20}
        decay={2}
        color="#69c0ff"
      />

      <Suspense fallback={null}>
        <ExhibitionHall />
      </Suspense>

      {devices.map((device) => (
        <DeviceModel
          key={device.id}
          device={device}
          onClick={() => handleDeviceClick(device.id)}
        />
      ))}

      <FaultIndicators />

      <CloudMapLayer />

      <ContactShadows
        resolution={512}
        scale={80}
        blur={2}
        opacity={0.5}
        far={10}
        color="#000000"
      />

      <PatrolController />

      <CameraController />

      {!isFirstPerson && (
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.05}
          minDistance={5}
          maxDistance={60}
          maxPolarAngle={Math.PI / 2 - 0.05}
          minPolarAngle={0.2}
          target={[0, 1.5, 0]}
        />
      )}

      {isFirstPerson && <FirstPersonControls />}

      <PostProcessingEffects />
    </>
  );
}

export function ThreeScene() {
  const isFirstPerson = useDigitalTwinStore((state) => state.isFirstPerson);

  return (
    <Canvas
      shadows
      gl={{
        antialias: true,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.0,
        powerPreference: 'high-performance',
      }}
      camera={{ position: [0, 15, 25], fov: 50, near: 0.1, far: 200 }}
      dpr={[1, 1.5]}
    >
      {!isFirstPerson && (
        <PerspectiveCamera makeDefault position={[0, 15, 25]} fov={50} />
      )}
      <Suspense fallback={null}>
        <SceneContent />
      </Suspense>
    </Canvas>
  );
}
