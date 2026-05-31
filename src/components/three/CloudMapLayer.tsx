import { useMemo, useRef, useState, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';
import { rooms } from '../../../shared/mockData';

function getTemperatureColor(value: number): string {
  if (value < 22) return '#1890ff';
  if (value < 24) return '#52c41a';
  if (value < 26) return '#faad14';
  return '#ff4d4f';
}

function getHumidityColor(value: number): string {
  if (value < 40) return '#faad14';
  if (value < 55) return '#52c41a';
  if (value < 65) return '#1890ff';
  return '#722ed1';
}

function getPowerColor(value: number): string {
  if (value < 100) return '#52c41a';
  if (value < 500) return '#1890ff';
  if (value < 1000) return '#faad14';
  return '#ff4d4f';
}

function getAirQualityColor(value: number): string {
  if (value < 35) return '#52c41a';
  if (value < 60) return '#faad14';
  return '#ff4d4f';
}

const COLOR_CACHE = new Map<string, THREE.Color>();
function getCachedColor(hex: string): THREE.Color {
  let c = COLOR_CACHE.get(hex);
  if (!c) {
    c = new THREE.Color(hex);
    COLOR_CACHE.set(hex, c);
  }
  return c;
}

export function CloudMapLayer() {
  const mode = useDigitalTwinStore((state) => state.cloudMapMode);
  const sensorDataList = useDigitalTwinStore((state) => state.sensorDataList);
  const deviceDataMap = useDigitalTwinStore((state) => state.deviceDataMap);
  const devices = useDigitalTwinStore((state) => state.devices);
  const meshRef = useRef<THREE.Mesh>(null);
  const room = rooms[0];
  const lastUpdateRef = useRef(0);
  const [throttledSensorData, setThrottledSensorData] = useState(sensorDataList);
  const [throttledDeviceDataMap, setThrottledDeviceDataMap] = useState(deviceDataMap);

  useEffect(() => {
    const now = Date.now();
    if (now - lastUpdateRef.current >= 1500) {
      lastUpdateRef.current = now;
      setThrottledSensorData(sensorDataList);
      setThrottledDeviceDataMap(deviceDataMap);
    }
  }, [sensorDataList, deviceDataMap]);

  const { texture, visible } = useMemo(() => {
    if (mode === 'none') {
      return { texture: null, visible: false };
    }

    const width = 100;
    const height = 75;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d')!;

    const imageData = ctx.createImageData(width, height);
    const data = imageData.data;

    const roomW = room.width;
    const roomD = room.depth;
    const invW = roomW / width;
    const invH = roomD / height;

    for (let y = 0; y < height; y++) {
      const worldZ = (y * invH) - roomD * 0.5;
      for (let x = 0; x < width; x++) {
        const worldX = (x * invW) - roomW * 0.5;

        let value = 0;
        let totalWeight = 0;

        if (mode === 'temperature' || mode === 'humidity' || mode === 'airQuality') {
          for (let s = 0; s < throttledSensorData.length; s++) {
            const sensor = throttledSensorData[s];
            const dx = worldX - sensor.position[0];
            const dz = worldZ - sensor.position[2];
            const distSq = dx * dx + dz * dz;
            if (distSq < 64) {
              const weight = 1 - Math.sqrt(distSq) / 8;
              if (mode === 'temperature') value += sensor.temperature * weight;
              else if (mode === 'humidity') value += sensor.humidity * weight;
              else value += sensor.airQuality * weight;
              totalWeight += weight;
            }
          }
        } else if (mode === 'power') {
          for (let d = 0; d < devices.length; d++) {
            const device = devices[d];
            const dx = worldX - device.position[0];
            const dz = worldZ - device.position[2];
            const distSq = dx * dx + dz * dz;
            if (distSq < 25) {
              const weight = 1 - Math.sqrt(distSq) / 5;
              const dd = throttledDeviceDataMap[device.id];
              value += (dd?.parameters.power || 0) * weight;
              totalWeight += weight;
            }
          }
        }

        const idx = (y * width + x) * 4;

        if (totalWeight > 0) {
          const avgValue = value / totalWeight;
          let hex: string;
          if (mode === 'temperature') hex = getTemperatureColor(avgValue);
          else if (mode === 'humidity') hex = getHumidityColor(avgValue);
          else if (mode === 'power') hex = getPowerColor(avgValue);
          else hex = getAirQualityColor(avgValue);

          const color = getCachedColor(hex);
          data[idx] = (color.r * 255) | 0;
          data[idx + 1] = (color.g * 255) | 0;
          data[idx + 2] = (color.b * 255) | 0;
          data[idx + 3] = (180 * (totalWeight / (totalWeight + 0.3))) | 0;
        } else {
          data[idx] = 0;
          data[idx + 1] = 0;
          data[idx + 2] = 0;
          data[idx + 3] = 0;
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;

    return { texture, visible: true };
  }, [mode, throttledSensorData, throttledDeviceDataMap, devices, room.width, room.depth]);

  useFrame((state) => {
    if (meshRef.current) {
      const pulse = Math.sin(state.clock.elapsedTime * 1.5) * 0.03 + 0.98;
      meshRef.current.scale.setScalar(pulse);
    }
  });

  if (!visible || !texture) return null;

  return (
    <group>
      <mesh ref={meshRef} position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[room.width, room.depth]} />
        <meshBasicMaterial map={texture} transparent opacity={0.6} depthWrite={false} />
      </mesh>

      {throttledSensorData.map((sensor) => (
        <group key={sensor.sensorId} position={[sensor.position[0], 0.1, sensor.position[2]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.2, 0.25, 12]} />
            <meshBasicMaterial
              color={mode === 'temperature' ? getTemperatureColor(sensor.temperature) :
                     mode === 'humidity' ? getHumidityColor(sensor.humidity) :
                     mode === 'airQuality' ? getAirQualityColor(sensor.airQuality) : '#1890ff'}
              transparent opacity={0.8}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
