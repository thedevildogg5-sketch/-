import React, { useState, useEffect } from 'react';
import { 
  Gauge, 
  Play, 
  Square, 
  RotateCcw, 
  Calculator, 
  Droplets, 
  DollarSign, 
  AlertTriangle,
  CheckCircle2,
  TrendingDown,
  Info
} from 'lucide-react';

interface PressureCalculatorProps {
  onSaveToHistory?: (item: any) => void;
}

export const PressureCalculator: React.FC<PressureCalculatorProps> = ({ onSaveToHistory }) => {
  // Test Parameters
  const [initialPsi, setInitialPsi] = useState<number>(75);
  const [currentPsi, setCurrentPsi] = useState<number>(75);
  const [pipeDiameter, setPipeDiameter] = useState<number>(0.75); // inches
  const [pipeLengthFeet, setPipeLengthFeet] = useState<number>(120); // feet
  const [waterCostPer1kGal, setWaterCostPer1kGal] = useState<number>(12.50); // $ per 1000 gal

  // Live Simulation Timer State
  const [isSimulatingTest, setIsSimulatingTest] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [simLeakSeverity, setSimLeakSeverity] = useState<'none' | 'slow-drip' | 'moderate-pinhole' | 'severe-rupture'>('moderate-pinhole');

  // Meter Trickle Test inputs
  const [meterRotationSeconds, setMeterRotationSeconds] = useState<number>(45); // seconds per dial rotation (1 gallon)

  // Simulation Timer Interval
  useEffect(() => {
    let interval: number | null = null;
    if (isSimulatingTest) {
      interval = window.setInterval(() => {
        setElapsedSeconds((prev) => {
          const nextSec = prev + 1;
          // Decay PSI based on severity
          let decayRate = 0;
          if (simLeakSeverity === 'slow-drip') decayRate = 0.08;
          else if (simLeakSeverity === 'moderate-pinhole') decayRate = 0.35;
          else if (simLeakSeverity === 'severe-rupture') decayRate = 1.2;

          setCurrentPsi((curr) => Math.max(0, parseFloat((curr - decayRate).toFixed(2))));
          return nextSec;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isSimulatingTest, simLeakSeverity]);

  const startTest = () => {
    setCurrentPsi(initialPsi);
    setElapsedSeconds(0);
    setIsSimulatingTest(true);
  };

  const stopTest = () => {
    setIsSimulatingTest(false);
  };

  const resetTest = () => {
    setIsSimulatingTest(false);
    setElapsedSeconds(0);
    setCurrentPsi(initialPsi);
  };

  // Calculations
  const deltaPsi = Math.max(0, initialPsi - currentPsi);
  const testMinutes = Math.max(1 / 60, elapsedSeconds / 60);
  const psiDropPerMin = deltaPsi / testMinutes;

  // Approximate pipe volume in Gallons: V = pi * r^2 * L * 7.48
  const radiusFeet = (pipeDiameter / 2) / 12;
  const systemVolumeGallons = Math.PI * Math.pow(radiusFeet, 2) * pipeLengthFeet * 7.48052;

  // Estimated Leak Rate (Gallons per Hour) using hydraulic decay approximation
  const estimatedGph = deltaPsi > 0 ? (deltaPsi / initialPsi) * systemVolumeGallons * (60 / Math.max(1, testMinutes)) : 0;
  const estimatedGpd = estimatedGph * 24;
  const monthlyWastedCost = (estimatedGpd * 30 / 1000) * waterCostPer1kGal;
  const annualWastedCost = monthlyWastedCost * 12;

  // Estimated Orifice Diameter (mm) via Torricelli orifice equation approximation
  const estimatedOrificeMm = deltaPsi > 0 ? parseFloat((Math.sqrt(estimatedGph * 0.12)).toFixed(2)) : 0;

  // Water Meter Trickle calculation
  const meterGph = meterRotationSeconds > 0 ? (3600 / meterRotationSeconds) * 0.1 : 0; // standard 0.1 gal sweep
  const meterGpd = meterGph * 24;
  const meterMonthlyCost = (meterGpd * 30 / 1000) * waterCostPer1kGal;

  return (
    <div id="pressure-calculator-panel" className="space-y-6">
      {/* Top Banner */}
      <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Gauge className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white tracking-wide">
              เครื่องคำนวณการตกของแรงดันน้ำ & มาตรวัดน้ำ (Pressure Decay & Meter Test)
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800/60 rounded">
              มาตรฐาน ASTM F2164 & AWWA M36
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            ปิดวาล์วน้ำหลักเพื่อตรวจวัดอัตราการสูญเสียแรงดันตามเวลา ($\Delta P / \Delta t$) หรือจับเวลาการหมุนของเข็มมาตรวัดน้ำ เพื่อคำนวณอัตราการรั่วไหล ขนาดรูรั่ว และค่าใช้จ่ายน้ำประปาที่สูญเสีย
          </p>
        </div>
      </div>

      {/* Main Dual Card Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Interactive Hydrostatic Pressure Decay Test Rig */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
                <Gauge className="w-4 h-4 text-cyan-400" />
                <span>แท่นทดสอบแรงดันตก (Hydrostatic Decay Test Rig)</span>
              </h3>
              <div className="flex items-center space-x-2">
                <span className="text-xs font-mono text-slate-400">
                  เวลาทดสอบ: <strong className="text-white">{Math.floor(elapsedSeconds / 60)}นาที {elapsedSeconds % 60}วิ</strong>
                </span>
                <span className={`w-2.5 h-2.5 rounded-full ${isSimulatingTest ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
              </div>
            </div>

            {/* Pressure Gauge Visualizer */}
            <div className="p-6 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center justify-center relative overflow-hidden">
              <div className="relative w-48 h-28 flex items-center justify-center">
                {/* Arc Ring */}
                <div className="absolute inset-0 border-8 border-slate-800 border-t-cyan-500 rounded-t-full" />
                <div className="text-center mt-6">
                  <span className="text-4xl font-extrabold text-white tracking-tight font-mono">
                    {currentPsi.toFixed(1)}
                  </span>
                  <span className="text-xs text-cyan-400 font-bold block">PSI (ปอนด์/ตร.นิ้ว)</span>
                </div>
              </div>

              {/* Status Banner */}
              <div className="mt-2 text-center">
                <span className="text-xs text-slate-400">
                  แรงดันเริ่มต้น: <strong>{initialPsi} PSI</strong> | แรงดันลดลง: <strong className={deltaPsi > 5 ? 'text-rose-400' : 'text-slate-200'}>{deltaPsi.toFixed(1)} PSI</strong> ({psiDropPerMin.toFixed(2)} PSI/นาที)
                </span>
              </div>

              {/* Start / Stop / Reset Buttons */}
              <div className="flex items-center space-x-2 mt-4">
                {!isSimulatingTest ? (
                  <button
                    onClick={startTest}
                    className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/30 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>เริ่มทดสอบแรงดัน</span>
                  </button>
                ) : (
                  <button
                    onClick={stopTest}
                    className="flex items-center space-x-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-md shadow-rose-600/30 transition-colors"
                  >
                    <Square className="w-3.5 h-3.5" />
                    <span>พักการทดสอบ</span>
                  </button>
                )}
                <button
                  onClick={resetTest}
                  className="flex items-center space-x-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>รีเซ็ตค่า</span>
                </button>
              </div>
            </div>

            {/* Test Parameters Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  แรงดันตั้งต้น (Baseline)
                </label>
                <div className="flex items-center space-x-1.5">
                  <input
                    type="number"
                    min="20"
                    max="150"
                    value={initialPsi}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value) || 0;
                      setInitialPsi(v);
                      if (!isSimulatingTest) setCurrentPsi(v);
                    }}
                    className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:border-cyan-500"
                  />
                  <span className="text-slate-400 font-mono">PSI</span>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  ขนาดเส้นผ่านศูนย์กลางท่อ
                </label>
                <select
                  value={pipeDiameter}
                  onChange={(e) => setPipeDiameter(parseFloat(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-cyan-500"
                >
                  <option value={0.5}>1/2" นิ้ว (4 หุน)</option>
                  <option value={0.75}>3/4" นิ้ว (6 หุน - มาตรฐาน)</option>
                  <option value={1.0}>1" นิ้ว (ท่อเมนหลัก)</option>
                  <option value={1.25}>1-1/4" นิ้ว</option>
                  <option value={2.0}>2" นิ้ว (ท่อพาณิชย์/อาคาร)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                  ประเภทการรั่วจำลอง
                </label>
                <select
                  value={simLeakSeverity}
                  onChange={(e) => setSimLeakSeverity(e.target.value as any)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs focus:border-cyan-500"
                >
                  <option value="none">ท่อปิดสนิท ไม่รั่ว (0 PSI/s)</option>
                  <option value="slow-drip">น้ำหยดช้าๆ (0.08 PSI/s)</option>
                  <option value="moderate-pinhole">รูรั่วตามดพ่นฝอย (0.35 PSI/s)</option>
                  <option value="severe-rupture">ท่อแตก/ปริแตก (1.2 PSI/s)</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Loss Rate, Pinhole Sizing & Financial Impact */}
        <div className="lg:col-span-5 space-y-4">
          {/* Hydraulic Analysis Result Card */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4 text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
              <span>ผลลัพธ์คำนวณไฮดรอลิกส์</span>
              <span className="text-cyan-400 font-mono">ASTM Decay</span>
            </h3>

            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Droplets className="w-4 h-4 text-cyan-400" />
                  <span className="text-slate-400">น้ำสูญเสียต่อวัน:</span>
                </div>
                <strong className="text-white font-mono text-sm">
                  {(estimatedGpd * 3.78541).toFixed(1)} ลิตร/วัน ({estimatedGpd.toFixed(1)} Gal/วัน)
                </strong>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <TrendingDown className="w-4 h-4 text-amber-400" />
                  <span className="text-slate-400">ขนาดรูรั่วโดยประมาณ:</span>
                </div>
                <strong className="text-amber-300 font-mono text-sm">
                  ~{estimatedOrificeMm} มม. (Pinhole)
                </strong>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <DollarSign className="w-4 h-4 text-emerald-400" />
                  <span className="text-slate-400">ค่าน้ำสูญเสียต่อเดือน:</span>
                </div>
                <strong className="text-emerald-400 font-mono text-sm">
                  ฿{(monthlyWastedCost * 35).toFixed(0)} บาท (${monthlyWastedCost.toFixed(2)})
                </strong>
              </div>

              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <DollarSign className="w-4 h-4 text-rose-400" />
                  <span className="text-slate-400">ค่าน้ำสูญเสียต่อปี:</span>
                </div>
                <strong className="text-rose-400 font-mono text-sm">
                  ฿{(annualWastedCost * 35).toFixed(0)} บาท (${annualWastedCost.toFixed(2)})
                </strong>
              </div>
            </div>

            {/* Pass/Fail Criteria */}
            <div className={`p-3 rounded-xl border text-[11px] flex items-start space-x-2 ${
              deltaPsi <= 1.5
                ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300'
                : 'bg-rose-950/40 border-rose-800/60 text-rose-300'
            }`}>
              {deltaPsi <= 1.5 ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" /> : <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />}
              <div>
                <strong>{deltaPsi <= 1.5 ? 'ผ่านเกณฑ์มาตรฐาน (ระบบท่อปิดสนิท)' : 'ไม่ผ่านเกณฑ์ (ตรวจพบการรั่วซึม)'}</strong>
                <p className="mt-0.5 opacity-80 leading-tight">
                  {deltaPsi <= 1.5
                    ? 'แรงดันคงที่อยู่ในเกณฑ์ไม่เกิน 1.5 PSI ตรวจไม่พบการรั่วไหลที่มีนัยสำคัญ'
                    : 'ระบบท่อสูญเสียแรงดันเกินเกณฑ์มาตรฐาน แนะนำให้ใช้โหมดฟังเสียง (Acoustic) หรือตรวจภาพถ่ายเพื่อระบุจุดรั่ว'}
                </p>
              </div>
            </div>
          </div>

          {/* Municipal Water Meter Trickle Counter */}
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3 text-xs">
            <h3 className="font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-2">
              <Calculator className="w-4 h-4 text-cyan-400" />
              <span>การทดสอบเข็มหมุนบนมาตรวัดน้ำประปา</span>
            </h3>
            <p className="text-slate-400 text-[11px]">
              ปิดก๊อกน้ำและวาล์วทุกจุดในบ้าน หากรูปดาว/สามเหลี่ยมสีแดงบนมาตรวัดน้ำยังหมุน ให้จับเวลาต่อ 1 รอบ:
            </p>

            <div className="flex items-center space-x-2">
              <input
                type="number"
                min="5"
                max="600"
                value={meterRotationSeconds}
                onChange={(e) => setMeterRotationSeconds(parseFloat(e.target.value) || 0)}
                className="w-24 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-mono text-xs focus:border-cyan-500"
              />
              <span className="text-slate-400">วินาที ต่อการหมุน 1 รอบ (0.1 แกลลอน)</span>
            </div>

            <div className="pt-2 border-t border-slate-800 text-[11px] text-slate-300 space-y-1">
              <div>• อัตราสูญเสียต่อเนื่อง: <strong className="text-white font-mono">{(meterGpd * 3.78541).toFixed(1)} ลิตร/วัน ({meterGpd.toFixed(1)} Gal/วัน)</strong></div>
              <div>• ผลกระทบต่อค่าน้ำประปา: <strong className="text-amber-300 font-mono">~฿{(meterMonthlyCost * 35).toFixed(0)} บาท/เดือน</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
