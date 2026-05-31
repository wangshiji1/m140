import { useRef, useMemo, useEffect } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';

export function PatrolController() {
  const { camera } = useThree();
  const patrolState = useDigitalTwinStore((state) => state.patrolState);
  const waypoints = useDigitalTwinStore((state) => state.patrolWaypoints);
  const setPatrolState = useDigitalTwinStore((state) => state.setPatrolState);
  const isFirstPerson = useDigitalTwinStore((state) => state.isFirstPerson);

  const startPos = useRef(new THREE.Vector3());
  const startLook = useRef(new THREE.Vector3());
  const endPos = useRef(new THREE.Vector3());
  const endLook = useRef(new THREE.Vector3());
  const segmentStartTime = useRef(0);
  const segmentDuration = useRef(0);
  const pauseAccumulator = useRef(0);
  const currentSegmentRef = useRef(0);

  const waypointVecs = useMemo(() => {
    return waypoints.map(wp => ({
      position: new THREE.Vector3(wp.position[0], wp.position[1], wp.position[2]),
      lookAt: new THREE.Vector3(wp.lookAt[0], wp.lookAt[1], wp.lookAt[2]),
      duration: wp.duration,
      deviceId: wp.deviceId,
      name: wp.name,
    }));
  }, [waypoints]);

  useEffect(() => {
    if (patrolState.isRunning && !patrolState.isPaused && waypointVecs.length > 0) {
      const idx = patrolState.currentWaypointIndex;
      const current = waypointVecs[idx];
      const nextIdx = (idx + 1) % waypointVecs.length;
      const next = waypointVecs[nextIdx];

      const tmpLook = new THREE.Vector3();
      camera.getWorldDirection(tmpLook);
      tmpLook.add(camera.position);

      startPos.current.copy(camera.position);
      startLook.current.copy(tmpLook);
      endPos.current.copy(next.position);
      endLook.current.copy(next.lookAt);

      const dist = camera.position.distanceTo(next.position);
      segmentDuration.current = Math.max(2, dist * 0.8 + current.duration * patrolState.speed);
      segmentStartTime.current = performance.now();
      pauseAccumulator.current = 0;
      currentSegmentRef.current = idx;

      if (current.deviceId) {
        useDigitalTwinStore.getState().setSelectedDeviceId(current.deviceId);
      } else {
        useDigitalTwinStore.getState().setSelectedDeviceId(null);
      }
    }
  }, [patrolState.isRunning, patrolState.isPaused, patrolState.currentWaypointIndex, waypointVecs, patrolState.speed]);

  useFrame((state, delta) => {
    if (!patrolState.isRunning || patrolState.isPaused || !isFirstPerson || waypointVecs.length < 2) {
      return;
    }

    const elapsed = performance.now() - segmentStartTime.current - pauseAccumulator.current;
    const t = Math.min(1, elapsed / (segmentDuration.current * 1000));

    if (currentSegmentRef.current !== patrolState.currentWaypointIndex) {
      return;
    }

    const easeInOut = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

    camera.position.lerpVectors(startPos.current, endPos.current, easeInOut);

    const currentLook = new THREE.Vector3();
    currentLook.lerpVectors(startLook.current, endLook.current, easeInOut);
    camera.lookAt(currentLook);

    const nextIdx = (patrolState.currentWaypointIndex + 1) % waypointVecs.length;
    const nextWp = waypointVecs[nextIdx];
    const tmpLook = new THREE.Vector3();
    camera.getWorldDirection(tmpLook);
    tmpLook.add(camera.position);
    const lookDist = tmpLook.distanceTo(nextWp.lookAt);
    const posDist = camera.position.distanceTo(nextWp.position);

    if (posDist < 0.5 && lookDist < 0.5) {
      setTimeout(() => {
        if (currentSegmentRef.current === patrolState.currentWaypointIndex) {
          setPatrolState({
            currentWaypointIndex: nextIdx,
            progress: 0,
          });
        }
      }, waypointVecs[nextIdx].duration * 1000 / patrolState.speed);
    }

    setPatrolState({ progress: t });
  });

  return null;
}
