import type {
  Device, DeviceData, Sensor, SensorData, AlertMessage, DeviceType,
  HistoryDataPoint, DeviceHistoryPoint
} from '../../shared/types.js';
import { devices as deviceConfigs, sensors as sensorConfigs } from '../../shared/mockData.js';

type ValueRange = { min: number; max: number };

const deviceParameterRanges: Record<DeviceType, Record<string, ValueRange>> = {
  light: {
    power: { min: 40, max: 120 },
    brightness: { min: 60, max: 100 },
    temperature: { min: 35, max: 55 },
  },
  ac: {
    power: { min: 800, max: 2500 },
    temperature: { min: 22, max: 28 },
    targetTemp: { min: 24, max: 26 },
    fanSpeed: { min: 1, max: 3 },
    humidity: { min: 40, max: 60 },
  },
  ventilation: {
    power: { min: 100, max: 300 },
    fanSpeed: { min: 1, max: 5 },
    temperature: { min: 20, max: 26 },
    humidity: { min: 45, max: 65 },
  },
  audio: {
    power: { min: 50, max: 200 },
    volume: { min: 30, max: 80 },
    temperature: { min: 30, max: 45 },
  },
  security: {
    power: { min: 10, max: 30 },
    temperature: { min: 25, max: 35 },
  },
};

interface DeviceState {
  config: Device;
  currentData: DeviceData;
  faultChance: number;
  history: DeviceHistoryPoint[];
}

interface SensorState {
  config: Sensor;
  currentData: SensorData;
}

const MAX_HISTORY_POINTS = 300;
const MAX_DEVICE_HISTORY_POINTS = 100;

export class IotDataSimulator {
  private deviceStates: Map<string, DeviceState> = new Map();
  private sensorStates: Map<string, SensorState> = new Map();
  private alerts: AlertMessage[] = [];
  private dataUpdateInterval: number = 2000;
  private dataTimer: NodeJS.Timeout | null = null;
  private listeners: Set<(data: { type: string; payload: any }) => void> = new Set();
  private manualOverrides: Map<string, Partial<DeviceData['parameters']>> = new Map();
  private crowdDensity: number = 30;
  private timeOfDay: number = 14;
  private history: HistoryDataPoint[] = [];

  constructor() {
    this.initializeDevices();
    this.initializeSensors();
  }

  private initializeDevices(): void {
    deviceConfigs.forEach((device) => {
      const initialData = this.generateInitialDeviceData(device);
      this.deviceStates.set(device.id, {
        config: device,
        currentData: initialData,
        faultChance: 0.002,
        history: [],
      });
    });
  }

  private initializeSensors(): void {
    sensorConfigs.forEach((sensor) => {
      const initialData = this.generateInitialSensorData(sensor);
      this.sensorStates.set(sensor.id, {
        config: sensor,
        currentData: initialData,
      });
    });
  }

  private generateInitialDeviceData(device: Device): DeviceData {
    const ranges = deviceParameterRanges[device.type];
    const parameters: DeviceData['parameters'] = {
      power: this.randomInRange(ranges.power),
      status: device.status,
    };

    if (ranges.brightness) parameters.brightness = this.randomInRange(ranges.brightness);
    if (ranges.temperature) parameters.temperature = this.randomInRange(ranges.temperature);
    if (ranges.fanSpeed) parameters.fanSpeed = Math.floor(this.randomInRange(ranges.fanSpeed));
    if (ranges.volume) parameters.volume = this.randomInRange(ranges.volume);
    if (ranges.targetTemp) parameters.targetTemp = this.randomInRange(ranges.targetTemp);
    if (ranges.humidity) parameters.humidity = this.randomInRange(ranges.humidity);

    if (device.type === 'ac') {
      parameters.mode = 'cool';
    }

    return {
      deviceId: device.id,
      type: device.type,
      timestamp: Date.now(),
      parameters,
    };
  }

  private generateInitialSensorData(sensor: Sensor): SensorData {
    return {
      sensorId: sensor.id,
      position: sensor.position,
      temperature: this.randomInRange({ min: 22, max: 26 }),
      humidity: this.randomInRange({ min: 45, max: 60 }),
      airQuality: this.randomInRange({ min: 30, max: 80 }),
      timestamp: Date.now(),
    };
  }

  private randomInRange(range: ValueRange): number {
    return Math.round((Math.random() * (range.max - range.min) + range.min) * 10) / 10;
  }

