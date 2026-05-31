import { create } from 'zustand';
import type {
  Device, DeviceData, SensorData, AlertMessage, CloudMapMode, DeviceType,
  Statistics, HistoryDataPoint, DeviceHistoryPoint, PatrolState, PatrolWaypoint
} from '../../shared/types';

interface DigitalTwinState {
  devices: Device[];
  deviceDataMap: Record<string, DeviceData>;
  sensorDataList: SensorData[];
  alerts: AlertMessage[];
  statistics: Statistics | null;
  selectedDeviceId: string | null;
  cloudMapMode: CloudMapMode;
  deviceFilter: DeviceType | 'all';
  isFirstPerson: boolean;
  isConnected: boolean;
  crowdDensity: number;
  history: HistoryDataPoint[];
  deviceHistory: Record<string, DeviceHistoryPoint[]>;
  patrolState: PatrolState;
  patrolWaypoints: PatrolWaypoint[];
  showHistoryPanel: boolean;
  showCrowdControl: boolean;

  setDevices: (devices: Device[]) => void;
  setDeviceData: (data: DeviceData[]) => void;
  setSensorData: (data: SensorData[]) => void;
  addAlert: (alert: AlertMessage) => void;
  setAlerts: (alerts: AlertMessage[]) => void;
  setStatistics: (stats: Statistics) => void;
  setSelectedDeviceId: (id: string | null) => void;
  setCloudMapMode: (mode: CloudMapMode) => void;
  setDeviceFilter: (filter: DeviceType | 'all') => void;
  setIsFirstPerson: (isFirstPerson: boolean) => void;
  setIsConnected: (connected: boolean) => void;
  acknowledgeAlert: (alertId: string) => void;
  getFilteredDevices: () => Device[];
  setCrowdDensity: (density: number) => void;
  setHistory: (history: HistoryDataPoint[]) => void;
  setDeviceHistory: (deviceId: string, data: DeviceHistoryPoint[]) => void;
  setPatrolState: (state: Partial<PatrolState>) => void;
  setShowHistoryPanel: (show: boolean) => void;
  setShowCrowdControl: (show: boolean) => void;
  startPatrol: () => void;
  pausePatrol: () => void;
  stopPatrol: () => void;
  setPatrolSpeed: (speed: number) => void;
}

const deviceMapCache = new Map<string, number>();

function buildDeviceIndex(devices: Device[]) {
  deviceMapCache.clear();
  devices.forEach((d, i) => deviceMapCache.set(d.id, i));
}

const PATROL_WAYPOINTS: PatrolWaypoint[] = [
  { id: 'wp-entrance', name: '入口', position: [0, 2.5, 14], lookAt: [0, 1.5, 10], duration: 3 },
  { id: 'wp-overview', name: '全景', position: [0, 12, 0], lookAt: [0, 1.5, 0], duration: 4 },
  { id: 'wp-ac-1', name: '空调-1区', position: [-16, 4, -12], lookAt: [-16, 2, -10], duration: 3, deviceId: 'ac-01' },
  { id: 'wp-ac-2', name: '空调-2区', position: [16, 4, -12], lookAt: [16, 2, -10], duration: 3, deviceId: 'ac-02' },
  { id: 'wp-ac-3', name: '空调-3区', position: [-16, 4, 12], lookAt: [-16, 2, 10], duration: 3, deviceId: 'ac-03' },
  { id: 'wp-vent-1', name: '新风-主设备', position: [0, 4, -12], lookAt: [0, 2.5, -10], duration: 3, deviceId: 'vent-01' },
  { id: 'wp-audio-1', name: '主音箱', position: [-15, 3, 0], lookAt: [-16, 2, 0], duration: 3, deviceId: 'audio-01' },
  { id: 'wp-security-center', name: '安防中心', position: [0, 4.5, 0], lookAt: [0, 3.5, 0], duration: 3, deviceId: 'sec-cam-01' },
  { id: 'wp-exhibits-1', name: '展品区A', position: [-14, 2, 2], lookAt: [-14, 1, 2], duration: 3 },
  { id: 'wp-exhibits-2', name: '展品区B', position: [0, 2, -6], lookAt: [0, 1, -6], duration: 3 },
  { id: 'wp-light-row', name: '灯光组', position: [0, 5, 10], lookAt: [0, 3.5, 6], duration: 3, deviceId: 'light-01' },
  { id: 'wp-exit', name: '出口', position: [0, 2.5, -14], lookAt: [0, 1.5, -10], duration: 3 },
];

