import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, Square, Navigation, Clock, Eye, X, MapPin, FastForward, Rewind, Users, LineChart } from 'lucide-react';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';

export function PatrolPanel() {
  const patrolState = useDigitalTwinStore((state) => state.patrolState);
  const waypoints = useDigitalTwinStore((state) => state.patrolWaypoints);
  const { isRunning, isPaused, currentWaypointIndex, progress, speed } = patrolState;
  const startPatrol = useDigitalTwinStore((state) => state.startPatrol);
  const pausePatrol = useDigitalTwinStore((state) => state.pausePatrol);
  const stopPatrol = useDigitalTwinStore((state) => state.stopPatrol);
  const setPatrolSpeed = useDigitalTwinStore((state) => state.setPatrolSpeed);
  const setShowCrowdControl = useDigitalTwinStore((state) => state.setShowCrowdControl);
  const setShowHistoryPanel = useDigitalTwinStore((state) => state.setShowHistoryPanel);
  const showCrowdControl = useDigitalTwinStore((state) => state.showCrowdControl);
  const showHistoryPanel = useDigitalTwinStore((state) => state.showHistoryPanel);
  const [showPanel, setShowPanel] = useState(false);

  const currentWp = waypoints[currentWaypointIndex];
  const nextWp = waypoints[(currentWaypointIndex + 1) % waypoints.length];

  const totalProgress = (currentWaypointIndex + progress) / waypoints.length;

  return (
    <>
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20">
        <AnimatePresence>
          {isRunning && (
            <motion.div
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              className="bg-slate-900/95 backdrop-blur-md rounded-xl border border-blue-500/30 shadow-2xl px-4 py-3 min-w-[400px]"
            >
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <Navigation size={14} className="text-blue-400 animate-pulse" />
                    <span className="text-blue-400 text-xs font-medium">
                      自动巡检中
                    </span>
                    <span className="ml-auto text-slate-400 text-xs">
                      {currentWaypointIndex + 1} / {waypoints.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => isPaused ? startPatrol() : pausePatrol()}
                      className="p-2 rounded-lg bg-blue-500/20 hover:bg-blue-500/30 transition-colors"
                    >
                      {isPaused ? <Play size={16} className="text-blue-400" /> : <Pause size={16} className="text-blue-400" />}
                    </button>
                    <button
                      onClick={stopPatrol}
                      className="p-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 transition-colors"
                    >
                      <Square size={16} className="text-red-400" />
                    </button>
                    <button
                      onClick={() => setShowPanel(!showPanel)}
                      className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-600/50 transition-colors"
                    >
                      <Eye size={16} className="text-slate-400" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-2">
                <MapPin size={12} className="text-cyan-400" />
                <span className="text-slate-300 text-xs">
                  前往: {nextWp?.name || '未知'}
                </span>
                <span className="ml-auto text-slate-500 text-[10px]">
                  来自: {currentWp?.name}
                </span>
              </div>

              <div className="relative h-1 bg-slate-700 rounded-full overflow-hidden mt-2">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400"
                  initial={{ width: '0%' }}
                  animate={{ width: `${totalProgress * 100}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <div className="relative h-1 bg-slate-700 rounded-full overflow-hidden mt-1">
                <motion.div
                  className="h-full bg-gradient-to-r from-emerald-400 to-emerald-500"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress * 100}%` }}
                  transition={{ duration: 0.5 }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                <span>段进度</span>
                <span>{Math.round(progress * 100)}%</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute top-24 left-4 z-20 flex gap-2">
        <div className="flex gap-2">
          <button
            onClick={() => {
              if (!isRunning) startPatrol();
            }}
            disabled={isRunning}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium transition-all ${
              isRunning
                ? 'bg-slate-700/50 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:from-blue-500 hover:to-cyan-500 shadow-lg shadow-blue-500/20'
            }`}
          >
            <Navigation size={16} />
            <span>{isRunning ? '巡检中...' : '开始巡检'}</span>
          </button>
          <button
            onClick={() => setShowCrowdControl(!showCrowdControl)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              showCrowdControl
                ? 'bg-blue-500/30 text-blue-300 border border-blue-500/30'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
            }`}
          >
            <Users size={14} />
            <span>人流控制</span>
          </button>
          <button
            onClick={() => setShowHistoryPanel(!showHistoryPanel)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
              showHistoryPanel
                ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/30'
                : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700/80'
            }`}
          >
            <LineChart size={14} />
            <span>历史曲线</span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showPanel && (
          <motion.div
            initial={{ x: -400, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -400, opacity: 0 }}
            className="absolute top-36 left-4 w-72 bg-slate-900/95 backdrop-blur-md rounded-xl border border-slate-700/50 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between p-3 border-b border-slate-700/50 bg-gradient-to-r from-blue-600/20 to-cyan-600/20">
              <div className="flex items-center gap-2">
                <Navigation size={16} className="text-blue-400" />
                <h3 className="text-white font-semibold text-sm">巡检路线</h3>
              </div>
              <button
                onClick={() => setShowPanel(false)}
                className="p-1 hover:bg-white/10 rounded transition-colors"
              >
                <X size={14} className="text-slate-400" />
              </button>
            </div>

            <div className="p-3 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">巡检速度</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setPatrolSpeed(speed - 0.5)}
                    className="p-1 rounded bg-slate-700/50 hover:bg-slate-600/50 transition-colors"
                  >
                    <Rewind size={12} className="text-slate-300" />
                  </button>
                  <span className="text-white font-medium w-8 text-center">{speed.toFixed(1)}x</span>
                  <button
                    onClick={() => setPatrolSpeed(speed + 0.5)}
                    className="p-1 rounded bg-slate-700/50 hover:bg-slate-600/50 transition-colors"
                  >
                    <FastForward size={12} className="text-slate-300" />
                  </button>
                </div>
              </div>

              <div className="space-y-1 max-h-[300px] overflow-y-auto">
                {waypoints.map((wp, idx) => (
                  <div
                    key={wp.id}
                    className={`flex items-center gap-2 p-2 rounded-lg text-xs transition-colors`}
                    style={{
                      backgroundColor: idx === currentWaypointIndex
                        ? 'rgba(59, 130, 246, 0.2)'
                        : idx < currentWaypointIndex
                        ? 'rgba(16, 185, 129, 0.1)'
                        : 'transparent'
                    }}
                  >
                    <div
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        idx === currentWaypointIndex
                          ? 'bg-blue-500 text-white animate-pulse'
                          : idx < currentWaypointIndex
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : 'bg-slate-700 text-slate-400'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <div className="flex-1">
                      <div
                        className={`font-medium ${
                          idx === currentWaypointIndex
                            ? 'text-blue-400'
                            : idx < currentWaypointIndex
                            ? 'text-emerald-400'
                            : 'text-slate-300'
                        }`}
                      >
                        {wp.name}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        停留 {wp.duration}s
                      </div>
                    </div>
                    {wp.deviceId && (
                      <MapPin size={12} className="text-slate-500" />
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-700/30">
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>总巡检点</span>
                  <span>{waypoints.length} 个</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>总时长</span>
                  <span>{Math.round(waypoints.reduce((sum, wp) => sum + wp.duration, 0))}s</span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>设备检查点</span>
                  <span>{waypoints.filter((w) => w.deviceId).length} 个</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
