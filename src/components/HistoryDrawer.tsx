import React from 'react';
import { InspectionHistoryItem } from '../types';
import { 
  History, 
  X, 
  Trash2, 
  Download, 
  Radio, 
  Camera, 
  Gauge, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: InspectionHistoryItem[];
  onClearHistory: () => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  history,
  onClearHistory,
}) => {
  if (!isOpen) return null;

  const exportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(history, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `leak-detector-logs-${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <History className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-white text-sm">ประวัติการตรวจเช็ก & บันทึกเทเลเมทรี</h3>
          </div>

          <div className="flex items-center space-x-2">
            {history.length > 0 && (
              <>
                <button
                  onClick={exportJson}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
                  title="ส่งออกไฟล์บันทึก JSON"
                >
                  <Download className="w-4 h-4" />
                </button>
                <button
                  onClick={onClearHistory}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900 text-slate-300 hover:text-white text-xs transition-colors"
                  title="ล้างประวัติทั้งหมด"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs">
              ยังไม่มีประวัติการบันทึกผล สามารถเริ่มบันทึกจากการสแกนเสียงคลื่นความถี่ การตรวจวิเคราะห์ภาพถ่าย AI หรือการทดสอบแรงดันตก
            </div>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    {item.mode === 'acoustic' && <Radio className="w-3.5 h-3.5 text-cyan-400" />}
                    {item.mode === 'visual' && <Camera className="w-3.5 h-3.5 text-cyan-400" />}
                    {item.mode === 'pressure' && <Gauge className="w-3.5 h-3.5 text-cyan-400" />}
                    <strong className="text-white">{item.title}</strong>
                  </div>
                  <span className="text-[10px] text-slate-500 font-mono">{item.timestamp}</span>
                </div>

                <p className="text-slate-400 text-[11px] leading-relaxed">{item.summary}</p>

                <div className="flex items-center justify-between pt-1 border-t border-slate-900">
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    item.severity === 'Critical' || item.severity === 'วิกฤต'
                      ? 'bg-rose-950 text-rose-300 border border-rose-800'
                      : item.severity === 'High' || item.severity === 'ปานกลาง' || item.severity === 'สูง'
                      ? 'bg-amber-950 text-amber-300 border border-amber-800'
                      : 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  }`}>
                    ระดับ: {item.severity}
                  </span>

                  {item.imageUrl && (
                    <span className="text-[10px] text-cyan-400">แนบภาพถ่าย</span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
