import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Thermometer, Zap, Wind, X } from 'lucide-react';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';
import { useWebSocket } from '../../hooks/useWebSocket';

export function CrowdControl() {
  const crowdDensity = useDigitalTwinStore((state) => state.crowdDensity);
  const statistics = useDigitalTwinStore((state) => state.statistics);
  const showCrowdControl = useDigitalTwinStore((state) => state.showCrowdControl);
  const setShowCrowdControl = useDigitalTwinStore((state) => state.setShowCrowdControl);
  const { setCrowdDensity } = useWebSocket();

  const [localDensity, setLocalDensity] = useState(crowdDensity);
  const [isDragging, setIsDragging] = useState(false);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    setLocalDensity(value);
    setIsDragging(true);
  };

  const handleSliderRelease = () => {
    setIsDragging(false);
    setCrowdDensity(localDensity);
  };

  const presets = [
    { label: '空闲', value: 10 },
    { label: '正常', value: 30 },
    { label: '繁忙', value: 60 },
    { label: '高峰', value: 90 },
  ];

  const getDensityLabel = (density: number) => {
    if (density < 20) return { text: '低人流', color: 'text-emerald-400' };
    if (density < 40) return { text: '正常', color: 'text-blue-400' };
    if (density < 70) return { text: '较高', color: 'text-yellow-400' };
    return { text: '高峰', color: 'text-red-400' };
  };

  const densityInfo = getDensityLabel(crowdDensity);

  if (!showCrowdControl) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 400, opacity: 0 }}
        className="absolute top-20 right-4 w-80 bg-slate-900/95 backdrop-blur-md rounded-xl border border-slate-700/50 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-700/50 bg-gradient-to-r from-blue-600/20 to-cyan-600/20">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Users size={20} className="text-blue-400" />
            </div>
            <div>
              <h3 className="text-white font-semibold text-sm">人流密度控制</h3>
              <p className={`text-xs ${densityInfo.color} font-medium`}>
                当前状态：{densityInfo.text}
              </p>
            </div>
          </div>
          <button
            onClick={() => setShowCrowdControl(false)}
            className="p-1 hover:bg-white/10 rounded transition-colors"
          >
            <X size={16} className="text-slate-400" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <div className="text-center py-2">
            <div className="text-5xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
              {isDragging ? localDensity : crowdDensity}%
            </div>
            <div className="text-slate-400 text-sm mt-1">展厅人流密度</div>
          </div>

          <div className="space-y-2">
            <input
              type="range"
              min="0"
              max="100"
              value={isDragging ? localDensity : crowdDensity}
              onChange={handleSliderChange}
              onMouseUp={handleSliderRelease}
              onTouchEnd={handleSliderRelease}
              className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
            />
            <div className="flex justify-between text-xs text-slate-500 px-1">
              <span>0</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span>100</span>
            </div>
          </div>

          <div className="flex gap-2">
            {presets.map((preset) => (
              <button
                key={preset.value}
                onClick={() => {
                  setLocalDensity(preset.value);
                  setCrowdDensity(preset.value);
                }}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all ${
                  crowdDensity === preset.value
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/50'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="p-3 bg-slate-800/50 rounded-lg space-y-2">
            <div className="text-xs text-slate-400 font-medium mb-2">人流影响分析</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center gap-2">
                <Zap size={14} className="text-yellow-400" />
                <span className="text-slate-300">能耗</span>
                <span className="ml-auto text-yellow-400 font-medium">
                  {crowdDensity < 40 ? '↓' : crowdDensity < 70 ? '→' : '↑↑'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Thermometer size={14} className="text-orange-400" />
                <span className="text-slate-300">温度</span>
                <span className="ml-auto text-orange-400 font-medium">
                  {crowdDensity < 40 ? '↓' : crowdDensity < 70 ? '→' : '↑'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Wind size={14} className="text-cyan-400" />
                <span className="text-slate-300">新风量</span>
                <span className="ml-auto text-cyan-400 font-medium">
                  {crowdDensity < 40 ? '↓' : crowdDensity < 70 ? '→' : '↑↑'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Users size={14} className="text-purple-400" />
                <span className="text-slate-300">空气质量</span>
                <span className="ml-auto text-purple-400 font-medium">
                  {crowdDensity < 40 ? '↑' : crowdDensity < 70 ? '→' : '↓'}
                </span>
              </div>
            </div>
          </div>

          {statistics && (
            <div className="pt-2 border-t border-slate-700/50">
              <div className="text-xs text-slate-400 mb-2">实时数据</div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2 bg-slate-800/30 rounded-lg">
                  <div className="text-lg font-bold text-yellow-400">
                    {Math.round(statistics.totalPower)}
                  </div>
                  <div className="text-[10px] text-slate-500">W 总功率</div>
                </div>
                <div className="p-2 bg-slate-800/30 rounded-lg">
                  <div className="text-lg font-bold text-orange-400">
                    {statistics.avgTemp.toFixed(1)}
                  </div>
                  <div className="text-[10px] text-slate-500">℃ 平均温度</div>
                </div>
                <div className="p-2 bg-slate-800/30 rounded-lg">
                  <div className="text-lg font-bold text-purple-400">
                    {statistics.avgAirQuality}
                  </div>
                  <div className="text-[10px] text-slate-500">AQI 空气</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
