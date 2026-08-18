import React, { useState, useEffect, useRef } from 'react';
import { AcousticAnalysisResult } from '../types';
import { acousticSimulator, SyntheticLeakPreset } from '../utils/audioSynth';
import { 
  Mic, 
  MicOff, 
  Volume2, 
  VolumeX, 
  Activity, 
  Sparkles, 
  Info, 
  Sliders, 
  Radio, 
  Gauge, 
  ShieldCheck, 
  AlertCircle,
  Play,
  Square,
  HelpCircle
} from 'lucide-react';

interface AcousticDetectorProps {
  onSaveToHistory?: (item: any) => void;
}

export const AcousticDetector: React.FC<AcousticDetectorProps> = ({ onSaveToHistory }) => {
  // Audio state
  const [isMicListening, setIsMicListening] = useState<boolean>(false);
  const [activeSimulatorPreset, setActiveSimulatorPreset] = useState<SyntheticLeakPreset | null>(null);
  const [synthVolume, setSynthVolume] = useState<number>(0.6);
  
  // Pipeline Settings
  const [pipeMaterial, setPipeMaterial] = useState<string>('Copper (Type L 3/4")');
  const [fluidType, setFluidType] = useState<string>('Pressurized Potable Water (60 PSI)');
  const [bandpassFilterActive, setBandpassFilterActive] = useState<boolean>(true);
  const [gainBoost, setGainBoost] = useState<number>(1.5);

  // Live Metrics
  const [currentDb, setCurrentDb] = useState<number>(-70);
  const [peakDb, setPeakDb] = useState<number>(-70);
  const [dominantFreq, setDominantFreq] = useState<number>(0);
  const [spectralCentroid, setSpectralCentroid] = useState<number>(0);
  const [leakProbability, setLeakProbability] = useState<number>(0);
  const [dripBpm, setDripBpm] = useState<number | null>(null);

  // AI Diagnostic State
  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [aiResult, setAiResult] = useState<AcousticAnalysisResult | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Audio Context & Nodes Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const filterNodeRef = useRef<BiquadFilterNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Canvas Refs
  const spectrumCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveformCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Peak history for drip detection
  const energyHistoryRef = useRef<number[]>([]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMicrophone();
      acousticSimulator.stop();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  // Update Synth Volume
  const handleVolumeChange = (newVol: number) => {
    setSynthVolume(newVol);
    acousticSimulator.setVolume(newVol);
  };

  // Start Mic
  const startMicrophone = async () => {
    try {
      setErrorMsg(null);
      // Stop simulator if running
      if (activeSimulatorPreset) {
        acousticSimulator.stop();
        setActiveSimulatorPreset(null);
      }

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { 
          echoCancellation: false, 
          noiseSuppression: false, 
          autoGainControl: false 
        } 
      });
      micStreamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.8;
      analyserRef.current = analyser;

      const source = ctx.createMediaStreamSource(stream);
      sourceNodeRef.current = source;

      // Pipe listening bandpass filter (2kHz to 8kHz)
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(4500, ctx.currentTime);
      bandpass.Q.setValueAtTime(1.5, ctx.currentTime);
      filterNodeRef.current = bandpass;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainBoost, ctx.currentTime);
      gainNodeRef.current = gain;

      if (bandpassFilterActive) {
        source.connect(bandpass);
        bandpass.connect(gain);
      } else {
        source.connect(gain);
      }
      gain.connect(analyser);

      setIsMicListening(true);
      startVisualizationLoop();
    } catch (err: any) {
      console.error('Microphone error:', err);
      setErrorMsg('ไม่สามารถเข้าถึงไมโครโฟนได้ หรือยังไม่ได้รับอนุญาต คุณสามารถใช้ตัวจำลองเสียงท่อรั่ว (Synthetic Simulator) ด้านล่างเพื่อทดสอบได้ทันที');
    }
  };

  // Stop Mic
  const stopMicrophone = () => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setIsMicListening(false);
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    setCurrentDb(-70);
    setDominantFreq(0);
    setSpectralCentroid(0);
  };

  // Toggle Synthetic Sound Simulator
  const handleToggleSimulator = (preset: SyntheticLeakPreset) => {
    if (activeSimulatorPreset === preset) {
      acousticSimulator.stop();
      setActiveSimulatorPreset(null);
      if (!isMicListening) {
        if (animationFrameRef.current) {
          cancelAnimationFrame(animationFrameRef.current);
          animationFrameRef.current = null;
        }
      }
    } else {
      // If mic is running, stop it
      if (isMicListening) {
        stopMicrophone();
      }
      acousticSimulator.startPreset(preset, synthVolume);
      setActiveSimulatorPreset(preset);

      // Connect simulator context to analyser
      const simCtx = acousticSimulator.getContext();
      if (simCtx) {
        const analyser = simCtx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.8;
        analyserRef.current = analyser;
        startVisualizationLoop();
      }
    }
  };

  // Update Bandpass Filter dynamically
  useEffect(() => {
    if (filterNodeRef.current && sourceNodeRef.current && gainNodeRef.current && isMicListening) {
      sourceNodeRef.current.disconnect();
      if (bandpassFilterActive) {
        sourceNodeRef.current.connect(filterNodeRef.current);
        filterNodeRef.current.connect(gainNodeRef.current);
      } else {
        sourceNodeRef.current.connect(gainNodeRef.current);
      }
    }
  }, [bandpassFilterActive]);

  // Main Canvas & Metrics Loop
  const startVisualizationLoop = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    const render = () => {
      const analyser = analyserRef.current;
      if (!analyser) {
        animationFrameRef.current = requestAnimationFrame(render);
        return;
      }

      const bufferLength = analyser.frequencyBinCount;
      const freqData = new Uint8Array(bufferLength);
      const timeData = new Uint8Array(bufferLength);
      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);

      const sampleRate = audioCtxRef.current?.sampleRate || 48000;
      const binWidth = sampleRate / (2 * bufferLength);

      // 1. Calculate RMS and dB
      let sumSquares = 0;
      for (let i = 0; i < bufferLength; i++) {
        const val = (timeData[i] - 128) / 128;
        sumSquares += val * val;
      }
      const rms = Math.sqrt(sumSquares / bufferLength);
      const db = rms > 0 ? Math.max(-80, Math.min(0, 20 * Math.log10(rms))) : -80;
      setCurrentDb((prev) => Math.round(prev * 0.7 + db * 0.3));
      setPeakDb((prev) => Math.max(prev - 0.2, db));

      // 2. Dominant Freq & Spectral Centroid
      let maxVal = 0;
      let maxIndex = 0;
      let weightedSum = 0;
      let totalAmp = 0;
      let leakBandEnergy = 0; // 2kHz - 7.5kHz
      let lowBandEnergy = 0;  // 50Hz - 800Hz

      for (let i = 0; i < bufferLength; i++) {
        const amp = freqData[i];
        const freq = i * binWidth;
        if (amp > maxVal) {
          maxVal = amp;
          maxIndex = i;
        }
        weightedSum += freq * amp;
        totalAmp += amp;

        if (freq >= 2000 && freq <= 7500) {
          leakBandEnergy += amp;
        } else if (freq >= 50 && freq <= 800) {
          lowBandEnergy += amp;
        }
      }

      const domFreqHz = Math.round(maxIndex * binWidth);
      const centroidHz = totalAmp > 0 ? Math.round(weightedSum / totalAmp) : 0;
      setDominantFreq(domFreqHz);
      setSpectralCentroid(centroidHz);

      // 3. Compute Leak Probability Heuristic
      if (totalAmp > 100) {
        const ratio = leakBandEnergy / Math.max(1, totalAmp);
        const prob = Math.min(100, Math.round(ratio * 140 * (db > -55 ? 1.2 : 0.8)));
        setLeakProbability(prob);
      } else {
        setLeakProbability(0);
      }

      // 4. Draw Frequency Spectrum
      const specCanvas = spectrumCanvasRef.current;
      if (specCanvas) {
        const ctx = specCanvas.getContext('2d');
        if (ctx) {
          const width = specCanvas.width;
          const height = specCanvas.height;
          ctx.clearRect(0, 0, width, height);

          // Background Grid Lines
          ctx.strokeStyle = '#1e293b';
          ctx.lineWidth = 1;
          for (let y = 0; y < height; y += height / 4) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
          }

          // Highlight Leak Band Region (2kHz - 8kHz)
          const startX = (2000 / (sampleRate / 2)) * width;
          const endX = (8000 / (sampleRate / 2)) * width;
          ctx.fillStyle = 'rgba(6, 182, 212, 0.08)';
          ctx.fillRect(startX, 0, endX - startX, height);

          // Band label
          ctx.fillStyle = '#06b6d4';
          ctx.font = '9px monospace';
          ctx.fillText('CRITICAL LEAK BAND (2kHz - 8kHz)', startX + 4, 12);

          // Draw Spectrum Bars
          const barCount = 128;
          const step = Math.floor(bufferLength / barCount);
          const barWidth = width / barCount;

          for (let i = 0; i < barCount; i++) {
            const val = freqData[i * step];
            const barHeight = (val / 255) * height;
            const x = i * barWidth;
            const y = height - barHeight;
            const freq = (i * step) * binWidth;

            // Color gradient based on frequency & intensity
            if (freq >= 2000 && freq <= 8000 && val > 120) {
              ctx.fillStyle = '#f43f5e'; // High energy in leak band -> Rose
            } else if (freq >= 2000 && freq <= 8000) {
              ctx.fillStyle = '#06b6d4'; // Leak band normal -> Cyan
            } else if (val > 180) {
              ctx.fillStyle = '#10b981'; // Emerald
            } else {
              ctx.fillStyle = '#334155'; // Slate
            }

            ctx.fillRect(x, y, barWidth - 1, barHeight);
          }
        }
      }

      // 5. Draw Oscilloscope Waveform
      const waveCanvas = waveformCanvasRef.current;
      if (waveCanvas) {
        const ctx = waveCanvas.getContext('2d');
        if (ctx) {
          const width = waveCanvas.width;
          const height = waveCanvas.height;
          ctx.clearRect(0, 0, width, height);

          ctx.lineWidth = 2;
          ctx.strokeStyle = db > -40 ? '#f43f5e' : '#06b6d4';
          ctx.beginPath();

          const sliceWidth = width / bufferLength;
          let x = 0;

          for (let i = 0; i < bufferLength; i++) {
            const v = timeData[i] / 128.0;
            const y = (v * height) / 2;

            if (i === 0) {
              ctx.moveTo(x, y);
            } else {
              ctx.lineTo(x, y);
            }
            x += sliceWidth;
          }
          ctx.lineTo(width, height / 2);
          ctx.stroke();
        }
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);
  };

  // Run AI Acoustic Forensic Analysis with Gemini
  const handleRunAiAnalysis = async () => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const payload = {
        dominantFreqHz: dominantFreq || 3800,
        avgDecibels: currentDb,
        peakDecibels: peakDb,
        spectralCentroid: spectralCentroid || 4200,
        dripBpm: activeSimulatorPreset === 'drip-cadence' ? 100 : dripBpm,
        pipeMaterial,
        fluidType,
      };

      const res = await fetch('/api/acoustic-analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error('Acoustic analysis service error');
      }

      const data: AcousticAnalysisResult = await res.json();
      setAiResult(data);

      if (onSaveToHistory) {
        onSaveToHistory({
          id: 'acoustics-' + Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          mode: 'acoustic',
          title: data.acousticProfile || 'สแกนเสียงคลื่นความถี่ในท่อ',
          severity: data.leakProbability > 70 ? 'Critical' : data.leakProbability > 40 ? 'Moderate' : 'Low',
          summary: `${data.leakCharacteristic} ตรวจพบที่ความถี่ ${dominantFreq}Hz (${data.estimatedDistanceFeet})`,
        });
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg('เกิดข้อผิดพลาดในการวิเคราะห์ด้วย AI กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div id="acoustic-detector-panel" className="space-y-6">
      {/* Top Banner / Subhead */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900/80 border border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <Radio className="w-5 h-5 text-cyan-400" />
            <h2 className="text-base font-bold text-white tracking-wide">
              เครื่องตรวจฟังเสียงท่อรั่ว & สเปกตรัมความถี่สูง (Acoustic FFT)
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-semibold bg-cyan-950 text-cyan-300 border border-cyan-800/60 rounded">
              FFT 2048 BINS
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 max-w-2xl">
            ตรวจจับเสียงฟู่ของการรั่วซึมใต้แรงดัน (ย่าน 2kHz - 8kHz), เสียงน้ำกระแทกท่อ, คลื่นเสียงโพรงในระบบ และจังหวะหยดน้ำเป็นจังหวะ สามารถใช้ไมโครโฟนแนบท่อ หรือทดลองด้วยตัวจำลองเสียง
          </p>
        </div>

        {/* Mic Listen Toggle */}
        <div className="flex items-center space-x-3">
          <button
            id="toggle-mic-listening-btn"
            onClick={isMicListening ? stopMicrophone : startMicrophone}
            className={`flex items-center space-x-2 px-4 py-2.5 rounded-xl font-semibold text-xs tracking-wide transition-all shadow-md ${
              isMicListening
                ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30 animate-pulse'
                : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white shadow-cyan-500/25'
            }`}
          >
            {isMicListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{isMicListening ? 'หยุดฟังเสียง' : 'เปิดไมโครโฟนตรวจฟังสด'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-amber-950/50 border border-amber-800/60 text-amber-300 text-xs flex items-center space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-amber-400" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Grid: Visualizers & Live Telemetry Gauges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 8 Cols: Dual Visualizer Screens */}
        <div className="lg:col-span-8 space-y-4">
          {/* Spectrum Analyzer Screen */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 relative overflow-hidden shadow-inner">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Activity className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  สเปกตรัมความถี่เสียงแบบเรียลไทม์ (0 Hz - 24 kHz)
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setBandpassFilterActive(!bandpassFilterActive)}
                  className={`text-[10px] px-2.5 py-1 rounded font-medium border transition-colors ${
                    bandpassFilterActive
                      ? 'bg-cyan-950 text-cyan-300 border-cyan-800'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                  title="กรองเสียงฮัมรอบข้างออกและเน้นย่านความถี่เสียงรั่ว 2-8 kHz"
                >
                  {bandpassFilterActive ? '✓ ฟิลเตอร์กรอง 2-8kHz เปิดอยู่' : 'ฟิลเตอร์กรองเสียง ปิดอยู่'}
                </button>
              </div>
            </div>

            <canvas
              ref={spectrumCanvasRef}
              width={640}
              height={180}
              className="w-full h-44 bg-slate-950 rounded-xl border border-slate-800/80 shadow-inner block"
            />

            <div className="flex items-center justify-between mt-2 text-[10px] text-slate-500 font-mono">
              <span>0 Hz</span>
              <span>1 kHz</span>
              <span className="text-cyan-400 font-bold">4.5 kHz (ย่านเสียงรั่วเด่น)</span>
              <span>10 kHz</span>
              <span>20 kHz</span>
            </div>
          </div>

          {/* Oscilloscope Waveform Screen */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 relative shadow-inner">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Gauge className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  รูปคลื่นแรงดันเสียง (Time Domain Oscilloscope)
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">
                ระดับความดัง SPL: <strong className="text-white">{currentDb} dB</strong> | พีคสูงสุด: {peakDb.toFixed(1)} dB
              </span>
            </div>

            <canvas
              ref={waveformCanvasRef}
              width={640}
              height={90}
              className="w-full h-24 bg-slate-950 rounded-xl border border-slate-800/80 shadow-inner block"
            />
          </div>

          {/* Pipe & Fluid Configuration */}
          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                วัสดุท่อ & ขนาดหน้าตัด
              </label>
              <select
                value={pipeMaterial}
                onChange={(e) => setPipeMaterial(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value='ท่อทองแดง Copper (Type L 3/4")'>ท่อทองแดง Copper (Type L 3/4") - ส่งคลื่นเสียงเร็ว ชัดเจน</option>
                <option value='ท่อ PEX Barrier Tubing (1/2")'>ท่อ PEX Barrier Tubing (1/2") - ดูดซับเสียงสูง</option>
                <option value='ท่อ PVC Schedule 40 (1")'>ท่อ PVC ชั้นคุณภาพ (1") - ความถี่ปานกลาง</option>
                <option value='ท่อเหล็กอาบสังกะสี Galvanized (1-1/4")'>ท่อเหล็กกัลวาไนซ์ (1-1/4") - ก้องสะท้อนสูง</option>
                <option value='ท่อเหล็กหล่อระบายน้ำ Cast Iron (3")'>ท่อเหล็กหล่อ Cast Iron (3") - ย่านความถี่ต่ำ</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                ของไหลและสภาวะแรงดันในระบบ
              </label>
              <select
                value={fluidType}
                onChange={(e) => setFluidType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="น้ำประปามีแรงดันทั่วไป (60 PSI)">น้ำประปามีแรงดันทั่วไป (60 PSI)</option>
                <option value="ท่อน้ำร้อนแรงดันสูง (140°F / 50 PSI)">ท่อน้ำร้อนแรงดันสูง (140°F / 50 PSI)</option>
                <option value="ท่อน้ำยาแอร์ HVAC (R410A 250 PSI)">ท่อน้ำยาแอร์ HVAC (R410A 250 PSI)</option>
                <option value="ท่อก๊าซหุงต้ม / ก๊าซธรรมชาติ (0.5 PSI)">ท่อก๊าซหุงต้ม / ก๊าซธรรมชาติ (0.5 PSI)</option>
                <option value="ระบบท่อน้ำวน Boiler หม้อต้ม (18 PSI)">ระบบท่อน้ำวน Boiler หม้อต้ม (18 PSI)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Right 4 Cols: Live Telemetry Gauges & AI Diagnosis Action */}
        <div className="lg:col-span-4 space-y-4">
          {/* Real-Time Metrics Card */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center justify-between">
              <span>ตัวชี้วัดเสียงสด (Telemetry)</span>
              <span className={`w-2 h-2 rounded-full ${isMicListening || activeSimulatorPreset ? 'bg-emerald-400 animate-pulse' : 'bg-slate-600'}`} />
            </h3>

            {/* Leak Probability Meter */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-400 font-medium">ความน่าจะเป็นของการรั่ว:</span>
                <span className={`font-bold ${leakProbability > 65 ? 'text-rose-400' : leakProbability > 30 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {leakProbability}%
                </span>
              </div>
              <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className={`h-full transition-all duration-300 ${
                    leakProbability > 65
                      ? 'bg-gradient-to-r from-amber-500 to-rose-500'
                      : leakProbability > 30
                      ? 'bg-gradient-to-r from-cyan-500 to-amber-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{ width: `${Math.max(4, leakProbability)}%` }}
                />
              </div>
            </div>

            {/* Metric Rows */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">ความถี่เด่น (Dominant)</span>
                <strong className="text-white text-sm font-mono">{dominantFreq} Hz</strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">จุดศูนย์ถ่วงความถี่ (Centroid)</span>
                <strong className="text-white text-sm font-mono">{spectralCentroid} Hz</strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">ความดังเฉลี่ย (SPL)</span>
                <strong className="text-white text-sm font-mono">{currentDb} dB</strong>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-semibold block">ระดับเสียงพีคค้าง (Peak)</span>
                <strong className="text-white text-sm font-mono">{peakDb.toFixed(1)} dB</strong>
              </div>
            </div>

            {/* AI Forensic Analysis Trigger */}
            <button
              id="ai-acoustic-analyze-btn"
              onClick={handleRunAiAnalysis}
              disabled={isAnalyzing}
              className="w-full flex items-center justify-center space-x-2 py-3 rounded-xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs tracking-wide shadow-lg shadow-cyan-500/20 transition-all disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAnalyzing ? 'กำลังประมวลผลความถี่เสียง...' : 'วิเคราะห์ด้วย AI สรุปผลนิติวิศวกรรม'}</span>
            </button>
          </div>

          {/* Synthetic Audio Leak Presets (Instant Interactive Testing) */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center space-x-1.5">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>จำลองเสียงฟู่ของท่อรั่ว (Synthetic Audio)</span>
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              ไม่มีท่อรั่วจริงให้ทดสอบ? สังเคราะห์เสียงฟิสิกส์คลื่นเสียงท่อจริงเพื่อทดสอบระบบได้ทันที:
            </p>

            <div className="space-y-1.5">
              <button
                onClick={() => handleToggleSimulator('high-pressure-hiss')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  activeSimulatorPreset === 'high-pressure-hiss'
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50'
                    : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                <span>⚡ เสียงฟู่รูรั่วขนาดเล็กแรงดันสูง (4.2 kHz)</span>
                {activeSimulatorPreset === 'high-pressure-hiss' ? <Square className="w-3 h-3 text-rose-400" /> : <Play className="w-3 h-3 text-cyan-400" />}
              </button>

              <button
                onClick={() => handleToggleSimulator('drip-cadence')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  activeSimulatorPreset === 'drip-cadence'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/50'
                    : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                <span>💧 เสียงน้ำหยดกระทบพื้นผิวเป็นจังหวะ (100 BPM)</span>
                {activeSimulatorPreset === 'drip-cadence' ? <Square className="w-3 h-3 text-amber-400" /> : <Play className="w-3 h-3 text-cyan-400" />}
              </button>

              <button
                onClick={() => handleToggleSimulator('joint-seep')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  activeSimulatorPreset === 'joint-seep'
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/50'
                    : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                <span>🌊 เสียงน้ำซึมผ่านข้อต่อหลวม (800 Hz)</span>
                {activeSimulatorPreset === 'joint-seep' ? <Square className="w-3 h-3 text-cyan-400" /> : <Play className="w-3 h-3 text-cyan-400" />}
              </button>

              <button
                onClick={() => handleToggleSimulator('cavitation')}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                  activeSimulatorPreset === 'cavitation'
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/50'
                    : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800'
                }`}
              >
                <span>🌀 เสียงโพรงอากาศในใบพัดปั๊มน้ำ (Cavitation)</span>
                {activeSimulatorPreset === 'cavitation' ? <Square className="w-3 h-3 text-indigo-400" /> : <Play className="w-3 h-3 text-cyan-400" />}
              </button>
            </div>

            {/* Volume slider */}
            <div className="pt-2 border-t border-slate-800 flex items-center space-x-2 text-xs">
              <Volume2 className="w-3.5 h-3.5 text-slate-400" />
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={synthVolume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
              />
              <span className="text-[10px] text-slate-400 font-mono">{Math.round(synthVolume * 100)}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Acoustic Diagnostic Result Card */}
      {aiResult && (
        <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-950 border border-cyan-500/30 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div className="flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-bold text-white tracking-wide">
                รายงานผลการวิเคราะห์คลื่นเสียง (AI Acoustic Diagnostic)
              </h3>
            </div>
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-cyan-950 text-cyan-300 border border-cyan-700">
                {aiResult.acousticProfile}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                aiResult.leakProbability > 70
                  ? 'bg-rose-950 text-rose-300 border border-rose-700'
                  : 'bg-emerald-950 text-emerald-300 border border-emerald-700'
              }`}>
                ความมั่นใจ {aiResult.leakProbability}%
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-semibold uppercase block">ลักษณะการรั่ว</span>
              <strong className="text-white text-sm">{aiResult.leakCharacteristic}</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-semibold uppercase block">ระยะห่างโดยประมาณ</span>
              <strong className="text-cyan-300 text-sm">{aiResult.estimatedDistanceFeet}</strong>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <span className="text-[10px] text-slate-400 font-semibold uppercase block">การเทียบเคียงชนิดท่อ</span>
              <strong className="text-slate-200">{pipeMaterial}</strong>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800/80 space-y-2 text-xs">
            <div>
              <span className="font-semibold text-slate-300">การตีความแถบความถี่: </span>
              <span className="text-slate-400 leading-relaxed">{aiResult.frequencyBandInterpretation}</span>
            </div>
            <div className="pt-2 border-t border-slate-800">
              <span className="font-semibold text-cyan-300">คำแนะนำในการเข้าตรวจจุดเกิดเหตุ: </span>
              <span className="text-slate-300 leading-relaxed">{aiResult.recommendedAcousticAction}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
