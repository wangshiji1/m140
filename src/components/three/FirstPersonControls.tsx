import { useEffect, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';
import { rooms } from '../../../shared/mockData';

export function FirstPersonControls() {
  const { camera, gl } = useThree();
  const controlsRef = useRef<PointerLockControls | null>(null);
  const velocityRef = useRef(new THREE.Vector3());
  const directionRef = useRef(new THREE.Vector3());
  const moveForward = useRef(false);
  const moveBackward = useRef(false);
  const moveLeft = useRef(false);
  const moveRight = useRef(false);
  const canJump = useRef(false);
  const isFirstPerson = useDigitalTwinStore((state) => state.isFirstPerson);
  const setIsFirstPerson = useDigitalTwinStore((state) => state.setIsFirstPerson);
  const prevEnabled = useRef(false);

  const room = rooms[0];
  const bounds = {
    minX: -room.width / 2 + 1,
    maxX: room.width / 2 - 1,
    minZ: -room.depth / 2 + 1,
    maxZ: room.depth / 2 - 1,
    minY: 1.5,
    maxY: room.height - 1,
  };

  useEffect(() => {
    if (!isFirstPerson) {
      if (controlsRef.current?.isLocked) {
        controlsRef.current.unlock();
      }
      return;
    }

    const controls = new PointerLockControls(camera, gl.domElement);
    controlsRef.current = controls;

    const onKeyDown = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'ArrowUp':
        case 'KeyW':
          moveForward.current = true;
          break;
        case 'ArrowDown':
        case 'KeyS':
          moveBackward.current = true;
          break;
        case 'ArrowLeft':
        case 'KeyA':
          moveLeft.current = true;
          break;
        case 'ArrowRight':
        case 'KeyD':
          moveRight.current = true;
          break;
        case 'Space':
          if (canJump.current === true) {
            velocityRef.current.y += 4;
            canJump.current = false;
          }
          break;
        case 'Escape':
          setIsFirstPerson(false);
          break;
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      switch (event.code) {
        case 'ArrowUp':
        case 'KeyW':
          moveForward.current = false;
          break;
        case 'ArrowDown':
        case 'KeyS':
          moveBackward.current = false;
          break;
        case 'ArrowLeft':
        case 'KeyA':
          moveLeft.current = false;
          break;
        case 'ArrowRight':
        case 'KeyD':
          moveRight.current = false;
          break;
      }
    };

    const onLock = () => {
      console.log('[FirstPerson] Locked');
    };

    const onUnlock = () => {
      console.log('[FirstPerson] Unlocked');
      if (isFirstPerson) {
        setIsFirstPerson(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('keyup', onKeyUp);
    controls.addEventListener('lock', onLock);
    controls.addEventListener('unlock', onUnlock);

    if (!controls.isLocked) {
      controls.lock();
    }

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('keyup', onKeyUp);
      controls.removeEventListener('lock', onLock);
      controls.removeEventListener('unlock', onUnlock);
      controls.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, isFirstPerson, setIsFirstPerson]);

  useEffect(() => {
    if (isFirstPerson && !prevEnabled.current && controlsRef.current) {
      camera.position.set(0, 1.7, 10);
      if (!controlsRef.current.isLocked) {
        controlsRef.current.lock();
      }
    }
    prevEnabled.current = isFirstPerson;
  }, [isFirstPerson, camera]);

  useFrame((state, delta) => {
    if (!isFirstPerson || !controlsRef.current?.isLocked) return;

    const velocity = velocityRef.current;
    const direction = directionRef.current;

    velocity.x -= velocity.x * 10.0 * delta;
    velocity.z -= velocity.z * 10.0 * delta;
    velocity.y -= 9.8 * 2.0 * delta;

    direction.z = Number(moveForward.current) - Number(moveBackward.current);
    direction.x = Number(moveRight.current) - Number(moveLeft.current);
    direction.normalize();

    const speed = 8;

    if (moveForward.current || moveBackward.current) {
      velocity.z -= direction.z * speed * delta * 10;
    }
    if (moveLeft.current || moveRight.current) {
      velocity.x -= direction.x * speed * delta * 10;
    }

    controlsRef.current.moveRight(-velocity.x * delta);
    controlsRef.current.moveForward(-velocity.z * delta);

    camera.position.y += velocity.y * delta;

    camera.position.x = Math.max(bounds.minX, Math.min(bounds.maxX, camera.position.x));
    camera.position.z = Math.max(bounds.minZ, Math.min(bounds.maxZ, camera.position.z));

    if (camera.position.y < bounds.minY) {
      velocity.y = 0;
      camera.position.y = bounds.minY;
      canJump.current = true;
    }
    if (camera.position.y > bounds.maxY) {
      velocity.y = 0;
      camera.position.y = bounds.maxY;
    }
  });

  return null;
}