export const useDigitalTwinStore = create<DigitalTwinState>((set, get) => ({
  devices: [],
  deviceDataMap: {},
  sensorDataList: [],
  alerts: [],
  statistics: null,
  selectedDeviceId: null,
  cloudMapMode: 'none',
  deviceFilter: 'all',
  isFirstPerson: false,
  isConnected: false,
  crowdDensity: 30,
  history: [],
  deviceHistory: {},
  patrolState: {
    isRunning: false,
    isPaused: false,
    currentWaypointIndex: 0,
    progress: 0,
    speed: 1,
  },
  patrolWaypoints: PATROL_WAYPOINTS,
  showHistoryPanel: false,
  showCrowdControl: false,

  setDevices: (devices) => {
    buildDeviceIndex(devices);
    set({ devices });
  },

  setDeviceData: (dataList) =>
    set((state) => {
      const newMap = { ...state.deviceDataMap };
      let devicesChanged = false;
      const newDevices = state.devices;

      for (let i = 0; i < dataList.length; i++) {
        const data = dataList[i];
        newMap[data.deviceId] = data;
        const idx = deviceMapCache.get(data.deviceId);
        if (idx !== undefined && newDevices[idx].status !== data.parameters.status) {
          newDevices[idx] = { ...newDevices[idx], status: data.parameters.status };
          devicesChanged = true;
        }
      }

      return {
        deviceDataMap: newMap,
        devices: devicesChanged ? [...newDevices] : state.devices,
      };
    }),

  setSensorData: (dataList) => set({ sensorDataList: dataList }),

  addAlert: (alert) =>
    set((state) => ({
      alerts: [alert, ...state.alerts].slice(0, 100),
    })),

  setAlerts: (alerts) => set({ alerts }),

  setStatistics: (statistics) => set({ statistics }),

  setSelectedDeviceId: (id) => set({ selectedDeviceId: id }),

  setCloudMapMode: (mode) => set({ cloudMapMode: mode }),

  setDeviceFilter: (filter) => set({ deviceFilter: filter }),

  setIsFirstPerson: (isFirstPerson) => set({ isFirstPerson }),

  setIsConnected: (isConnected) => set({ isConnected }),

  acknowledgeAlert: (alertId) =>
    set((state) => ({
      alerts: state.alerts.map((a) =>
        a.id === alertId ? { ...a, acknowledged: true } : a
      ),
    })),

  getFilteredDevices: () => {
    const { devices, deviceFilter } = get();
    if (deviceFilter === 'all') return devices;
    return devices.filter((d) => d.type === deviceFilter);
  },

  setCrowdDensity: (density) => set({ crowdDensity: density }),

  setHistory: (history) => set({ history }),

  setDeviceHistory: (deviceId, data) =>
    set((state) => ({
      deviceHistory: { ...state.deviceHistory, [deviceId]: data },
    })),

  setPatrolState: (patrolState) =>
    set((state) => ({
      patrolState: { ...state.patrolState, ...patrolState },
    })),

  setShowHistoryPanel: (show) => set({ showHistoryPanel: show }),

  setShowCrowdControl: (show) => set({ showCrowdControl: show }),

  startPatrol: () =>
    set((state) => ({
      patrolState: {
        ...state.patrolState,
        isRunning: true,
        isPaused: false,
        progress: 0,
      },
      isFirstPerson: true,
    })),

  pausePatrol: () =>
    set((state) => ({
      patrolState: { ...state.patrolState, isPaused: true },
    })),

  stopPatrol: () =>
    set(() => ({
      patrolState: {
        isRunning: false,
        isPaused: false,
        currentWaypointIndex: 0,
        progress: 0,
        speed: 1,
      },
    })),

  setPatrolSpeed: (speed) =>
    set((state) => ({
      patrolState: { ...state.patrolState, speed: Math.max(0.5, Math.min(3, speed)) },
    })),
}));

export function useDeviceData(deviceId: string): DeviceData | undefined {
  return useDigitalTwinStore((state) => state.deviceDataMap[deviceId]);
}
