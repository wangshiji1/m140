import { motion, AnimatePresence } from 'framer-motion';
import {
  Lightbulb,
  Thermometer,
  Wind,
  Volume2,
  Camera,
  Map,
  Eye,
  User,
  Home,
  Maximize2,
  RotateCcw,
  Layers,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';
import type { DeviceType, CloudMapMode } from '../../../shared/types';

const deviceTypeFilters: { type: DeviceType | 'all'; label: string; icon: any; color: string }[] = [
  { type: 'all', label: '全部', icon: Layers, color: '#1890ff' },
  { type: 'light', label: '灯光', icon: Lightbulb, color: '#faad14' },
  { type: 'ac', label: '空调', icon: Thermometer, color: '#1890ff' },
  { type: 'ventilation', label: '新风', icon: Wind, color: '#13c2c2' },
  { type: 'audio', label: '音响', icon: Volume2, color: '#722ed1' },
  { type: 'security', label: '安防', icon: Camera, color: '#eb2f96' },
];

const cloudMapModes: { mode: CloudMapMode; label: string; icon: any; color: string }[] = [
  { mode: 'none', label: '无云图', icon: Eye, color: '#6b7280' },
  { mode: 'temperature', label: '温度云图', icon: Thermometer, color: '#ff4d4f' },
  { mode: 'humidity', label: '湿度云图', icon: Wind, color: '#1890ff' },
  { mode: 'power', label: '能耗云图', icon: Layers, color: '#faad14' },
  { mode: 'airQuality', label: '空气质量', icon: Wind, color: '#52c41a' },
];

const presetViews = [
  { label: '全景', position: [0, 15, 25], target: [0, 1.5, 0] },
  { label: '东侧', position: [20, 8, 0], target: [0, 1.5, 0] },
  { label: '西侧', position: [-20, 8, 0], target: [0, 1.5, 0] },
  { label: '南侧', position: [0, 8, -20], target: [0, 1.5, 0] },
  { label: '北侧', position: [0, 8, 20], target: [0, 1.5, 0] },
  { label: '俯视', position: [0, 30, 0.1], target: [0, 0, 0] },
];

export function ControlPanel() {
  const deviceFilter = useDigitalTwinStore((state) => state.deviceFilter);
  const setDeviceFilter = useDigitalTwinStore((state) => state.setDeviceFilter);
  const cloudMapMode = useDigitalTwinStore((state) => state.cloudMapMode);
  const setCloudMapMode = useDigitalTwinStore((state) => state.setCloudMapMode);
  const isFirstPerson = useDigitalTwinStore((state) => state.isFirstPerson);
  const setIsFirstPerson = useDigitalTwinStore((state) => state.setIsFirstPerson);
  const setSelectedDeviceId = useDigitalTwinStore((state) => state.setSelectedDeviceId);
  const isConnected = useDigitalTwinStore((state) => state.isConnected);
  const devices = useDigitalTwinStore((state) => state.devices);
  const deviceDataMap = useDigitalTwinStore((state) => state.deviceDataMap);

  const deviceCounts = deviceTypeFilters.map((filter) => ({
    ...filter,
    count: filter.type === 'all'
      ? devices.length
      : devices.filter(d => d.type === filter.type).length,
    online: filter.type === 'all'
      ? devices.filter(d => d.status === 'on').length
      : devices.filter(d => d.type === filter.type && d.status === 'on').length,
    fault: filter.type === 'all'
      ? devices.filter(d => d.status === 'fault').length
      : devices.filter(d => d.type === filter.type && d.status === 'fault').length,
  }));

  const handleFirstPersonToggle = () => {
    setIsFirstPerson(!isFirstPerson);
  };

  return (
    <div className="fixed right-4 top-20 bottom-20 z-30 flex flex-col gap-4">
      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="w-64 rounded-xl border border-white/10 bg-slate-900/90 backdrop-blur-2xl shadow-2xl"
      >
        <div className="border-b border-white/10 p-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-white">设备筛选</h3>
            <div className="flex items-center gap-1 text-xs">
              {isConnected ? (
                <>
                  <Wifi className="h-3 w-3 text-emerald-400" />
                  <span className="text-emerald-400">已连接</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3 text-red-400" />
                  <span className="text-red-400">连接中</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="p-3">
          <div className="space-y-1">
            {deviceCounts.map((filter) => {
              const Icon = filter.icon;
              const isActive = deviceFilter === filter.type;
              return (
                <motion.button
                  key={filter.type}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setDeviceFilter(filter.type)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 transition-all ${
                    isActive
                      ? 'bg-white/10 border border-white/20'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      className="h-4 w-4"
                      style={{ color: filter.color }}
                    />
                    <span className="text-sm text-white/80">{filter.label}</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    {filter.fault > 0 && (
                      <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-red-400">
                        {filter.fault}
                      </span>
                    )}
                    <span className="text-white/40">
                      {filter.online}/{filter.count}
                    </span>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="w-64 rounded-xl border border-white/10 bg-slate-900/90 backdrop-blur-2xl shadow-2xl"
      >
        <div className="border-b border-white/10 p-4">
          <h3 className="flex items-center gap-2 font-semibold text-white">
            <Map className="h-4 w-4 text-cyan-400" />
            环境云图
          </h3>
        </div>

        <div className="p-3">
          <div className="space-y-1">
            {cloudMapModes.map((mode) => {
              const Icon = mode.icon;
              const isActive = cloudMapMode === mode.mode;
              return (
                <motion.button
                  key={mode.mode}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCloudMapMode(mode.mode)}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 transition-all ${
                    isActive
                      ? 'bg-white/10 border border-white/20'
                      : 'hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <Icon
                    className="h-4 w-4"
                    style={{ color: mode.color }}
                  />
                  <span className="text-sm text-white/80">{mode.label}</span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="w-64 rounded-xl border border-white/10 bg-slate-900/90 backdrop-blur-2xl shadow-2xl"
      >
        <div className="border-b border-white/10 p-4">
          <h3 className="flex items-center gap-2 font-semibold text-white">
            <Maximize2 className="h-4 w-4 text-violet-400" />
            视角预设
          </h3>
        </div>

        <div className="p-3">
          <div className="grid grid-cols-3 gap-2">
            {presetViews.map((view, i) => (
              <motion.button
                key={i}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  setIsFirstPerson(false);
                  setSelectedDeviceId(null);
                }}
                className="flex flex-col items-center gap-1 rounded-lg border border-transparent bg-white/5 px-2 py-3 text-xs text-white/60 hover:border-white/20 hover:bg-white/10 transition-all"
              >
                <Home className="h-4 w-4" />
                {view.label}
              </motion.button>
            ))}
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="w-64 rounded-xl border border-white/10 bg-slate-900/90 backdrop-blur-2xl shadow-2xl"
      >
        <div className="p-4">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleFirstPersonToggle}
            className={`flex w-full items-center justify-center gap-2 rounded-lg px-4 py-3 font-medium transition-all ${
              isFirstPerson
                ? 'bg-violet-500 text-white'
                : 'bg-white/5 text-white/80 hover:bg-white/10 border border-white/10'
            }`}
          >
            {isFirstPerson ? (
              <RotateCcw className="h-4 w-4" />
            ) : (
              <User className="h-4 w-4" />
            )}
            {isFirstPerson ? '退出漫游' : '第一人称漫游'}
          </motion.button>

          <AnimatePresence>
            {isFirstPerson && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-white/60">
                  <p className="mb-2 font-medium text-white/80">操作说明</p>
                  <ul className="space-y-1">
                    <li>• W / ↑ 向前移动</li>
                    <li>• S / ↓ 向后移动</li>
                    <li>• A / ← 向左移动</li>
                    <li>• D / → 向右移动</li>
                    <li>• 鼠标 控制视角</li>
                    <li>• 空格 跳跃</li>
                    <li>• ESC 退出漫游</li>
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
