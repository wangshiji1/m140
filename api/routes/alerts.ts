import { Router, type Request, type Response } from 'express';
import { iotSimulator } from '../services/IotDataSimulator.js';

const router = Router();

router.get('/', (req: Request, res: Response) => {
  const { includeAcknowledged } = req.query;
  const alerts = iotSimulator.getAlerts(includeAcknowledged === 'true');
  
  res.json({
    success: true,
    data: alerts,
  });
});

router.put('/:id/acknowledge', (req: Request, res: Response) => {
  const { id } = req.params;
  const success = iotSimulator.acknowledgeAlert(id);
  
  if (!success) {
    return res.status(404).json({
      success: false,
      error: 'Alert not found',
    });
  }
  
  res.json({
    success: true,
    message: 'Alert acknowledged',
  });
});

export default router;
