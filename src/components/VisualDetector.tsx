import React, { useState, useRef, useEffect } from 'react';
import { VisualDiagnosisResult } from '../types';
import { 
  Camera, 
  Upload, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle2, 
  Wrench, 
  DollarSign, 
  Droplets, 
  ShieldAlert, 
  FileText, 
  RefreshCw,
  Image as ImageIcon,
  Check,
  ChevronRight,
  AlertCircle
} from 'lucide-react';

interface VisualDetectorProps {
  onSaveToHistory?: (item: any) => void;
}

// Sample Inspection Test Cases with real base64 SVG/Canvas data for instant demo
const SAMPLE_CASES = [
  {
    id: 'sample-copper',
    title: 'ท่อทองแดงรูรั่วตามด & สนิมเขียว (Copper Pinhole)',
    location: 'ท่อน้ำดีใต้อ่างล้างจาน',
    notes: 'พบคราบสนิมเขียว (Verdigris) เกาะบริเวณข้องอทองแดง 3/4 นิ้ว มีละอองน้ำพ่นฝอยแรงดันสูง',
    previewColor: 'from-amber-900/60 to-emerald-950/80',
    type: 'Copper Supply Pinhole',
  },
  {
    id: 'sample-pex',
    title: 'ข้อต่อท่อ PEX ย้ำปลอกไม่แน่น น้ำหยดซึม',
    location: 'โครงเพดานใต้ห้องใต้ดิน',
    notes: 'มีหยดน้ำรั่วซึมทุกๆ 3 วินาทีจากข้อต่อสวมอัด PEX Crimp Ring ที่ย้ำไม่ได้ระดับ',
    previewColor: 'from-blue-950/80 to-slate-900',
    type: 'PEX Joint Slip',
  },
  {
    id: 'sample-ceiling',
    title: 'ฝ้าเพดานยิปซัมบวมน้ำ & คราบด่างเป็นวง',
    location: 'ใต้พื้นห้องน้ำชั้นบน / ฝ้าเพดานชั้นล่าง',
    notes: 'คราบน้ำสีน้ำตาลขยายวงกว้าง แผ่นฝ้าเพดานแอ่นตัวและสีเริ่มโป่งพอง',
    previewColor: 'from-amber-950/60 to-slate-900',
    type: 'Ceiling Drywall Moisture',
  },
  {
    id: 'sample-heater',
    title: 'ก้นถังเครื่องทำน้ำอุ่นผุกร่อน & สนิมเกาะ',
    location: 'ถังน้ำอุ่นในห้องควบคุมงานระบบ',
    notes: 'น้ำสีสนิมขังในถาดรองใต้ถัง และมีน้ำหยดจากวาล์วนิรภัยแรงดัน (PRV)',
    previewColor: 'from-rose-950/60 to-slate-900',
    type: 'Water Heater Tank Rupture',
  },
];

