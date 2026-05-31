import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X, Bell, CheckCircle } from 'lucide-react';
import { useDigitalTwinStore } from '../../store/useDigitalTwinStore';
import { useWebSocket } from '../../hooks/useWebSocket';
import type { AlertMessage, AlertType } from '../../../shared/types';

const alertTypeColors: Record<AlertType, { bg: string; border: string; text: string; icon: string }> = {
  warning: { bg: 'bg-amber-500/20', border: 'border-amber-500/50', text: 'text-amber-400', icon: 'text-amber-400' },
  error: { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-400', icon: 'text-red-400' },
  critical: { bg: 'bg-rose-600/30', border: 'border-rose-500/50', text: 'text-rose-400', icon: 'text-rose-400' },
};

export function AlertBar() {
  const alerts = useDigitalTwinStore((state) => state.alerts);
  const setSelectedDeviceId = useDigitalTwinStore((state) => state.setSelectedDeviceId);
  const { acknowledgeAlert } = useWebSocket();
  const [showDropdown, setShowDropdown] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const unacknowledgedAlerts = alerts.filter(a => !a.acknowledged);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (unacknowledgedAlerts.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % unacknowledgedAlerts.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [unacknowledgedAlerts.length]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleAlertClick = (alert: AlertMessage) => {
    setSelectedDeviceId(alert.deviceId);
    setShowDropdown(false);
  };

  const handleAcknowledge = (e: React.MouseEvent, alertId: string) => {
    e.stopPropagation();
    acknowledgeAlert(alertId);
  };

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const currentAlert = unacknowledgedAlerts[currentIndex];
  const colors = currentAlert ? alertTypeColors[currentAlert.type] : null;

  if (unacknowledgedAlerts.length === 0) {
    return (
      <div className="fixed top-0 left-0 right-0 z-40">
        <div className="mx-auto max-w-7xl px-4 py-2">
          <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 backdrop-blur-md">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-400" />
              <span className="text-sm text-emerald-400">系统运行正常，无待处理告警</span>
            </div>
            <span className="text-xs text-emerald-400/60">设备在线率 100%</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-40" ref={dropdownRef}>
      <div className="mx-auto max-w-7xl px-4 py-2">
        <div
          className={`flex items-center justify-between rounded-lg border ${colors?.border} ${colors?.bg} px-4 py-2 backdrop-blur-md cursor-pointer hover:brightness-110 transition-all`}
          onClick={() => setShowDropdown(!showDropdown)}
        >
          <div className="flex items-center gap-3 overflow-hidden">
            <div className={`relative ${colors?.icon}`}>
              <AlertTriangle className="h-5 w-5" />
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                {unacknowledgedAlerts.length}
              </span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={currentAlert?.id}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="flex items-center gap-3 overflow-hidden"
              >
                <span className={`text-sm font-medium ${colors?.text}`}>
                  [{currentAlert?.deviceName}]
                </span>
                <span className="text-sm text-white/80 truncate max-w-2xl">
                  {currentAlert?.message}
                </span>
                <span className="text-xs text-white/40">
                  {formatTime(currentAlert?.timestamp || 0)}
                </span>
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-white/40">
              {currentIndex + 1}/{unacknowledgedAlerts.length}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setShowDropdown(!showDropdown);
              }}
              className="rounded-md p-1 hover:bg-white/10 transition-colors"
            >
              <Bell className="h-4 w-4 text-white/60" />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {showDropdown && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="absolute left-1/2 top-full mt-2 w-full max-w-2xl -translate-x-1/2 rounded-lg border border-white/10 bg-slate-900/95 shadow-2xl backdrop-blur-xl"
            >
              <div className="border-b border-white/10 px-4 py-3">
                <h3 className="font-semibold text-white">告警列表</h3>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {unacknowledgedAlerts.map((alert) => {
                  const ac = alertTypeColors[alert.type];
                  return (
                    <motion.div
                      key={alert.id}
                      whileHover={{ backgroundColor: 'rgba(255,255,255,0.05)' }}
                      className={`flex items-start gap-3 border-b border-white/5 p-3 ${ac.bg} cursor-pointer`}
                      onClick={() => handleAlertClick(alert)}
                    >
                      <AlertTriangle className={`mt-0.5 h-4 w-4 ${ac.icon}`} />
                      <div className="flex-1 overflow-hidden">
                        <div className="flex items-center gap-2">
                          <span className={`text-sm font-medium ${ac.text}`}>
                            {alert.deviceName}
                          </span>
                          <span className="text-xs text-white/40">
                            {formatTime(alert.timestamp)}
                          </span>
                        </div>
                        <p className="text-sm text-white/70">{alert.message}</p>
                      </div>
                      <button
                        onClick={(e) => handleAcknowledge(e, alert.id)}
                        className="rounded-md border border-white/20 px-2 py-1 text-xs text-white/60 hover:border-white/40 hover:text-white transition-colors"
                      >
                        确认
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
