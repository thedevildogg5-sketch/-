import React, { useState } from 'react';
import { ZoneSensor } from '../types';
import { 
  Layers, 
  Droplets, 
  Gauge, 
  Volume2, 
  ShieldAlert, 
  ShieldCheck, 
  SlidersHorizontal,
  RefreshCw,
  Power,
  AlertTriangle,
  Radio,
  CheckCircle2
} from 'lucide-react';

interface ZoneMonitorProps {
  zones: ZoneSensor[];
  onToggleZoneValve: (zoneId: string) => void;
  onSimulateZoneLeak: (zoneId: string) => void;
  onResetZone: (zoneId: string) => void;
}

export const ZoneMonitor: React.FC<ZoneMonitorProps> = ({
  zones,
  onToggleZoneValve,
  onSimulateZoneLeak,
  onResetZone,
}) => {
  const [filter, setFilter] = useState<'all' | 'alert' | 'normal'>('all');

  const filteredZones = zones.filter((z) => {
    if (filter === 'alert') return z.status === 'critical' || z.status === 'warning';
    if (filter === 'normal') return z.status === 'normal';
    return true;
  });

  const criticalCount = zones.filter((z) => z.status === 'critical').length;
  const warningCount = zones.filter((z) => z.status === 'warning').length;

  return (
    <div id="zone-monitor-panel" className="space-y-6">
      {/* Top Banner */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Layers className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white tracking-wide">
              ศูนย์รวมเซนเซอร์เฝ้าระวังโซนระบบท่ออัจฉริยะ (IoT Multi-Zone Hub)
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800/60 rounded">
              6 โซนทำงานพร้อมกัน
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            เฝ้าระวังและรับข้อมูลเทเลเมทรีสดของแต่ละโซนในอาคาร ตรวจวัดอัตราการไหล (Ultrasonic), เซนเซอร์เชือกตรวจความชื้น, คลื่นสั่นสะเทือนเสียง และควบคุมวาล์วไฟฟ้าตัดน้ำอัตโนมัติ
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'all'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            ทุกโซน ({zones.length})
          </button>
          <button
            onClick={() => setFilter('alert')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'alert'
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            แจ้งเตือนผิดปกติ ({criticalCount + warningCount})
          </button>
          <button
            onClick={() => setFilter('normal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              filter === 'normal'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-slate-900 text-slate-400 hover:text-slate-200'
            }`}
          >
            สถานะปกติ ({zones.length - criticalCount - warningCount})
          </button>
        </div>
      </div>

      {/* Zones Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredZones.map((zone) => {
          const isCritical = zone.status === 'critical';
          const isWarning = zone.status === 'warning';

          return (
            <div
              key={zone.id}
              className={`p-5 rounded-2xl bg-slate-900/90 border transition-all relative overflow-hidden ${
                isCritical
                  ? 'border-rose-500/60 shadow-lg shadow-rose-950/30'
                  : isWarning
                  ? 'border-amber-500/60 shadow-lg shadow-amber-950/20'
                  : 'border-slate-800'
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="font-bold text-white text-sm">{zone.name}</h3>
                  </div>
                  <span className="text-[11px] text-slate-400 block">{zone.location}</span>
                </div>

                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase ${
                    isCritical
                      ? 'bg-rose-950 text-rose-300 border border-rose-700 animate-pulse'
                      : isWarning
                      ? 'bg-amber-950 text-amber-300 border border-amber-700'
                      : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  }`}
                >
                  {isCritical ? 'วิกฤต (Critical)' : isWarning ? 'เตือนภัย (Warning)' : 'ปกติ (Normal)'}
                </span>
              </div>

              {/* Telemetry Metrics */}
              <div className="grid grid-cols-2 gap-2 my-3 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                  <div className="flex items-center space-x-1 text-slate-400 mb-0.5">
                    <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-[10px] uppercase font-semibold">ความชื้นพื้นผิว</span>
                  </div>
                  <strong className={zone.moistureDetected ? 'text-rose-400 font-bold' : 'text-emerald-400'}>
                    {zone.moistureDetected ? 'พบน้ำรั่ว/เปียกชื้น' : 'แห้งสนิท (0%)'}
                  </strong>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                  <div className="flex items-center space-x-1 text-slate-400 mb-0.5">
                    <Gauge className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-[10px] uppercase font-semibold">แรงดันน้ำ</span>
                  </div>
                  <strong className="text-white font-mono">{zone.pressurePsi} PSI</strong>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                  <div className="flex items-center space-x-1 text-slate-400 mb-0.5">
                    <Radio className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-[10px] uppercase font-semibold">อัตราการไหล</span>
                  </div>
                  <strong className={zone.flowGpm > 0.5 ? 'text-rose-400 font-mono' : 'text-slate-300 font-mono'}>
                    {zone.flowGpm} GPM
                  </strong>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800/80">
                  <div className="flex items-center space-x-1 text-slate-400 mb-0.5">
                    <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-[10px] uppercase font-semibold">เสียงสั่นสะเทือน</span>
                  </div>
                  <strong className={zone.acousticDbfs > -45 ? 'text-amber-300 font-mono' : 'text-slate-300 font-mono'}>
                    {zone.acousticDbfs} dB
                  </strong>
                </div>
              </div>

              {/* Valve Control & Leak Simulation Triggers */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2 text-xs">
                {/* Valve Toggle */}
                <button
                  onClick={() => onToggleZoneValve(zone.id)}
                  className={`flex items-center space-x-1 px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                    zone.valveOpen
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                      : 'bg-rose-950/80 text-rose-300 border border-rose-800'
                  }`}
                  title="เปิด/ปิด วาล์วไฟฟ้าตัดน้ำประจำโซน"
                >
                  <Power className="w-3.5 h-3.5" />
                  <span>{zone.valveOpen ? 'วาล์ว: เปิดอยู่' : 'วาล์ว: ปิดตัดน้ำแล้ว'}</span>
                </button>

                {/* Simulate / Reset Leak */}
                {zone.status === 'normal' ? (
                  <button
                    onClick={() => onSimulateZoneLeak(zone.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-600/40 text-[11px] font-semibold transition-colors"
                  >
                    จำลองเกิดน้ำรั่ว
                  </button>
                ) : (
                  <button
                    onClick={() => onResetZone(zone.id)}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-600/40 text-[11px] font-semibold transition-colors"
                  >
                    ล้างการเตือนภัย
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
