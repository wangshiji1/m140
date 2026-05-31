import { Router } from 'express';
import { iotSimulator } from '../services/IotDataSimulator.js';

const router = Router();

router.get('/crowd', (req, res) => {
  res.json({
    success: true,
    data: {
      crowdDensity: iotSimulator.getCrowdDensity(),
    },
  });
});

router.post('/crowd', (req, res) => {
  const { density } = req.body;
  if (density === undefined || typeof density !== 'number') {
    return res.status(400).json({
      success: false,
      message: 'Invalid density value',
    });
  }

  iotSimulator.setCrowdDensity(density);

  res.json({
    success: true,
    data: {
      crowdDensity: iotSimulator.getCrowdDensity(),
    },
  });
});

router.get('/history', (req, res) => {
  const history = iotSimulator.getHistory();
  res.json({
    success: true,
    data: history,
  });
});

router.get('/history/:deviceId', (req, res) => {
  const { deviceId } = req.params;
  const history = iotSimulator.getDeviceHistory(deviceId);

  if (!history || history.length === 0) {
    return res.status(404).json({
      success: false,
      message: 'Device history not found',
    });
  }

  res.json({
    success: true,
    data: history,
  });
});

export default router;
