import React from 'react';
import { DetectionMode } from '../types';
import { 
  Activity, 
  Camera, 
  Gauge, 
  ShieldAlert, 
  Radio, 
  Layers, 
  AlertTriangle,
  History,
  CheckCircle2,
  SlidersHorizontal
} from 'lucide-react';

interface HeaderProps {
  currentMode: DetectionMode;
  onSelectMode: (mode: DetectionMode) => void;
  activeLeakCount: number;
  onTriggerEmergencyShutoff: () => void;
  mainValveOpen: boolean;
  onToggleHistory: () => void;
  historyCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  currentMode,
  onSelectMode,
  activeLeakCount,
  onTriggerEmergencyShutoff,
  mainValveOpen,
  onToggleHistory,
  historyCount,
}) => {
  return (
    <header id="main-header" className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800 text-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Brand Logo & Telemetry Indicator */}
          <div className="flex items-center space-x-3">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-700 shadow-lg shadow-cyan-500/20 text-white font-bold">
              <Activity className="w-5 h-5 animate-pulse" />
              {activeLeakCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-4 w-4 bg-rose-500 text-[10px] text-white font-bold items-center justify-center">
                    {activeLeakCount}
                  </span>
                </span>
              )}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h1 className="text-lg font-bold tracking-tight text-white flex items-center gap-1.5">
                  LEAK<span className="text-cyan-400">DETECTOR</span>
                </h1>
                <span className="px-2 py-0.5 text-[10px] font-semibold tracking-wider uppercase bg-cyan-950/80 text-cyan-300 border border-cyan-800/60 rounded-full">
                  v2.4 PRO
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                วิเคราะห์คลื่นเสียงความถี่สูง • AI สแกนภาพรอยรั่ว • ทดสอบแรงดันตก
              </p>
            </div>
          </div>

          {/* Center/Right Actions & Valve Status */}
          <div className="flex items-center space-x-3">
            {/* Valve Status Badge */}
            <div className="hidden md:flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
              <span className={`w-2.5 h-2.5 rounded-full ${mainValveOpen ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
              <span className="text-slate-400 font-medium">วาล์วเมนหลัก:</span>
              <span className={`font-semibold ${mainValveOpen ? 'text-emerald-400' : 'text-rose-400'}`}>
                {mainValveOpen ? 'เปิดอยู่ (70 PSI)' : 'ปิดสนิท (0 PSI)'}
              </span>
            </div>

            {/* Emergency Valve Trigger Button */}
            <button
              id="emergency-shutoff-btn"
              onClick={onTriggerEmergencyShutoff}
              className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                mainValveOpen
                  ? 'bg-rose-600/90 hover:bg-rose-500 text-white shadow-md shadow-rose-600/30'
                  : 'bg-emerald-600/90 hover:bg-emerald-500 text-white shadow-md shadow-emerald-600/30'
              }`}
              title={mainValveOpen ? 'ตัดน้ำเมนหลักทันที' : 'เปิดจ่ายน้ำเมนหลัก'}
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{mainValveOpen ? 'ตัดน้ำฉุกเฉิน (SHUTOFF)' : 'เปิดจ่ายน้ำคืน'}</span>
            </button>

            {/* History Toggle */}
            <button
              id="view-history-btn"
              onClick={onToggleHistory}
              className="relative p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 transition-colors"
              title="ประวัติการตรวจสอบ"
            >
              <History className="w-4 h-4" />
              {historyCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-slate-700 text-cyan-300 text-[10px] w-4 h-4 rounded-full flex items-center justify-center border border-slate-600 font-bold">
                  {historyCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mode Navigation Tabs */}
        <div className="flex items-center space-x-1 overflow-x-auto scrollbar-none py-2 border-t border-slate-800/80">
          <button
            id="tab-acoustic"
            onClick={() => onSelectMode('acoustic')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              currentMode === 'acoustic'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            <span>ฟังเสียงท่อรั่ว (Acoustic FFT)</span>
          </button>

          <button
            id="tab-visual"
            onClick={() => onSelectMode('visual')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              currentMode === 'visual'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>AI สแกนภาพรอยรั่ว & สนิม</span>
          </button>

          <button
            id="tab-pressure"
            onClick={() => onSelectMode('pressure')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              currentMode === 'pressure'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>คำนวณแรงดันตก & มาตรวัดน้ำ</span>
          </button>

          <button
            id="tab-zones"
            onClick={() => onSelectMode('zones')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              currentMode === 'zones'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>ระบบตรวจวัดแยกโซน (IoT Zones)</span>
          </button>

          <button
            id="tab-triage"
            onClick={() => onSelectMode('triage')}
            className={`flex items-center space-x-2 px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
              currentMode === 'triage'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/60'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>ขั้นตอนฉุกเฉิน & ผู้ช่วย AI</span>
          </button>
        </div>
      </div>
    </header>
  );
};
