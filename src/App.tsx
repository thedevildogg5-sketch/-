import React, { useState } from 'react';
import { DetectionMode, ZoneSensor, InspectionHistoryItem } from './types';
import { Header } from './components/Header';
import { AcousticDetector } from './components/AcousticDetector';
import { VisualDetector } from './components/VisualDetector';
import { PressureCalculator } from './components/PressureCalculator';
import { ZoneMonitor } from './components/ZoneMonitor';
import { EmergencyTriage } from './components/EmergencyTriage';
import { HistoryDrawer } from './components/HistoryDrawer';

const INITIAL_ZONES: ZoneSensor[] = [
  {
    id: 'zone-kitchen',
    name: 'อ่างล้างจาน & เครื่องล้างจาน',
    location: 'ชั้น 1 ฝั่งทิศตะวันตก',
    status: 'normal',
    moistureDetected: false,
    pressurePsi: 68,
    flowGpm: 0.0,
    acousticDbfs: -62,
    lastUpdated: 'เมื่อสักครู่',
    valveOpen: true,
  },
  {
    id: 'zone-water-heater',
    name: 'เครื่องทำน้ำอุ่น & หม้อต้มแรงดัน',
    location: 'ห้องเก็บของใต้บันได/ชั้นใต้ดิน',
    status: 'normal',
    moistureDetected: false,
    pressurePsi: 65,
    flowGpm: 0.0,
    acousticDbfs: -58,
    lastUpdated: 'เมื่อสักครู่',
    valveOpen: true,
  },
  {
    id: 'zone-main-meter',
    name: 'ท่อเมนประปาหลัก & วาล์วลดแรงดัน (PRV)',
    location: 'มิเตอร์หน้าบ้าน & ท่อเมนเข้าอาคาร',
    status: 'normal',
    moistureDetected: false,
    pressurePsi: 72,
    flowGpm: 0.1,
    acousticDbfs: -65,
    lastUpdated: 'เมื่อสักครู่',
    valveOpen: true,
  },
  {
    id: 'zone-master-bath',
    name: 'ห้องน้ำใหญ่ ฝักบัว & อ่างล้างหน้า',
    location: 'ชั้น 2 ฝั่งทิศตะวันออก',
    status: 'normal',
    moistureDetected: false,
    pressurePsi: 62,
    flowGpm: 0.0,
    acousticDbfs: -64,
    lastUpdated: 'เมื่อสักครู่',
    valveOpen: true,
  },
  {
    id: 'zone-sump',
    name: 'บ่อพักน้ำทิ้ง & รางระบายน้ำรอบอาคาร',
    location: 'แนวระบายน้ำทิศตะวันออกเฉียงเหนือ',
    status: 'normal',
    moistureDetected: false,
    pressurePsi: 0,
    flowGpm: 0.0,
    acousticDbfs: -70,
    lastUpdated: 'เมื่อสักครู่',
    valveOpen: true,
  },
  {
    id: 'zone-irrigation',
    name: 'ระบบสปริงเกอร์รดน้ำต้นไม้ & กันไหลย้อน (RPZ)',
    location: 'ผนังภายนอกด้านสวนหลังบ้าน',
    status: 'normal',
    moistureDetected: false,
    pressurePsi: 70,
    flowGpm: 0.0,
    acousticDbfs: -66,
    lastUpdated: 'เมื่อสักครู่',
    valveOpen: true,
  },
];

