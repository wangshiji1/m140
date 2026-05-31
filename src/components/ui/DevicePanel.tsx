import { motion, AnimatePresence } from 'framer-motion';
import { X, Power, Thermometer, Zap, Droplets, Gauge, Volume2, Settings, RefreshCw } from 'lucide-react';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import type { DeviceType } from '../../../shared/types';

const deviceTypeInfo: Record<DeviceType, { name: string; color: string; icon: string }> = {
  light: { name: '灯光设备', color: '#faad14', icon: '💡' },
  ac: { name: '空调设备', color: '#1890ff', icon: '❄️' },
  ventilation: { name: '新风设备', color: '#13c2c2', icon: '🌬️' },
  audio: { name: '音响设备', color: '#722ed1', icon: '🔊' },
  security: { name: '安防设备', color: '#eb2f96', icon: '📹' },
};

export function DevicePanel() {
  const selectedDeviceId = useDigitalTwinStore((state) => state.selectedDeviceId);
  const setSelectedDeviceId = useDigitalTwinStore((state) => state.setSelectedDeviceId);
  const devices = useDigitalTwinStore((state) => state.devices);
  const deviceDataMap = useDigitalTwinStore((state) => state.deviceDataMap);
  const { sendControlCommand } = useWebSocket();

  const selectedDevice = devices.find((d) => d.id === selectedDeviceId);
  const deviceData = selectedDeviceId ? deviceDataMap[selectedDeviceId] : null;

  const handleTogglePower = () => {
    if (!selectedDevice || !deviceData) return;
    const action = deviceData.parameters.status === 'on' ? 'turnOff' : 'turnOn';
    sendControlCommand({ action, deviceId: selectedDevice.id });
  };

  const handleParameterChange = (parameter: string, value: any) => {
    if (!selectedDevice) return;
    sendControlCommand({
      action: 'setParameter',
      deviceId: selectedDevice.id,
      parameter,
      value,
    });
  };

  if (!selectedDevice || !deviceData) return null;

  const typeInfo = deviceTypeInfo[selectedDevice.type];
  const isOn = deviceData.parameters.status === 'on';
  const isFault = deviceData.parameters.status === 'fault';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 400, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className="fixed right-0 top-0 bottom-0 z-50 w-96 border-l border-white/10 bg-slate-900/95 backdrop-blur-2xl"
      >
        <div className="flex h-full flex-col">
          <div
            className="flex items-center justify-between border-b border-white/10 p-4"
            style={{ backgroundColor: `${typeInfo.color}15` }}
          >
            <div className="flex items-center gap-3">
              <span className="text-3xl">{typeInfo.icon}</span>
              <div>
                <h2 className="font-semibold text-white">{selectedDevice.name}</h2>
                <p className="text-xs" style={{ color: typeInfo.color }}>{typeInfo.name}</p>
              </div>
            </div>
            <button
              onClick={() => setSelectedDeviceId(null)}
              className="rounded-lg p-2 hover:bg-white/10 transition-colors"
            >
              <X className="h-5 w-5 text-white/60" />
            </button>
          </div>

          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-3">
              <div
                className={`h-3 w-3 rounded-full ${
                  isFault ? 'bg-red-500 animate-pulse' : isOn ? 'bg-emerald-500' : 'bg-gray-500'
                }`}
              />
              <span className="text-sm text-white/80">
                {isFault ? '故障' : isOn ? '运行中' : '已关闭'}
              </span>
            </div>
            <button
              onClick={handleTogglePower}
              disabled={isFault}
              className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                isFault
                  ? 'cursor-not-allowed bg-gray-700 text-gray-400'
                  : isOn
                  ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
              }`}
            >
              <Power className="h-4 w-4" />
              {isOn ? '关闭' : '开启'}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            <h3 className="mb-3 text-sm font-medium text-white/60 flex items-center gap-2">
              <Gauge className="h-4 w-4" />
              实时参数
            </h3>

            <div className="space-y-4">
              <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-white/60">
                    <Zap className="h-4 w-4 text-yellow-500" />
                    实时功率
                  </div>
                  <span className="text-lg font-semibold text-white">
                    {deviceData.parameters.power} <span className="text-sm font-normal text-white/40">W</span>
                  </span>
                </div>
              </div>

              {deviceData.parameters.temperature !== undefined && (
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <Thermometer className="h-4 w-4 text-red-500" />
                      设备温度
                    </div>
                    <span className="text-lg font-semibold text-white">
                      {deviceData.parameters.temperature} <span className="text-sm font-normal text-white/40">°C</span>
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10">
                    <motion.div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 via-green-500 to-red-500"
                      initial={false}
                      animate={{ width: `${Math.min(100, (deviceData.parameters.temperature / 60) * 100)}%` }}
                      transition={{ duration: 0.5 }}
                    />
                  </div>
                </div>
              )}

              {deviceData.parameters.brightness !== undefined && (
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <span className="text-yellow-500">💡</span>
                      亮度
                    </div>
                    <span className="text-lg font-semibold text-white">
                      {deviceData.parameters.brightness} <span className="text-sm font-normal text-white/40">%</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={deviceData.parameters.brightness}
                    onChange={(e) => handleParameterChange('brightness', Number(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #faad14 0%, #faad14 ${deviceData.parameters.brightness}%, #333 ${deviceData.parameters.brightness}%, #333 100%)`
                    }}
                  />
                </div>
              )}

              {deviceData.parameters.volume !== undefined && (
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <Volume2 className="h-4 w-4 text-purple-500" />
                      音量
                    </div>
                    <span className="text-lg font-semibold text-white">
                      {deviceData.parameters.volume} <span className="text-sm font-normal text-white/40">%</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={deviceData.parameters.volume}
                    onChange={(e) => handleParameterChange('volume', Number(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #722ed1 0%, #722ed1 ${deviceData.parameters.volume}%, #333 ${deviceData.parameters.volume}%, #333 100%)`
                    }}
                  />
                </div>
              )}

              {deviceData.parameters.fanSpeed !== undefined && (
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <RefreshCw className="h-4 w-4 text-cyan-500" />
                      风速档位
                    </div>
                    <span className="text-lg font-semibold text-white">
                      {deviceData.parameters.fanSpeed} <span className="text-sm font-normal text-white/40">档</span>
                    </span>
                  </div>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((level) => {
                      const maxLevel = deviceData.parameters.fanSpeed === undefined ? 3 : 5;
                      if (level > maxLevel) return null;
                      return (
                        <button
                          key={level}
                          onClick={() => handleParameterChange('fanSpeed', level)}
                          className={`flex-1 rounded-md py-2 text-sm font-medium transition-colors ${
                            deviceData.parameters.fanSpeed === level
                              ? 'bg-cyan-500 text-white'
                              : 'bg-white/5 text-white/60 hover:bg-white/10'
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {deviceData.parameters.targetTemp !== undefined && (
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <Settings className="h-4 w-4 text-blue-500" />
                      目标温度
                    </div>
                    <span className="text-lg font-semibold text-white">
                      {deviceData.parameters.targetTemp} <span className="text-sm font-normal text-white/40">°C</span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min="18"
                    max="30"
                    value={deviceData.parameters.targetTemp}
                    onChange={(e) => handleParameterChange('targetTemp', Number(e.target.value))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #1890ff 0%, #1890ff ${((deviceData.parameters.targetTemp - 18) / 12) * 100}%, #333 ${((deviceData.parameters.targetTemp - 18) / 12) * 100}%, #333 100%)`
                    }}
                  />
                </div>
              )}

              {deviceData.parameters.humidity !== undefined && (
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2 text-sm text-white/60">
                      <Droplets className="h-4 w-4 text-blue-500" />
                      湿度
                    </div>
                    <span className="text-lg font-semibold text-white">
                      {deviceData.parameters.humidity} <span className="text-sm font-normal text-white/40">%</span>
                    </span>
                  </div>
                </div>
              )}

              {deviceData.parameters.mode !== undefined && (
                <div className="rounded-lg border border-white/10 bg-white/5 p-3">
                  <div className="flex items-center gap-2 text-sm text-white/60 mb-3">
                    <Settings className="h-4 w-4 text-blue-500" />
                    运行模式
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { key: 'cool', label: '制冷', icon: '❄️' },
                      { key: 'heat', label: '制热', icon: '🔥' },
                      { key: 'auto', label: '自动', icon: '🔄' },
                      { key: 'fan', label: '送风', icon: '💨' },
                    ].map((mode) => (
                      <button
                        key={mode.key}
                        onClick={() => handleParameterChange('mode', mode.key)}
                        className={`flex flex-col items-center gap-1 rounded-md py-2 transition-colors ${
                          deviceData.parameters.mode === mode.key
                            ? 'bg-blue-500 text-white'
                            : 'bg-white/5 text-white/60 hover:bg-white/10'
                        }`}
                      >
                        <span className="text-lg">{mode.icon}</span>
                        <span className="text-xs">{mode.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <h3 className="mb-3 mt-6 text-sm font-medium text-white/60">设备信息</h3>
            <div className="rounded-lg border border-white/10 bg-white/5 p-4">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-white/40">设备 ID</span>
                  <span className="text-white/80 font-mono">{selectedDevice.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">设备类型</span>
                  <span style={{ color: typeInfo.color }}>{typeInfo.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">所在位置</span>
                  <span className="text-white/80 font-mono text-xs">
                    [{selectedDevice.position.map(v => v.toFixed(1)).join(', ')}]
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/40">最后更新</span>
                  <span className="text-white/80">
                    {new Date(deviceData.timestamp).toLocaleTimeString('zh-CN')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
