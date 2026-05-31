import { motion } from 'framer-motion';
import { Zap, Thermometer, Droplets, Wind, Activity, Server, AlertTriangle, Users } from 'lucide-react';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';

function StatCard({
  icon: Icon,
  label,
  value,
  unit,
  color,
  trend,
  delay = 0,
}: {
  icon: any;
  label: string;
  value: number | string;
  unit?: string;
  color: string;
  trend?: number;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay, duration: 0.4 }}
      className="relative overflow-hidden rounded-xl border border-white/10 bg-slate-900/80 backdrop-blur-xl p-4"
    >
      <div
        className="absolute inset-0 opacity-10"
        style={{
          background: `radial-gradient(circle at 10% 20%, ${color}, transparent 60%)`,
        }}
      />
      <div className="relative">
        <div className="flex items-center justify-between mb-2">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${color}20` }}
          >
            <Icon className="h-4 w-4" style={{ color }} />
          </div>
          {trend !== undefined && (
            <span
              className={`text-xs ${trend >= 0 ? 'text-emerald-400' : 'text-red-400'}`}
            >
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-1">
          <span className="text-2xl font-bold text-white tabular-nums">
            {value}
          </span>
          {unit && <span className="text-sm text-white/40">{unit}</span>}
        </div>
        <p className="mt-1 text-xs text-white/50">{label}</p>
      </div>
    </motion.div>
  );
}

function HealthScore({ score }: { score: number }) {
  const circumference = 2 * Math.PI * 36;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 80 ? '#52c41a' : score >= 60 ? '#faad14' : '#ff4d4f';

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.5, duration: 0.4 }}
      className="relative overflow-hidden rounded-xl border border-white/10 bg-slate-900/80 backdrop-blur-xl p-4"
    >
      <div className="flex items-center gap-4">
        <div className="relative">
          <svg width="80" height="80" className="transform -rotate-90">
            <circle
              cx="40"
              cy="40"
              r="36"
              fill="none"
              stroke="rgba(255,255,255,0.1)"
              strokeWidth="6"
            />
            <motion.circle
              cx="40"
              cy="40"
              r="36"
              fill="none"
              stroke={color}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset: offset }}
              transition={{ duration: 1, ease: 'easeOut' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-xl font-bold text-white">{score}</span>
          </div>
        </div>
        <div>
          <p className="text-sm font-medium text-white">系统健康度</p>
          <p className="text-xs text-white/50 mt-1">综合设备运行状态</p>
          <div
            className="mt-2 inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs"
            style={{ backgroundColor: `${color}20`, color }}
          >
            <Activity className="h-3 w-3" />
            {score >= 80 ? '优秀' : score >= 60 ? '良好' : '警告'}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export function Dashboard() {
  const statistics = useDigitalTwinStore((state) => state.statistics);
  const alerts = useDigitalTwinStore((state) => state.alerts);
  const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged).length;

  if (!statistics) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30">
      <div className="mx-auto max-w-7xl px-4 pb-4">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
          <StatCard
            icon={Zap}
            label="总能耗"
            value={statistics.totalPower}
            unit="W"
            color="#faad14"
            trend={2.3}
            delay={0}
          />
          <StatCard
            icon={Server}
            label="在线设备"
            value={`${statistics.onlineDevices}/${statistics.totalDevices}`}
            color="#1890ff"
            delay={0.1}
          />
          <StatCard
            icon={AlertTriangle}
            label="故障设备"
            value={statistics.faultDevices}
            color="#ff4d4f"
            delay={0.2}
          />
          <StatCard
            icon={Users}
            label="人流密度"
            value={statistics.crowdDensity}
            unit="%"
            color={statistics.crowdDensity < 40 ? '#52c41a' : statistics.crowdDensity < 70 ? '#faad14' : '#ff4d4f'}
            delay={0.25}
          />
          <StatCard
            icon={Thermometer}
            label="平均温度"
            value={statistics.avgTemp}
            unit="°C"
            color="#ff7a45"
            delay={0.3}
          />
          <StatCard
            icon={Droplets}
            label="平均湿度"
            value={statistics.avgHumidity}
            unit="%"
            color="#36cfc9"
            delay={0.4}
          />
          <StatCard
            icon={Wind}
            label="空气质量"
            value={statistics.avgAirQuality}
            unit="AQI"
            color={statistics.avgAirQuality < 50 ? '#52c41a' : statistics.avgAirQuality < 100 ? '#faad14' : '#ff4d4f'}
            delay={0.45}
          />
          <HealthScore score={statistics.healthScore} />
        </div>

        {unacknowledgedAlerts > 0 && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mt-3 flex items-center gap-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 backdrop-blur-xl"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-red-400 animate-pulse" />
              <span className="text-sm font-medium text-red-400">
                存在 {unacknowledgedAlerts} 条未处理告警
              </span>
            </div>
            <div className="text-xs text-red-400/70">
              请及时查看并处理告警信息，确保设备正常运行
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