export const VisualDetector: React.FC<VisualDetectorProps> = ({ onSaveToHistory }) => {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);
  const [locationContext, setLocationContext] = useState<string>('ใต้อ่างล้างจาน / อ่างล้างหน้าห้องน้ำ');
  const [userNotes, setUserNotes] = useState<string>('');
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [diagnosisResult, setDiagnosisResult] = useState<VisualDiagnosisResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Stop camera on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    try {
      setErrorMessage(null);
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch (err: any) {
      console.error('Camera error:', err);
      setErrorMessage('ไม่สามารถเข้าถึงกล้องได้ คุณสามารถอัปโหลดรูปถ่ายหรือเลือกเคสตัวอย่างจำลองด้านล่าง');
    }
  };

  const stopCamera = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const base64 = canvas.toDataURL('image/jpeg', 0.85);
      setSelectedImage(base64);
      stopCamera();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('กรุณาอัปโหลดไฟล์รูปภาพที่ถูกต้อง (JPEG, PNG, WebP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedImage(reader.result as string);
      setErrorMessage(null);
    };
    reader.readAsDataURL(file);
  };

  // Generate an illustrative inspection test canvas image for sample cases
  const selectSampleCase = (sample: typeof SAMPLE_CASES[0]) => {
    setLocationContext(sample.location);
    setUserNotes(sample.notes);

    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 400;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Draw gradient background
      const grad = ctx.createLinearGradient(0, 0, 600, 400);
      if (sample.id === 'sample-copper') {
        grad.addColorStop(0, '#1c1917');
        grad.addColorStop(0.5, '#064e3b');
        grad.addColorStop(1, '#78350f');
      } else if (sample.id === 'sample-ceiling') {
        grad.addColorStop(0, '#292524');
        grad.addColorStop(0.5, '#78350f');
        grad.addColorStop(1, '#451a03');
      } else if (sample.id === 'sample-heater') {
        grad.addColorStop(0, '#1e1b4b');
        grad.addColorStop(0.5, '#881337');
        grad.addColorStop(1, '#0f172a');
      } else {
        grad.addColorStop(0, '#0f172a');
        grad.addColorStop(0.5, '#1e293b');
        grad.addColorStop(1, '#0284c7');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 600, 400);

      // Draw Pipe / Leak Diagram Lines
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(100, 200);
      ctx.lineTo(300, 200);
      ctx.lineTo(300, 350);
      ctx.stroke();

      // Draw Coupling / Joint
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(285, 185, 30, 30);

      // Draw Oxidation Patina
      ctx.fillStyle = '#10b981';
      ctx.beginPath();
      ctx.arc(300, 200, 18, 0, Math.PI * 2);
      ctx.fill();

      // Draw Leak Spray / Droplets
      ctx.fillStyle = '#38bdf8';
      for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(315 + i * 12, 195 - i * 6, 3 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Draw Water Puddle at bottom
      ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
      ctx.beginPath();
      ctx.ellipse(300, 360, 90, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Text Overlay
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText(sample.title, 30, 45);
      ctx.fillStyle = '#94a3b8';
      ctx.font = '13px sans-serif';
      ctx.fillText(`จุดตรวจ: ${sample.location}`, 30, 75);

      const base64 = canvas.toDataURL('image/jpeg', 0.9);
      setSelectedImage(base64);
    }
  };

  const handleDiagnose = async () => {
    if (!selectedImage) {
      setErrorMessage('กรุณาถ่ายภาพหรืออัปโหลดรูปจุดรั่วซึมก่อนทำการวิเคราะห์');
      return;
    }

    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/diagnose-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: selectedImage,
          locationContext,
          notes: userNotes,
        }),
      });

      if (!res.ok) {
        throw new Error('บริการวิเคราะห์ภาพขัดข้อง');
      }

      const data: VisualDiagnosisResult = await res.json();
      setDiagnosisResult(data);

      if (onSaveToHistory) {
        onSaveToHistory({
          id: 'visual-' + Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          mode: 'visual',
          title: data.leakType || 'การตรวจสอบภาพรอยรั่ว',
          severity: data.severity,
          summary: `${data.urgencyLevel} - อัตราสูญเสีย ${data.estimatedLossRate}`,
          imageUrl: selectedImage,
        });
      }
    } catch (err: any) {
      console.error('Diagnosis error:', err);
      setErrorMessage('เกิดข้อผิดพลาดในการวิเคราะห์รูปภาพด้วย AI กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div id="visual-detector-panel" className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <Camera className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white tracking-wide">
              AI สแกนและตรวจวิเคราะห์รอยรั่วท่อ & สนิม (Multimodal AI Vision)
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800/60 rounded">
              GEMINI 3.7 FLASH
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            ถ่ายรูปหรืออัปโหลดภาพท่อน้ำ, ข้อต่อ, ฝ้าเพดาน, เครื่องทำน้ำอุ่น หรือรอยคราบชื้น AI จะตรวจจับเส้นทางการไหลของน้ำ คราบสนิมออกไซด์ ชนิดวัสดุท่อ พร้อมประเมินวิธีซ่อมแซมทีละขั้นตอน
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {!isCameraActive ? (
            <button
              onClick={startCamera}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
            >
              <Camera className="w-4 h-4 text-cyan-400" />
              <span>เปิดกล้องสด</span>
            </button>
          ) : (
            <button
              onClick={stopCamera}
              className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors"
            >
              <span>ปิดกล้อง</span>
            </button>
          )}

          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center space-x-1.5 px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-md shadow-cyan-600/20 transition-colors"
          >
            <Upload className="w-4 h-4" />
            <span>อัปโหลดรูปภาพ</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileUpload}
          />
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-xl bg-amber-950/50 border border-amber-800/60 text-amber-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Main Inspection Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 6 Cols: Photo Stage & Camera Preview */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 relative overflow-hidden">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3 flex items-center justify-between">
              <span>ช่องแสดงภาพตรวจจุดรั่ว (Viewfinder)</span>
              {selectedImage && <span className="text-[10px] text-emerald-400 font-mono">โหลดรูปภาพแล้ว</span>}
            </h3>

            {/* Camera Viewfinder */}
            {isCameraActive ? (
              <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden border border-cyan-500/40">
                <video ref={videoRef} className="w-full h-full object-cover" autoPlay playsInline />
                <div className="absolute inset-0 border-2 border-dashed border-cyan-400/40 pointer-events-none rounded-xl m-4 flex items-center justify-center">
                  <div className="w-12 h-12 border-2 border-cyan-400 rounded-full animate-ping opacity-30" />
                </div>
                <div className="absolute bottom-4 inset-x-0 flex justify-center">
                  <button
                    onClick={capturePhoto}
                    className="flex items-center space-x-2 px-6 py-2.5 rounded-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs shadow-lg shadow-cyan-500/40 transition-transform active:scale-95"
                  >
                    <Camera className="w-4 h-4" />
                    <span>บันทึกภาพถ่าย</span>
                  </button>
                </div>
              </div>
            ) : selectedImage ? (
              <div className="relative w-full aspect-video bg-slate-950 rounded-xl overflow-hidden border border-slate-800 group">
                <img
                  src={selectedImage}
                  alt="Pipe Inspection"
                  className="w-full h-full object-contain"
                  referrerPolicy="no-referrer"
                />
                <button
                  onClick={() => setSelectedImage(null)}
                  className="absolute top-2 right-2 p-1.5 rounded-lg bg-slate-900/80 hover:bg-rose-900 text-slate-300 hover:text-white text-xs transition-colors"
                  title="ลบรูปภาพ"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                className="w-full aspect-video bg-slate-950/60 rounded-xl border-2 border-dashed border-slate-800 hover:border-cyan-500/50 flex flex-col items-center justify-center cursor-pointer transition-colors p-6 text-center"
              >
                <div className="w-12 h-12 rounded-full bg-slate-900 flex items-center justify-center text-slate-400 mb-2 group-hover:text-cyan-400">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <p className="text-xs font-semibold text-slate-300">
                  คลิกเพื่อเลือกรูปภาพ หรือ ลากไฟล์รูปมาวางที่นี่
                </p>
                <p className="text-[11px] text-slate-500 mt-1">
                  รองรับภาพท่อประปา, ข้องอ, คราบน้ำบนฝ้าเพดาน, เครื่องทำน้ำอุ่น, และผนังห้องน้ำ
                </p>
              </div>
            )}

            {/* Sample Case Studies Bar */}
            <div className="mt-4 pt-3 border-t border-slate-800">
              <span className="text-[11px] font-semibold text-slate-400 block mb-2">
                หรือเลือกเคสตัวอย่างสำหรับทดสอบทันที:
              </span>
              <div className="grid grid-cols-2 gap-2">
                {SAMPLE_CASES.map((sample) => (
                  <button
                    key={sample.id}
                    onClick={() => selectSampleCase(sample)}
                    className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-left transition-all"
                  >
                    <span className="text-[11px] font-bold text-slate-200 block truncate">
                      {sample.title}
                    </span>
                    <span className="text-[10px] text-cyan-400 truncate block">
                      {sample.location}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right 6 Cols: Context Parameters & Action */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              ข้อมูลบริบทของจุดตรวจสอบ
            </h3>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                ตำแหน่งจุดตรวจ / สุขภัณฑ์
              </label>
              <select
                value={locationContext}
                onChange={(e) => setLocationContext(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="ใต้อ่างล้างจาน / อ่างล้างหน้าห้องน้ำ">ใต้อ่างล้างจาน / อ่างล้างหน้าห้องน้ำ</option>
                <option value="ตู้ติดตั้งเครื่องทำน้ำอุ่น / หม้อต้ม">ตู้ติดตั้งเครื่องทำน้ำอุ่น / หม้อต้ม</option>
                <option value="ฝ้าเพดานยิปซัม / รอยคราบน้ำบนผนัง">ฝ้าเพดานยิปซัม / รอยคราบน้ำบนผนัง</option>
                <option value="บ่อพักปั๊มซัมเมิร์ส & ฐานรากอาคาร">บ่อพักปั๊มซัมเมิร์ส & ฐานรากอาคาร</option>
                <option value="ท่อน้ำทิ้งแอร์ HVAC & ถาดน้ำล้น">ท่อน้ำทิ้งแอร์ HVAC & ถาดน้ำล้น</option>
                <option value="ก๊อกน้ำสนามภายนอก / มาตรวัดน้ำหน้าบ้าน">ก๊อกน้ำสนามภายนอก / มาตรวัดน้ำหน้าบ้าน</option>
                <option value="ช่องชาร์ปท่อใต้พื้น / ใต้คานบ้าน">ช่องชาร์ปท่อใต้พื้น / ใต้คานบ้าน</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                บันทึกอาการและสิ่งที่ผู้ตรวจพบเห็น
              </label>
              <textarea
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                placeholder="เช่น สังเกตเห็นน้ำหยดทุกๆ 2-3 วินาทีเมื่อเปิดฝักบัวด้านบน มีกลิ่นอับชื้นจางๆ..."
                rows={3}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
            </div>

            {/* Run AI Diagnosis Button */}
            <button
              id="ai-visual-diagnose-btn"
              onClick={handleDiagnose}
              disabled={isAnalyzing || !selectedImage}
              className="w-full flex items-center justify-center space-x-2 py-3.5 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs tracking-wide shadow-lg shadow-cyan-500/25 transition-all disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAnalyzing ? 'กำลังประมวลผลและสแกนรอยรั่ว...' : 'วิเคราะห์ภาพถ่ายด้วย GEMINI AI'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* AI Forensic Diagnostic Report Card */}
      {diagnosisResult && (
        <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-500/40 shadow-2xl space-y-6">
          {/* Header Summary */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <div className="flex items-center space-x-2">
                <ShieldAlert className="w-5 h-5 text-cyan-400" />
                <h3 className="text-base font-bold text-white tracking-wide">
                  {diagnosisResult.leakType}
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                สาเหตุหลักของปัญหา: <span className="text-slate-200">{diagnosisResult.primaryRootCause}</span>
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                diagnosisResult.severity === 'Critical'
                  ? 'bg-rose-950 text-rose-300 border border-rose-600 animate-pulse'
                  : diagnosisResult.severity === 'High'
                  ? 'bg-amber-950 text-amber-300 border border-amber-600'
                  : 'bg-emerald-950 text-emerald-300 border border-emerald-600'
              }`}>
                ระดับความรุนแรง: {diagnosisResult.severity}
              </span>
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-700">
                ความมั่นใจ {diagnosisResult.confidenceScore}%
              </span>
            </div>
          </div>

          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center space-x-1.5 text-slate-400 mb-1">
                <Droplets className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-semibold uppercase text-[10px]">อัตราการสูญเสียน้ำ</span>
              </div>
              <strong className="text-white text-sm">{diagnosisResult.estimatedLossRate}</strong>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center space-x-1.5 text-slate-400 mb-1">
                <DollarSign className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-semibold uppercase text-[10px]">ผลกระทบทางการเงิน/ความเสียหาย</span>
              </div>
              <strong className="text-amber-300 text-sm">{diagnosisResult.estimatedFinancialImpact}</strong>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center space-x-1.5 text-slate-400 mb-1">
                <Wrench className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-semibold uppercase text-[10px]">ค่าวัสดุทำเอง (DIY)</span>
              </div>
              <strong className="text-emerald-300 text-sm">{diagnosisResult.costEstimates.diyMaterialCost}</strong>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center space-x-1.5 text-slate-400 mb-1">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-semibold uppercase text-[10px]">ค่าแรงช่างประปามืออาชีพ</span>
              </div>
              <strong className="text-indigo-300 text-sm">{diagnosisResult.costEstimates.licensedPlumberLaborCost}</strong>
            </div>
          </div>

          {/* Observed Visual Evidence & Safety Precautions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
              <h4 className="font-bold text-slate-200 flex items-center space-x-1.5">
                <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                <span>หลักฐานและสิ่งที่ตรวจพบจากภาพถ่าย</span>
              </h4>
              <ul className="space-y-1.5 text-slate-300 pl-2">
                {diagnosisResult.observedVisualEvidence?.map((obs, idx) => (
                  <li key={idx} className="flex items-start space-x-1.5">
                    <span className="text-cyan-400 mt-0.5">•</span>
                    <span>{obs}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-900/50 space-y-2">
              <h4 className="font-bold text-rose-300 flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>ข้อควรระวังเพื่อความปลอดภัยทันที</span>
              </h4>
              <ul className="space-y-1.5 text-rose-200 pl-2">
                {diagnosisResult.safetyPrecautions?.map((safe, idx) => (
                  <li key={idx} className="flex items-start space-x-1.5">
                    <span className="text-rose-400 mt-0.5">•</span>
                    <span>{safe}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Step-by-Step Plumbing Repair Plan */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3 text-xs">
            <h4 className="font-bold text-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center space-x-1.5">
                <Wrench className="w-4 h-4 text-cyan-400" />
                <span>ขั้นตอนและวิธีซ่อมแซมอย่างเป็นระบบ</span>
              </div>
              <span className="text-[10px] text-slate-400">
                เครื่องมือ & อุปกรณ์ที่แนะนำ: {diagnosisResult.recommendedToolsAndMaterials?.join(', ')}
              </span>
            </h4>

            <div className="space-y-2.5">
              {diagnosisResult.stepByStepRepairPlan?.map((step) => (
                <div key={step.step} className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-start space-x-3">
                  <div className="w-6 h-6 rounded-full bg-cyan-950 border border-cyan-700 text-cyan-300 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {step.step}
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex items-center space-x-2">
                      <strong className="text-white text-xs">{step.title}</strong>
                      <span className="px-1.5 py-0.2 rounded text-[9px] bg-slate-800 text-slate-300 border border-slate-700">
                        {step.diyDifficulty}
                      </span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">{step.instruction}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
