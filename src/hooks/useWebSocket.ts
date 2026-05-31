import { useEffect, useRef, useCallback } from 'react';
import { useDigitalTwinStore } from '../store/useDigitalTwinStore';
import type { DeviceData, SensorData, AlertMessage, ControlCommand, HistoryDataPoint, DeviceHistoryPoint } from '../../shared/types';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3001/ws';

interface WebSocketMessage {
  type: string;
  payload: any;
}

export function useWebSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastDeviceDataTime = useRef(0);
  const lastSensorDataTime = useRef(0);
  const pendingDeviceData = useRef<DeviceData[] | null>(null);
  const pendingSensorData = useRef<SensorData[] | null>(null);
  const rafId = useRef<number>(0);
  const isConnected = useDigitalTwinStore((state) => state.isConnected);

  const setDevices = useDigitalTwinStore((state) => state.setDevices);
  const setDeviceData = useDigitalTwinStore((state) => state.setDeviceData);
  const setSensorData = useDigitalTwinStore((state) => state.setSensorData);
  const addAlert = useDigitalTwinStore((state) => state.addAlert);
  const setAlerts = useDigitalTwinStore((state) => state.setAlerts);
  const setStatistics = useDigitalTwinStore((state) => state.setStatistics);
  const setIsConnected = useDigitalTwinStore((state) => state.setIsConnected);
  const setCrowdDensity = useDigitalTwinStore((state) => state.setCrowdDensity);
  const setHistory = useDigitalTwinStore((state) => state.setHistory);
  const setDeviceHistory = useDigitalTwinStore((state) => state.setDeviceHistory);

  const flushPendingData = useCallback(() => {
    if (pendingDeviceData.current) {
      setDeviceData(pendingDeviceData.current);
      pendingDeviceData.current = null;
    }
    if (pendingSensorData.current) {
      setSensorData(pendingSensorData.current);
      pendingSensorData.current = null;
    }
  }, [setDeviceData, setSensorData]);

  const scheduleFlush = useCallback(() => {
    if (rafId.current) return;
    rafId.current = requestAnimationFrame(() => {
      flushPendingData();
      rafId.current = 0;
    });
  }, [flushPendingData]);

  const connect = useCallback(() => {
    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('[WebSocket] Connected');
        setIsConnected(true);
        if (reconnectTimerRef.current) {
          clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = null;
        }
        sendMessage('getHistory');
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          handleMessage(message);
        } catch (e) {
          console.error('[WebSocket] Parse error:', e);
        }
      };

      ws.onclose = (event) => {
        console.log('[WebSocket] Disconnected:', event.code, event.reason);
        setIsConnected(false);
        scheduleReconnect();
      };

      ws.onerror = (error) => {
        console.error('[WebSocket] Error:', error);
      };
    } catch (e) {
      console.error('[WebSocket] Connection error:', e);
      scheduleReconnect();
    }
  }, [setIsConnected]);

  const scheduleReconnect = useCallback(() => {
    if (reconnectTimerRef.current) return;
    reconnectTimerRef.current = setTimeout(() => {
      console.log('[WebSocket] Reconnecting...');
      connect();
    }, 3000);
  }, [connect]);

  const handleMessage = useCallback((message: WebSocketMessage) => {
    const { type, payload } = message;
    const now = Date.now();

    switch (type) {
      case 'initialState':
        setDevices(payload.devices);
        setDeviceData(payload.deviceData as DeviceData[]);
        setSensorData(payload.sensorData as SensorData[]);
        setAlerts(payload.alerts);
        setStatistics(payload.statistics);
        if (payload.statistics?.crowdDensity !== undefined) {
          setCrowdDensity(payload.statistics.crowdDensity);
        }
        break;

      case 'deviceData': {
        pendingDeviceData.current = payload as DeviceData[];
        const elapsed = now - lastDeviceDataTime.current;
        if (elapsed >= 500) {
          lastDeviceDataTime.current = now;
          setDeviceData(pendingDeviceData.current);
          pendingDeviceData.current = null;
        } else {
          scheduleFlush();
        }
        break;
      }

      case 'sensorData': {
        pendingSensorData.current = payload as SensorData[];
        const elapsed = now - lastSensorDataTime.current;
        if (elapsed >= 1000) {
          lastSensorDataTime.current = now;
          setSensorData(pendingSensorData.current);
          pendingSensorData.current = null;
        } else {
          scheduleFlush();
        }
        break;
      }

      case 'alert':
        addAlert(payload as AlertMessage);
        break;

      case 'alerts':
        setAlerts(payload);
        break;

      case 'statistics':
        setStatistics(payload);
        if (payload.crowdDensity !== undefined) {
          setCrowdDensity(payload.crowdDensity);
        }
        break;

      case 'crowdDensity':
        setCrowdDensity(payload as number);
        break;

      case 'history':
        setHistory(payload as HistoryDataPoint[]);
        break;

      case 'deviceHistory':
        setDeviceHistory(payload.deviceId, payload.data as DeviceHistoryPoint[]);
        break;

      default:
        break;
    }
  }, [setDevices, setDeviceData, setSensorData, addAlert, setAlerts, setStatistics, setCrowdDensity, setHistory, setDeviceHistory, scheduleFlush]);

  const sendMessage = useCallback((type: string, payload?: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type, payload }));
      return true;
    }
    return false;
  }, []);

  const sendControlCommand = useCallback((command: ControlCommand) => {
    return sendMessage('control', command);
  }, [sendMessage]);

  const acknowledgeAlert = useCallback((alertId: string) => {
    return sendMessage('acknowledgeAlert', { alertId });
  }, [sendMessage]);

  const requestStatistics = useCallback(() => {
    return sendMessage('getStatistics');
  }, [sendMessage]);

  const requestAlerts = useCallback((includeAcknowledged = false) => {
    return sendMessage('getAlerts', { includeAcknowledged });
  }, [sendMessage]);

  const setCrowdDensityRemote = useCallback((density: number) => {
    return sendMessage('setCrowdDensity', { density });
  }, [sendMessage]);

  const requestHistory = useCallback(() => {
    return sendMessage('getHistory');
  }, [sendMessage]);

  const requestDeviceHistory = useCallback((deviceId: string) => {
    return sendMessage('getDeviceHistory', { deviceId });
  }, [sendMessage]);

  useEffect(() => {
    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
      if (rafId.current) {
        cancelAnimationFrame(rafId.current);
      }
    };
  }, [connect]);

  return {
    isConnected,
    sendControlCommand,
    acknowledgeAlert,
    requestStatistics,
    requestAlerts,
    setCrowdDensity: setCrowdDensityRemote,
    requestHistory,
    requestDeviceHistory,
  };
}