  private fluctuateValue(current: number, range: ValueRange, maxChange: number = 2): number {
    const change = (Math.random() - 0.5) * maxChange * 2;
    const newValue = current + change;
    return Math.round(Math.max(range.min, Math.min(range.max, newValue)) * 10) / 10;
  }

  private applyCrowdEffect(
    parameters: DeviceData['parameters'],
    deviceType: DeviceType,
    ranges: Record<string, ValueRange>
  ): void {
    const densityFactor = this.crowdDensity / 100;
    if (parameters.status !== 'on' && parameters.status !== 'fault') return;

    switch (deviceType) {
      case 'ac': {
        const basePower = (ranges.power.min + ranges.power.max) / 2;
        const maxBoost = ranges.power.max - basePower;
        parameters.power = Math.round(
          (basePower + densityFactor * maxBoost * 0.8 + (Math.random() - 0.5) * 50) * 10
        ) / 10;
        parameters.power = Math.max(ranges.power.min, Math.min(ranges.power.max, parameters.power));
        parameters.fanSpeed = Math.min(3, 1 + Math.floor(densityFactor * 2.5));
        parameters.temperature = Math.round(
          (ranges.temperature.min + (1 - densityFactor) * (ranges.temperature.max - ranges.temperature.min) * 0.6 + (Math.random() - 0.5) * 0.5) * 10
        ) / 10;
        break;
      }
      case 'ventilation': {
        const basePower = (ranges.power.min + ranges.power.max) / 2;
        const maxBoost = ranges.power.max - basePower;
        parameters.power = Math.round(
          (basePower + densityFactor * maxBoost + (Math.random() - 0.5) * 10) * 10
        ) / 10;
        parameters.power = Math.max(ranges.power.min, Math.min(ranges.power.max, parameters.power));
        parameters.fanSpeed = Math.min(5, 1 + Math.floor(densityFactor * 4));
        break;
      }
      case 'light': {
        const basePower = (ranges.power.min + ranges.power.max) / 2;
        const maxBoost = ranges.power.max - basePower;
        const timeFactor = 1 - Math.abs(this.timeOfDay - 14) / 12;
        parameters.power = Math.round(
          (basePower + (densityFactor * 0.7 + timeFactor * 0.3) * maxBoost * 0.5 + (Math.random() - 0.5) * 5) * 10
        ) / 10;
        parameters.power = Math.max(ranges.power.min, Math.min(ranges.power.max, parameters.power));
        parameters.brightness = Math.round(
          Math.min(100, 60 + densityFactor * 35 + (Math.random() - 0.5) * 3) * 10
        ) / 10;
        break;
      }
      case 'audio': {
        parameters.power = Math.round(
          (ranges.power.min + densityFactor * (ranges.power.max - ranges.power.min) * 0.4 + (Math.random() - 0.5) * 5) * 10
        ) / 10;
        parameters.power = Math.max(ranges.power.min, Math.min(ranges.power.max, parameters.power));
        parameters.volume = Math.round(
          Math.min(80, 40 + densityFactor * 30 + (Math.random() - 0.5) * 3) * 10
        ) / 10;
        break;
      }
      case 'security':
      default:
        break;
    }
  }

  private applyCrowdEffectToSensor(sensorData: SensorData): void {
    const densityFactor = this.crowdDensity / 100;
    sensorData.temperature = Math.round(
      (23 + densityFactor * 3.5 + (Math.random() - 0.5) * 0.3) * 10
    ) / 10;
    sensorData.humidity = Math.round(
      (50 + densityFactor * 10 + (Math.random() - 0.5) * 1) * 10
    ) / 10;
    sensorData.airQuality = Math.round(
      Math.max(20, 70 - densityFactor * 40 + (Math.random() - 0.5) * 3) * 10
    ) / 10;
  }

