import { useRef, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LineChart, X, Zap, Thermometer, Droplets, Users, AlertTriangle, BarChart3 } from 'lucide-react';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import type { HistoryDataPoint } from '../../../shared/types';

type ChartMetric = 'power' | 'temp' | 'humidity' | 'air' | 'crowd' | 'faults';

const METRIC_CONFIG: Record<ChartMetric, { label: string; color: string; icon: any; key: keyof HistoryDataPoint }> = {
  power: { label: '总能耗 (W)', color: '#facc15', icon: Zap, key: 'totalPower' },
  temp: { label: '平均温度 (℃)', color: '#f97316', icon: Thermometer, key: 'avgTemp' },
  humidity: { label: '平均湿度 (%)', color: '#38bdf8', icon: Droplets, key: 'avgHumidity' },
  air: { label: '空气质量 (AQI)', color: '#a855f7', icon: BarChart3, key: 'avgAirQuality' },
  crowd: { label: '人流密度 (%)', color: '#22c55e', icon: Users, key: 'crowdDensity' },
  faults: { label: '故障设备数', color: '#ef4444', icon: AlertTriangle, key: 'faultDevices' },
};

function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}:${d.getSeconds().toString().padStart(2, '0')}`;
}

export function HistoryChart() {
  const history = useDigitalTwinStore((state) => state.history);
  const showHistoryPanel = useDigitalTwinStore((state) => state.showHistoryPanel);
  const setShowHistoryPanel = useDigitalTwinStore((state) => state.setShowHistoryPanel);
  const { requestHistory } = useWebSocket();

  const [activeMetric, setActiveMetric] = useState<ChartMetric>('power');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const displayData = useMemo(() => {
    return history.slice(-60);
  }, [history]);

  useEffect(() => {
    if (showHistoryPanel && history.length === 0) {
      requestHistory();
    }
  }, [showHistoryPanel, history.length, requestHistory]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || displayData.length < 2) return;

    const ctx = canvas.getContext('2d')!;
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;

    ctx.clearRect(0, 0, width, height);

    const config = METRIC_CONFIG[activeMetric];
    const values = displayData.map(d => d[config.key] as number);
    const minVal = Math.min(...values) * 0.95;
    const maxVal = Math.max(...values) * 1.05;
    const range = maxVal - minVal || 1;

    const padding = { top: 20, right: 20, bottom: 30, left: 60 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (chartHeight * i) / 4;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();

      const val = maxVal - (range * i) / 4;
      ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.font = '10px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(val.toFixed(activeMetric === 'faults' ? 0 : 1), padding.left - 8, y + 4);
    }

    const gradient = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
    gradient.addColorStop(0, config.color + '60');
    gradient.addColorStop(1, config.color + '05');

    ctx.beginPath();
    displayData.forEach((d, i) => {
      const x = padding.left + (i / (displayData.length - 1)) * chartWidth;
      const y = padding.top + chartHeight - (((d[config.key] as number) - minVal) / range) * chartHeight;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(width - padding.right, height - padding.bottom);
    ctx.lineTo(padding.left, height - padding.bottom);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    ctx.beginPath();
    ctx.strokeStyle = config.color;
    ctx.lineWidth = 2;
    displayData.forEach((d, i) => {
      const x = padding.left + (i / (displayData.length - 1)) * chartWidth;
      const y = padding.top + chartHeight - (((d[config.key] as number) - minVal) / range) * chartHeight;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.stroke();

    if (hoveredIndex !== null && displayData[hoveredIndex]) {
      const i = hoveredIndex;
      const x = padding.left + (i / (displayData.length - 1)) * chartWidth;
      const y = padding.top + chartHeight - (((displayData[i][config.key] as number) - minVal) / range) * chartHeight;

      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = config.color;
      ctx.fill();
      ctx.strokeStyle = '#0f1722';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, padding.top);
      ctx.lineTo(x, height - padding.bottom);
      ctx.strokeStyle = config.color + '80';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    const labelStep = Math.ceil(displayData.length / 5);
    displayData.forEach((d, i) => {
      if (i % labelStep === 0 || i === displayData.length - 1) {
        const x = padding.left + (i / (displayData.length - 1)) * chartWidth;
        ctx.fillText(formatTime(d.timestamp), x, height - padding.bottom + 16);
      }
    });

  }, [displayData, activeMetric, hoveredIndex]);

  const handleCanvasHover = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || displayData.length < 2) return;

    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const dpr = window.devicePixelRatio || 1;
    const paddingLeft = 60 * dpr;
    const chartWidth = (canvas.width - paddingLeft - 20 * dpr);

    const ratio = (x - paddingLeft) / chartWidth;
    if (ratio < 0 || ratio > 1) {
      setHoveredIndex(null);
      return;
    }

    const index = Math.round(ratio * (displayData.length - 1));
    setHoveredIndex(Math.max(0, Math.min(displayData.length - 1, index)));
  };

  const config = METRIC_CONFIG[activeMetric];
  const Icon = config.icon;

  if (!showHistoryPanel) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 400, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 400, opacity: 0 }}
        className="absolute bottom-24 left-4 right-[420px] min-w-[500px] bg-slate-900/95 backdrop-blur-md rounded-xl border border-slate-700/50 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-700/50 bg-gradient-to-r from-emerald-600/20 to-teal-600/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/20 rounded-lg">
              <LineChart size={20} className="text-emerald-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-sm">历史运行曲线</h3>
              <p className="text-slate-400 text-xs">
                最近 {displayData.length} 个数据点 · {activeMetric ? config.label : ''}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowHistoryPanel(false)}
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <X size={16} className="text-slate-400" />
          </button>
        </div>

        <div className="flex gap-1 p-3 border-b border-slate-700/30">
          {(Object.keys(METRIC_CONFIG) as ChartMetric[]).map((metric) => {
            const m = METRIC_CONFIG[metric];
            const MetricIcon = m.icon;
            return (
              <button
                key={metric}
                onClick={() => setActiveMetric(metric)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeMetric === metric
                    ? 'bg-slate-700 text-white'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-300'
                }`}
                style={activeMetric === metric ? { borderLeft: `3px solid ${m.color}` } : {}}
              >
                <MetricIcon size={12} style={{ color: m.color }} />
                <span>{m.label.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>

        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Icon size={16} style={{ color: config.color }} />
              <span className="text-sm font-medium text-slate-300">{config.label}</span>
            </div>
            {hoveredIndex !== null && displayData[hoveredIndex] && (
              <div className="flex items-center gap-4 text-xs">
                <span className="text-slate-400">
                  {formatTime(displayData[hoveredIndex].timestamp)}
                </span>
                <span className="font-bold text-lg" style={{ color: config.color }}>
                  {(displayData[hoveredIndex][config.key] as number).toFixed(activeMetric === 'faults' ? 0 : 1)}
                </span>
              </div>
            )}
          </div>

          <div className="relative">
            <canvas
              ref={canvasRef}
              width={800}
              height={200}
              className="w-full h-[200px]"
              style={{ imageRendering: 'auto' }}
              onMouseMove={handleCanvasHover}
              onMouseLeave={() => setHoveredIndex(null)}
            />

            {displayData.length < 2 && (
              <div className="absolute inset-0 flex items-center justify-center text-slate-500 text-sm">
                数据收集中...
              </div>
            )}
          </div>

          <div className="grid grid-cols-6 gap-2 mt-4 pt-4 border-t border-slate-700/30">
            {(Object.keys(METRIC_CONFIG) as ChartMetric[]).map((metric) => {
              const m = METRIC_CONFIG[metric];
              const vals = displayData.map(d => d[m.key] as number);
              const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
              const max = vals.length ? Math.max(...vals) : 0;
              const MetricIcon = m.icon;

              return (
                <div key={metric} className="text-center p-2 bg-slate-800/30 rounded-lg">
                  <MetricIcon size={14} className="mx-auto mb-1" style={{ color: m.color }} />
                  <div className="text-[10px] text-slate-500 mb-1">{m.label.split(' ')[0]}</div>
                  <div className="text-[11px] font-bold" style={{ color: m.color }}>
                    {avg.toFixed(metric === 'faults' ? 0 : 1)}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    最高 {max.toFixed(metric === 'faults' ? 0 : 1)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
