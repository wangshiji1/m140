export type DeviceType = 'light' | 'ac' | 'ventilation' | 'audio' | 'security';

export type DeviceStatus = 'on' | 'off' | 'fault';

export interface Device {
  id: string;
  name: string;
  type: DeviceType;
  roomId: string;
  position: [number, number, number];
  status: DeviceStatus;
}

export interface DeviceData {
  deviceId: string;
  type: DeviceType;
  timestamp: number;
  parameters: {
    temperature?: number;
    humidity?: number;
    power: number;
    status: DeviceStatus;
    brightness?: number;
    fanSpeed?: number;
    volume?: number;
    targetTemp?: number;
    mode?: string;
    [key: string]: any;
  };
}

export interface Sensor {
  id: string;
  position: [number, number, number];
  type: 'environment';
}

export interface SensorData {
  sensorId: string;
  position: [number, number, number];
  temperature: number;
  humidity: number;
  airQuality: number;
  timestamp: number;
}

export type AlertType = 'warning' | 'error' | 'critical';

export interface AlertMessage {
  id: string;
  deviceId: string;
  deviceName: string;
  type: AlertType;
  message: string;
  timestamp: number;
  acknowledged: boolean;
}

export interface ControlCommand {
  action: 'turnOn' | 'turnOff' | 'setParameter';
  deviceId: string;
  parameter?: string;
  value?: any;
}

export interface Room {
  id: string;
  name: string;
  width: number;
  height: number;
  depth: number;
}

export type CloudMapMode = 'none' | 'temperature' | 'humidity' | 'power' | 'airQuality';

export interface Statistics {
  totalPower: number;
  onlineDevices: number;
  totalDevices: number;
  faultDevices: number;
  avgTemp: number;
  avgHumidity: number;
  avgAirQuality: number;
  healthScore: number;
  activeAlerts: number;
  crowdDensity: number;
}

export interface HistoryDataPoint {
  timestamp: number;
  totalPower: number;
  avgTemp: number;
  avgHumidity: number;
  avgAirQuality: number;
  crowdDensity: number;
  faultDevices: number;
}

export interface DeviceHistoryPoint {
  timestamp: number;
  power: number;
  status: DeviceStatus;
  [key: string]: any;
}

export interface PatrolWaypoint {
  id: string;
  name: string;
  position: [number, number, number];
  lookAt: [number, number, number];
  duration: number;
  deviceId?: string;
}

export interface PatrolState {
  isRunning: boolean;
  isPaused: boolean;
  currentWaypointIndex: number;
  progress: number;
  speed: number;
}

export interface EnvironmentState {
  crowdDensity: number;
  timeOfDay: number;
}

