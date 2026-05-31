import { WebSocketServer, WebSocket } from 'ws';
import type { Server as HttpServer } from 'http';
import { iotSimulator } from './IotDataSimulator.js';
import type { ControlCommand } from '../../shared/types.js';

export class DigitalTwinWSServer {
  private wss: WebSocketServer;
  private clients: Set<WebSocket> = new Set();

  constructor(httpServer: HttpServer) {
    this.wss = new WebSocketServer({ server: httpServer, path: '/ws' });
    this.setupConnectionHandlers();
    this.setupDataBroadcasting();
  }

  private setupConnectionHandlers(): void {
    this.wss.on('connection', (ws: WebSocket) => {
      console.log('[WebSocket] Client connected');
      this.clients.add(ws);

      this.sendInitialState(ws);

      ws.on('message', (data: string) => {
        try {
          const message = JSON.parse(data.toString());
          this.handleClientMessage(ws, message);
        } catch (e) {
          console.error('[WebSocket] Invalid message:', e);
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
        }
      });

      ws.on('close', () => {
        console.log('[WebSocket] Client disconnected');
        this.clients.delete(ws);
      });

      ws.on('error', (error) => {
        console.error('[WebSocket] Error:', error);
        this.clients.delete(ws);
      });
    });
  }

  private setupDataBroadcasting(): void {
    iotSimulator.subscribe((data) => {
      this.broadcast(JSON.stringify(data));
    });
  }

  private sendInitialState(ws: WebSocket): void {
    ws.send(
      JSON.stringify({
        type: 'initialState',
        payload: {
          devices: iotSimulator.getDevices(),
          sensors: iotSimulator.getSensors(),
          deviceData: iotSimulator.getAllDeviceData(),
          sensorData: iotSimulator.getAllSensorData(),
          alerts: iotSimulator.getAlerts(),
          statistics: iotSimulator.getStatistics(),
        },
      })
    );
  }

  private handleClientMessage(ws: WebSocket, message: any): void {
    switch (message.type) {
      case 'control':
        this.handleControlCommand(ws, message.payload as ControlCommand);
        break;
      case 'acknowledgeAlert':
        this.handleAcknowledgeAlert(ws, message.payload.alertId);
        break;
      case 'getStatistics':
        ws.send(
          JSON.stringify({
            type: 'statistics',
            payload: iotSimulator.getStatistics(),
          })
        );
        break;
      case 'getAlerts':
        ws.send(
          JSON.stringify({
            type: 'alerts',
            payload: iotSimulator.getAlerts(message.payload?.includeAcknowledged),
          })
        );
        break;
      case 'setCrowdDensity':
        this.handleSetCrowdDensity(ws, message.payload.density);
        break;
      case 'getHistory':
        ws.send(
          JSON.stringify({
            type: 'history',
            payload: iotSimulator.getHistory(),
          })
        );
        break;
      case 'getDeviceHistory':
        ws.send(
          JSON.stringify({
            type: 'deviceHistory',
            payload: {
              deviceId: message.payload.deviceId,
              data: iotSimulator.getDeviceHistory(message.payload.deviceId),
            },
          })
        );
        break;
      default:
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  }

  private handleControlCommand(ws: WebSocket, command: ControlCommand): void {
    const { action, deviceId, parameter, value } = command;
    const success = iotSimulator.controlDevice(deviceId, action, parameter, value);

    ws.send(
      JSON.stringify({
        type: 'controlResponse',
        payload: {
          success,
          command,
          device: success ? iotSimulator.getDeviceData(deviceId) : null,
        },
      })
    );

    if (success) {
      this.broadcast(
        JSON.stringify({
          type: 'statistics',
          payload: iotSimulator.getStatistics(),
        })
      );
    }
  }

  private handleAcknowledgeAlert(ws: WebSocket, alertId: string): void {
    const success = iotSimulator.acknowledgeAlert(alertId);

    ws.send(
      JSON.stringify({
        type: 'acknowledgeResponse',
        payload: { success, alertId },
      })
    );

    if (success) {
      this.broadcast(
        JSON.stringify({
          type: 'alerts',
          payload: iotSimulator.getAlerts(),
        })
      );
      this.broadcast(
        JSON.stringify({
          type: 'statistics',
          payload: iotSimulator.getStatistics(),
        })
      );
    }
  }

  private handleSetCrowdDensity(ws: WebSocket, density: number): void {
    if (typeof density !== 'number' || density < 0 || density > 100) {
      ws.send(
        JSON.stringify({
          type: 'error',
          message: 'Invalid crowd density value (0-100)',
        })
      );
      return;
    }

    iotSimulator.setCrowdDensity(density);

    this.broadcast(
      JSON.stringify({
        type: 'crowdDensity',
        payload: density,
      })
    );

    this.broadcast(
      JSON.stringify({
        type: 'statistics',
        payload: iotSimulator.getStatistics(),
      })
    );

    ws.send(
      JSON.stringify({
        type: 'setCrowdDensityResponse',
        payload: { success: true, density },
      })
    );
  }

  private broadcast(data: string): void {
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(data);
      }
    });
  }

  public start(): void {
    iotSimulator.start();
    setInterval(() => {
      this.broadcast(
        JSON.stringify({
          type: 'statistics',
          payload: iotSimulator.getStatistics(),
        })
      );
    }, 5000);
    console.log('[WebSocket] Server started');
  }

  public stop(): void {
    iotSimulator.stop();
    this.wss.close();
    console.log('[WebSocket] Server stopped');
  }
}
