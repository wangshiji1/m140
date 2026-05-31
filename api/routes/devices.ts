import { Router, type Request, type Response } from 'express';
import { iotSimulator } from '../services/IotDataSimulator.js';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const { type } = req.query;
  let devices = iotSimulator.getDevices();
  
  if (type) {
    devices = devices.filter(d => d.type === type);
  }
  
  res.json({
    success: true,
    data: devices,
  });
});

router.get('/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const device = iotSimulator.getDevices().find(d => d.id === id);
  const deviceData = iotSimulator.getDeviceData(id);
  
  if (!device) {
    return res.status(404).json({
      success: false,
      error: 'Device not found',
    });
  }
  
  res.json({
    success: true,
    data: {
      device,
      currentData: deviceData,
    },
  });
});

router.get('/:id/data', (req: Request, res: Response) => {
  const { id } = req.params;
  const deviceData = iotSimulator.getDeviceData(id);
  
  if (!deviceData) {
    return res.status(404).json({
      success: false,
      error: 'Device not found',
    });
  }
  
  res.json({
    success: true,
    data: deviceData,
  });
});

router.get('/:id/history', (req: Request, res: Response) => {
  const { id } = req.params;
  const deviceData = iotSimulator.getDeviceData(id);
  
  if (!deviceData) {
    return res.status(404).json({
      success: false,
      error: 'Device not found',
    });
  }
  
  const history = [];
  const now = Date.now();
  for (let i = 0; i < 24; i++) {
    history.push({
      timestamp: now - i * 3600000,
      power: deviceData.parameters.power + (Math.random() - 0.5) * 20,
      temperature: deviceData.parameters.temperature ? deviceData.parameters.temperature + (Math.random() - 0.5) * 2 : null,
    });
  }
  
  res.json({
    success: true,
    data: history,
  });
});

router.post('/:id/control', (req: Request, res: Response) => {
  const { id } = req.params;
  const { action, parameter, value } = req.body;
  
  const success = iotSimulator.controlDevice(id, action, parameter, value);
  
  if (!success) {
    return res.status(400).json({
      success: false,
      error: 'Control command failed',
    });
  }
  
  res.json({
    success: true,
    data: iotSimulator.getDeviceData(id),
  });
});

export default router;