export default function App() {
  const [currentMode, setCurrentMode] = useState<DetectionMode>('acoustic');
  const [zones, setZones] = useState<ZoneSensor[]>(INITIAL_ZONES);
  const [mainValveOpen, setMainValveOpen] = useState<boolean>(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState<boolean>(false);
  const [history, setHistory] = useState<InspectionHistoryItem[]>([
    {
      id: 'demo-init',
      timestamp: 'วันนี้, 10:15 น.',
      mode: 'acoustic',
      title: 'เทียบมาตรฐานความถี่เสียงระบบท่อ (Calibration)',
      severity: 'Low',
      summary: 'ทดสอบกวาดสัญญาณความถี่อ้างอิงของ Hydrophone ที่ 4.5kHz ค่าเสียงรบกวนพื้นหลังอยู่ที่ -65 dBFS',
    },
  ]);

  const activeLeakCount = zones.filter((z) => z.status === 'critical' || z.status === 'warning').length;

  const handleSaveToHistory = (item: InspectionHistoryItem) => {
    setHistory((prev) => [item, ...prev]);
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const handleTriggerEmergencyShutoff = () => {
    setMainValveOpen((prev) => {
      const next = !prev;
      setZones((currZones) =>
        currZones.map((z) => ({
          ...z,
          pressurePsi: next ? 68 : 0,
          flowGpm: next ? z.flowGpm : 0,
          valveOpen: next,
        }))
      );
      return next;
    });
  };

  const handleToggleZoneValve = (zoneId: string) => {
    setZones((prev) =>
      prev.map((z) => (z.id === zoneId ? { ...z, valveOpen: !z.valveOpen, pressurePsi: !z.valveOpen ? 65 : 0 } : z))
    );
  };

  const handleSimulateZoneLeak = (zoneId: string) => {
    const targetZone = zones.find((z) => z.id === zoneId);
    const zoneName = targetZone ? targetZone.name : zoneId;

    setZones((prev) =>
      prev.map((z) =>
        z.id === zoneId
          ? {
              ...z,
              status: 'critical',
              moistureDetected: true,
              flowGpm: 2.8,
              acousticDbfs: -32,
              lastUpdated: 'เตือนภัยทันที',
            }
          : z
      )
    );
    handleSaveToHistory({
      id: 'sim-' + Date.now(),
      timestamp: new Date().toLocaleTimeString('th-TH'),
      mode: 'pressure',
      title: 'แจ้งเตือนน้ำรั่วในโซนระบบท่อ',
      severity: 'Critical',
      summary: `ตรวจพบความชื้นและอัตราไหลผิดปกติ (2.8 GPM) บริเวณ ${zoneName}`,
    });
  };

  const handleResetZone = (zoneId: string) => {
    setZones((prev) =>
      prev.map((z) =>
        z.id === zoneId
          ? {
              ...z,
              status: 'normal',
              moistureDetected: false,
              flowGpm: 0.0,
              acousticDbfs: -62,
              lastUpdated: 'เมื่อสักครู่',
            }
          : z
      )
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-slate-950">
      {/* Header */}
      <Header
        currentMode={currentMode}
        onSelectMode={setCurrentMode}
        activeLeakCount={activeLeakCount}
        onTriggerEmergencyShutoff={handleTriggerEmergencyShutoff}
        mainValveOpen={mainValveOpen}
        onToggleHistory={() => setIsHistoryOpen(true)}
        historyCount={history.length}
      />

      {/* Main Mode View */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {currentMode === 'acoustic' && (
          <AcousticDetector onSaveToHistory={handleSaveToHistory} />
        )}
        {currentMode === 'visual' && (
          <VisualDetector onSaveToHistory={handleSaveToHistory} />
        )}
        {currentMode === 'pressure' && (
          <PressureCalculator onSaveToHistory={handleSaveToHistory} />
        )}
        {currentMode === 'zones' && (
          <ZoneMonitor
            zones={zones}
            onToggleZoneValve={handleToggleZoneValve}
            onSimulateZoneLeak={handleSimulateZoneLeak}
            onResetZone={handleResetZone}
          />
        )}
        {currentMode === 'triage' && <EmergencyTriage />}
      </main>

      {/* History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        history={history}
        onClearHistory={handleClearHistory}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>LEAK DETECTOR • ระบบตรวจจับและวิเคราะห์ท่อน้ำรั่วซึมแบบไม่ทำลายโครงสร้าง</span>
          <span className="text-slate-400">ประมวลผลด้วย Gemini 3.7 Flash Multimodal AI & Web Audio FFT</span>
        </div>
      </footer>
    </div>
  );
}
