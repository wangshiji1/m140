import type { Device, Sensor, Room } from './types';

export const rooms: Room[] = [
  {
    id: 'main-hall',
    name: '主展厅',
    width: 40,
    height: 6,
    depth: 30,
  },
];

export const devices: Device[] = [
  { id: 'light-001', name: '主灯-001', type: 'light', roomId: 'main-hall', position: [-12, 4.5, 8], status: 'on' },
  { id: 'light-002', name: '主灯-002', type: 'light', roomId: 'main-hall', position: [0, 4.5, 8], status: 'on' },
  { id: 'light-003', name: '主灯-003', type: 'light', roomId: 'main-hall', position: [12, 4.5, 8], status: 'on' },
  { id: 'light-004', name: '轨道灯-001', type: 'light', roomId: 'main-hall', position: [-8, 4.5, 0], status: 'on' },
  { id: 'light-005', name: '轨道灯-002', type: 'light', roomId: 'main-hall', position: [8, 4.5, 0], status: 'on' },
  { id: 'light-006', name: '氛围灯-001', type: 'light', roomId: 'main-hall', position: [-15, 3, -10], status: 'on' },
  { id: 'light-007', name: '洗墙灯-001', type: 'light', roomId: 'main-hall', position: [-19.5, 2, 0], status: 'on' },
  { id: 'light-008', name: '洗墙灯-002', type: 'light', roomId: 'main-hall', position: [19.5, 2, 0], status: 'on' },
  { id: 'ac-001', name: '空调-001', type: 'ac', roomId: 'main-hall', position: [-18, 4, 12], status: 'on' },
  { id: 'ac-002', name: '空调-002', type: 'ac', roomId: 'main-hall', position: [18, 4, 12], status: 'on' },
  { id: 'ac-003', name: '空调-003', type: 'ac', roomId: 'main-hall', position: [-18, 4, -12], status: 'on' },
  { id: 'ac-004', name: '空调-004', type: 'ac', roomId: 'main-hall', position: [18, 4, -12], status: 'on' },
  { id: 'vent-001', name: '新风机-001', type: 'ventilation', roomId: 'main-hall', position: [0, 5, 14], status: 'on' },
  { id: 'vent-002', name: '新风机-002', type: 'ventilation', roomId: 'main-hall', position: [0, 5, -14], status: 'on' },
  { id: 'vent-003', name: '排风口-001', type: 'ventilation', roomId: 'main-hall', position: [-10, 5, 0], status: 'on' },
  { id: 'vent-004', name: '排风口-002', type: 'ventilation', roomId: 'main-hall', position: [10, 5, 0], status: 'on' },
  { id: 'audio-001', name: '主音箱-001', type: 'audio', roomId: 'main-hall', position: [-15, 3, 8], status: 'on' },
  { id: 'audio-002', name: '主音箱-002', type: 'audio', roomId: 'main-hall', position: [15, 3, 8], status: 'on' },
  { id: 'audio-003', name: '吸顶喇叭-001', type: 'audio', roomId: 'main-hall', position: [0, 4.5, -8], status: 'on' },
  { id: 'audio-004', name: '吸顶喇叭-002', type: 'audio', roomId: 'main-hall', position: [-8, 4.5, -5], status: 'on' },
  { id: 'audio-005', name: '吸顶喇叭-003', type: 'audio', roomId: 'main-hall', position: [8, 4.5, -5], status: 'on' },
  { id: 'cam-001', name: '摄像头-001', type: 'security', roomId: 'main-hall', position: [-18, 5, 10], status: 'on' },
  { id: 'cam-002', name: '摄像头-002', type: 'security', roomId: 'main-hall', position: [18, 5, 10], status: 'on' },
  { id: 'cam-003', name: '摄像头-003', type: 'security', roomId: 'main-hall', position: [0, 5, -14], status: 'on' },
  { id: 'cam-004', name: '摄像头-004', type: 'security', roomId: 'main-hall', position: [0, 5, 14], status: 'on' },
  { id: 'sensor-door', name: '门磁传感器', type: 'security', roomId: 'main-hall', position: [0, 2.5, 14.9], status: 'on' },
  { id: 'smoke-001', name: '烟雾报警器-001', type: 'security', roomId: 'main-hall', position: [-10, 5.5, 5], status: 'on' },
  { id: 'smoke-002', name: '烟雾报警器-002', type: 'security', roomId: 'main-hall', position: [10, 5.5, 5], status: 'on' },
];

export const sensors: Sensor[] = [
  { id: 'sensor-001', position: [-12, 0.5, 8], type: 'environment' },
  { id: 'sensor-002', position: [0, 0.5, 8], type: 'environment' },
  { id: 'sensor-003', position: [12, 0.5, 8], type: 'environment' },
  { id: 'sensor-004', position: [-12, 0.5, -4], type: 'environment' },
  { id: 'sensor-005', position: [0, 0.5, -4], type: 'environment' },
  { id: 'sensor-006', position: [12, 0.5, -4], type: 'environment' },
  { id: 'sensor-007', position: [-6, 0.5, 2], type: 'environment' },
  { id: 'sensor-008', position: [6, 0.5, 2], type: 'environment' },
  { id: 'sensor-009', position: [0, 0.5, -10], type: 'environment' },
];
