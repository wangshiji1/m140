import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Box, Info } from 'lucide-react';
import { ThreeScene } from '@/components/three/ThreeScene';
import { AlertBar } from '@/components/ui/AlertBar';
import { DevicePanel } from '@/components/ui/DevicePanel';
import { ControlPanel } from '@/components/ui/ControlPanel';
import { Dashboard } from '@/components/ui/Dashboard';
import { CrowdControl } from '@/components/ui/CrowdControl';
import { HistoryChart } from '@/components/ui/HistoryChart';
import { PatrolPanel } from '@/components/ui/PatrolPanel';
import { useWebSocket } from '@/hooks/useWebSocket';
import { useDigitalTwinStore } from '@/store/useDigitalTwinStore';

export default function Home() {
  useWebSocket();
  const [showIntro, setShowIntro] = useState(true);
  const statistics = useDigitalTwinStore((state) => state.statistics);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowIntro(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#050a10]">
      <AnimatePresence>
        {showIntro && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-[#050a10]"
          >
            <div className="text-center">
              <motion.div
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ duration: 0.8, type: 'spring' }}
                className="mb-6"
              >
                <div className="relative inline-block">
                  <Box className="h-20 w-20 text-cyan-400" strokeWidth={1.5} />
                  <div className="absolute inset-0 animate-ping">
                    <Box className="h-20 w-20 text-cyan-400/30" strokeWidth={1.5} />
                  </div>
                </div>
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="mb-2 bg-gradient-to-r from-cyan-400 via-blue-500 to-violet-500 bg-clip-text text-4xl font-bold text-transparent"
                style={{ fontFamily: "'Orbitron', sans-serif" }}
              >
                数字孪生平台
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-white/60"
              >
                展馆一体化可视化运维系统
              </motion.p>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
                className="mt-8 flex items-center justify-center gap-2 text-xs text-white/40"
              >
                <div className="h-1 w-1 animate-pulse rounded-full bg-cyan-400" />
                <span>正在加载 3D 场景...</span>
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: showIntro ? 0 : 1 }}
        transition={{ duration: 0.5 }}
        className="absolute inset-0"
      >
        <ThreeScene />
      </motion.div>

      <AnimatePresence>
        {!showIntro && (
          <>
            <motion.div
              initial={{ y: -50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
            >
              <AlertBar />
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.3 }}
            >
              <ControlPanel />
            </motion.div>

            <PatrolPanel />

            <CrowdControl />

            <HistoryChart />

            <DevicePanel />

            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.4 }}
            >
              <Dashboard />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {!showIntro && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="fixed left-4 top-20 z-10"
          >
            <div className="rounded-xl border border-white/10 bg-slate-900/80 p-4 backdrop-blur-xl">
              <div className="flex items-center gap-2 mb-3">
                <Box className="h-5 w-5 text-cyan-400" />
                <span className="font-semibold text-white" style={{ fontFamily: "'Orbitron', sans-serif" }}>
                  数字孪生展馆
                </span>
              </div>
              <div className="space-y-1 text-xs text-white/50">
                <p>实时设备数: {statistics?.totalDevices || 0}</p>
                <p>在线率: {statistics ? Math.round((statistics.onlineDevices / statistics.totalDevices) * 100) : 0}%</p>
                <p className="flex items-center gap-1">
                  <Info className="h-3 w-3" />
                  点击设备查看详情
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!showIntro && (
        <div className="fixed right-4 bottom-28 z-20 flex flex-col gap-2 text-xs text-white/30">
          <span>WASD + 鼠标 自由漫游</span>
          <span>滚轮缩放 · 拖拽旋转视角</span>
        </div>
      )}
    </div>
  );
}