  private updateDeviceData(deviceState: DeviceState): DeviceData {
    const { config, currentData } = deviceState;
    const ranges = deviceParameterRanges[config.type];
    const override = this.manualOverrides.get(config.id);

    const parameters: DeviceData['parameters'] = { ...currentData.parameters };

    if (parameters.status !== 'fault') {
      this.applyCrowdEffect(parameters, config.type, ranges);

      if (ranges.brightness && !override?.brightness) {
        parameters.brightness = this.fluctuateValue(parameters.brightness!, ranges.brightness, 2);
      }
      if (ranges.temperature) {
        parameters.temperature = this.fluctuateValue(parameters.temperature!, ranges.temperature, 0.5);
      }
      if (ranges.volume && !override?.volume) {
        parameters.volume = this.fluctuateValue(parameters.volume!, ranges.volume, 3);
      }
      if (ranges.humidity) {
        parameters.humidity = this.fluctuateValue(parameters.humidity!, ranges.humidity, 1);
      }

      if (override) {
        Object.assign(parameters, override);
      }

      if (Math.random() < deviceState.faultChance) {
        parameters.status = 'fault';
        this.createAlert(config, parameters);
      }
    }

    const newData: DeviceData = {
      deviceId: config.id,
      type: config.type,
      timestamp: Date.now(),
      parameters,
    };

    deviceState.history.push({
      timestamp: newData.timestamp,
      power: parameters.power,
      status: parameters.status,
      ...(parameters.brightness !== undefined && { brightness: parameters.brightness }),
      ...(parameters.fanSpeed !== undefined && { fanSpeed: parameters.fanSpeed }),
      ...(parameters.temperature !== undefined && { temperature: parameters.temperature }),
    });

    if (deviceState.history.length > MAX_DEVICE_HISTORY_POINTS) {
      deviceState.history.shift();
    }

    return newData;
  }

  private updateSensorData(sensorState: SensorState): SensorData {
    const { currentData } = sensorState;

    const newData: SensorData = {
      sensorId: currentData.sensorId,
      position: currentData.position,
      temperature: currentData.temperature,
      humidity: currentData.humidity,
      airQuality: currentData.airQuality,
      timestamp: Date.now(),
    };

    this.applyCrowdEffectToSensor(newData);

    newData.temperature = this.fluctuateValue(newData.temperature, { min: 20, max: 28 }, 0.3);
    newData.humidity = this.fluctuateValue(newData.humidity, { min: 40, max: 70 }, 1);
    newData.airQuality = this.fluctuateValue(newData.airQuality, { min: 20, max: 100 }, 2);

    return newData;
  }

  private createAlert(device: Device, parameters: DeviceData['parameters']): void {
    const alertMessages: Record<DeviceType, string[]> = {
      light: ['灯具温度过高', '亮度调节异常', '电源电压不稳'],
      ac: ['压缩机故障', '制冷剂泄漏', '温度传感器异常'],
      ventilation: ['风机转速异常', '滤网堵塞警报', '新风量不足'],
      audio: ['扬声器过载', '信号输入异常', '功放过热'],
      security: ['摄像头离线', '传感器触发警报', '设备被篡改'],
    };

    const messages = alertMessages[device.type];
    const message = messages[Math.floor(Math.random() * messages.length)];

    const alert: AlertMessage = {
      id: `alert-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      deviceId: device.id,
      deviceName: device.name,
      type: Math.random() > 0.7 ? 'critical' : 'error',
      message,
      timestamp: Date.now(),
      acknowledged: false,
    };

    this.alerts.unshift(alert);
    if (this.alerts.length > 100) {
      this.alerts.pop();
    }

    this.notifyListeners({ type: 'alert', payload: alert });
  }

  private notifyListeners(data: { type: string; payload: any }): void {
    this.listeners.forEach((listener) => {
      try {
        listener(data);
      } catch (e) {
        console.error('Listener error:', e);
      }
    });
  }

  private addHistoryPoint(): void {
    const stats = this.getStatistics();
    this.history.push({
      timestamp: Date.now(),
      totalPower: stats.totalPower,
      avgTemp: stats.avgTemp,
      avgHumidity: stats.avgHumidity,
      avgAirQuality: stats.avgAirQuality,
      crowdDensity: stats.crowdDensity,
      faultDevices: stats.faultDevices,
    });

    if (this.history.length > MAX_HISTORY_POINTS) {
      this.history.shift();
    }
  }

  private tick(): void {
    const allDeviceData: DeviceData[] = [];
    const allSensorData: SensorData[] = [];

    this.deviceStates.forEach((state, id) => {
      const newData = this.updateDeviceData(state);
      state.currentData = newData;
      allDeviceData.push(newData);
    });

    this.sensorStates.forEach((state, id) => {
      const newData = this.updateSensorData(state);
      state.currentData = newData;
      allSensorData.push(newData);
    });

    this.addHistoryPoint();

    this.notifyListeners({ type: 'deviceData', payload: allDeviceData });
    this.notifyListeners({ type: 'sensorData', payload: allSensorData });
    this.notifyListeners({ type: 'statistics', payload: this.getStatistics() });
    this.notifyListeners({ type: 'crowdDensity', payload: this.crowdDensity });
  }

  public start(): void {
    if (this.dataTimer) return;
    this.tick();
    this.dataTimer = setInterval(() => this.tick(), this.dataUpdateInterval);
    console.log('[IoT Simulator] Started data simulation');
  }

  public stop(): void {
    if (this.dataTimer) {
      clearInterval(this.dataTimer);
      this.dataTimer = null;
      console.log('[IoT Simulator] Stopped data simulation');
    }
  }

  public subscribe(listener: (data: { type: string; payload: any }) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public getAllDeviceData(): DeviceData[] {
    return Array.from(this.deviceStates.values()).map((s) => s.currentData);
  }

  public getAllSensorData(): SensorData[] {
    return Array.from(this.sensorStates.values()).map((s) => s.currentData);
  }

  public getDeviceData(deviceId: string): DeviceData | undefined {
    return this.deviceStates.get(deviceId)?.currentData;
  }

  public getDevices(): Device[] {
    return Array.from(this.deviceStates.values()).map((s) => ({
      ...s.config,
      status: s.currentData.parameters.status,
    }));
  }

  public getSensors(): Sensor[] {
    return Array.from(this.sensorStates.values()).map((s) => s.config);
  }

  public getAlerts(includeAcknowledged: boolean = false): AlertMessage[] {
    return this.alerts.filter((a) => includeAcknowledged || !a.acknowledged);
  }

  public acknowledgeAlert(alertId: string): boolean {
    const alert = this.alerts.find((a) => a.id === alertId);
    if (alert) {
      alert.acknowledged = true;
      const deviceState = this.deviceStates.get(alert.deviceId);
      if (deviceState && deviceState.currentData.parameters.status === 'fault') {
        deviceState.currentData.parameters.status = 'on';
        this.notifyListeners({
          type: 'deviceData',
          payload: [deviceState.currentData],
        });
      }
      return true;
    }
    return false;
  }

  public controlDevice(deviceId: string, action: string, parameter?: string, value?: any): boolean {
    const deviceState = this.deviceStates.get(deviceId);
    if (!deviceState) return false;

    const override = this.manualOverrides.get(deviceId) || {};

    switch (action) {
      case 'turnOn':
        deviceState.currentData.parameters.status = 'on';
        this.manualOverrides.delete(deviceId);
        break;
      case 'turnOff':
        deviceState.currentData.parameters.status = 'off';
        deviceState.currentData.parameters.power = 0;
        break;
      case 'setParameter':
        if (parameter && value !== undefined) {
          override[parameter] = value;
          deviceState.currentData.parameters[parameter] = value;
          this.manualOverrides.set(deviceId, override);
        }
        break;
      default:
        return false;
    }

    this.notifyListeners({
      type: 'deviceData',
      payload: [deviceState.currentData],
    });

    return true;
  }

  public setCrowdDensity(density: number): void {
    this.crowdDensity = Math.max(0, Math.min(100, density));
    console.log(`[IoT Simulator] Crowd density set to ${this.crowdDensity}%`);
    this.notifyListeners({ type: 'crowdDensity', payload: this.crowdDensity });
  }

  public getCrowdDensity(): number {
    return this.crowdDensity;
  }

  public getStatistics() {
    const devices = this.getDevices();
    const deviceData = this.getAllDeviceData();
    const sensorData = this.getAllSensorData();

    const totalPower = deviceData.reduce((sum, d) => sum + d.parameters.power, 0);
    const onlineDevices = devices.filter((d) => d.status === 'on').length;
    const faultDevices = devices.filter((d) => d.status === 'fault').length;
    const avgTemp = sensorData.reduce((sum, s) => sum + s.temperature, 0) / sensorData.length;
    const avgHumidity = sensorData.reduce((sum, s) => sum + s.humidity, 0) / sensorData.length;
    const avgAirQuality = sensorData.reduce((sum, s) => sum + s.airQuality, 0) / sensorData.length;
    const healthScore = Math.max(0, 100 - faultDevices * 20 - (avgAirQuality > 70 ? 10 : 0));

    return {
      totalPower: Math.round(totalPower),
      onlineDevices,
      totalDevices: devices.length,
      faultDevices,
      avgTemp: Math.round(avgTemp * 10) / 10,
      avgHumidity: Math.round(avgHumidity * 10) / 10,
      avgAirQuality: Math.round(avgAirQuality),
      healthScore,
      activeAlerts: this.getAlerts().length,
      crowdDensity: this.crowdDensity,
    };
  }

  public getHistory(): HistoryDataPoint[] {
    return [...this.history];
  }

  public getDeviceHistory(deviceId: string): DeviceHistoryPoint[] {
    return this.deviceStates.get(deviceId)?.history || [];
  }
}

export const iotSimulator = new IotDataSimulator();
