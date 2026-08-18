import React, { useState } from 'react';
import { ChatMessage } from '../types';
import { 
  ShieldAlert, 
  AlertTriangle, 
  Send, 
  Sparkles, 
  CheckCircle2, 
  PhoneCall, 
  Flame, 
  Droplets, 
  Zap, 
  ChevronRight,
  HelpCircle,
  RotateCcw
} from 'lucide-react';

const EMERGENCY_PROTOCOLS = [
  {
    id: 'main-water',
    title: '1. การปิดวาล์วน้ำหลักทั้งอาคาร (Main Water Shutoff)',
    icon: Droplets,
    iconColor: 'text-cyan-400',
    urgency: 'ด่วนมาก',
    steps: [
      'ค้นหาวาล์วหลัก: มักอยู่บริเวณมิเตอร์หน้าบ้าน ใกล้ปั๊มน้ำ/แท็งก์น้ำ หรือจุดท่อเมนเข้าบ้าน',
      'บอลวาล์ว (ด้ามโยก): บิดด้ามจับ 90 องศาให้ตั้งฉากกับแนวท่อ',
      'เกทวาล์ว/ประตูน้ำ (พวงมาลัยกลม): หมุนตามเข็มนาฬิกาจนสุดให้แน่นสนิท',
      'เปิดก๊อกน้ำจุดต่ำสุดในบ้าน (เช่น ก๊อกสนามหน้าบ้าน) เพื่อระบายแรงดันและน้ำค้างท่อออก',
    ],
  },
  {
    id: 'gas-leak',
    title: '2. กลิ่นก๊าซหุงต้ม/ก๊าซรั่ว (กลิ่นเหม็นฉุน)',
    icon: Flame,
    iconColor: 'text-rose-400',
    urgency: 'วิกฤตอันตราย',
    steps: [
      'อพยพออกจากพื้นที่ทันที: ห้ามเปิด/ปิดสวิตช์ไฟ ห้ามใช้โทรศัพท์ในบ้าน ห้ามจุดไฟเด็ดขาด',
      'หากปลอดภัยและอยู่ใกล้ทางออก: หมุนปิดวาล์วที่หัวถังก๊าซทันที',
      'เปิดประตู/หน้าต่างทิ้งไว้เพื่อระบายอากาศขณะออกจากบ้าน',
      'โทรแจ้งสายด่วนกู้ภัย 199 หรือช่างก๊าซเมื่อออกมานอกอาคารที่ปลอดภัยแล้ว',
    ],
  },
  {
    id: 'water-heater',
    title: '3. เครื่องทำน้ำอุ่น/หม้อต้มรั่วหรือแรงดันเกิน',
    icon: Zap,
    iconColor: 'text-amber-400',
    urgency: 'ด่วนมาก',
    steps: [
      'ปิดสต็อปวาล์วน้ำเข้าเครื่องทำน้ำอุ่นทันที',
      'สับเบรกเกอร์ (Breaker/ELCB) ของเครื่องทำน้ำอุ่นในตู้ไฟลงทันที เพื่อตัดไฟฟ้าป้องกันไฟดูด',
      'หากเป็นหม้อต้มแก๊ส: หมุนปุ่มควบคุมแก๊สไปที่ตำแหน่ง OFF',
      'หากมีน้ำรั่วจำนวนมาก ให้ใช้ผ้าขนหนูซับและระบายน้ำลงท่อระบายน้ำ',
    ],
  },
];

const SUGGESTED_QUESTIONS = [
  'วิธีใช้แคลมป์รัดท่อซ่อมรอยรั่วท่อชั่วคราวทำอย่างไร?',
  'วาล์วน้ำหลักของบ้านมักจะติดตั้งอยู่ตรงไหน?',
  'ฝ้าเพดานบวมน้ำและมีน้ำหยด ควรแก้ไขเบื้องต้นอย่างไร?',
  'จะตรวจสอบได้อย่างไรว่าน้ำรั่วที่ท่อจ่ายน้ำหรือท่อน้ำทิ้ง?',
];

export const EmergencyTriage: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'assistant',
      content:
        '👋 สวัสดีครับ! ผมคือ **LeakGuard AI** ผู้ช่วยวิศวกรประปาและผู้เชี่ยวชาญระบบอาคารอัจฉริยะ พร้อมให้คำแนะนำฉุกเฉินตลอด 24 ชั่วโมง ไม่ว่าจะเป็นท่อแตกฉุกเฉินหรือวิธีซ่อมแซมเบื้องต้น สอบถามได้เลยครับ',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputText, setInputText] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [activeProtocol, setActiveProtocol] = useState<string>('main-water');

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    const userMsg: ChatMessage = {
      id: 'user-' + Date.now(),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInputText('');
    setIsSending(true);

    try {
      const res = await fetch('/api/troubleshoot-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages, userMsg].map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!res.ok) throw new Error('Chat service error');

      const data = await res.json();
      const botMsg: ChatMessage = {
        id: 'ai-' + Date.now(),
        role: 'assistant',
        content: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: 'err-' + Date.now(),
        role: 'assistant',
        content: '⚠️ เกิดข้อผิดพลาดในการเชื่อมต่อ หากเป็นกรณีฉุกเฉินน้ำรั่วรุนแรง ให้รีบปิดวาล์วน้ำหลักของบ้านทันที และติดต่อช่างประปาฉุกเฉิน',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div id="emergency-triage-panel" className="space-y-6">
      {/* Top Emergency Banner */}
      <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-900 border border-rose-800/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
            <h2 className="text-base font-bold text-white tracking-wide">
              ศูนย์รับมือเหตุฉุกเฉิน & ผู้ช่วยช่างประปา AI (Emergency Triage)
            </h2>
            <span className="px-2 py-0.5 text-[10px] font-bold bg-rose-900/80 text-rose-200 border border-rose-700 rounded-full">
              ช่วยเหลือตลอด 24 ชม.
            </span>
          </div>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            ปฏิบัติตามขั้นตอนระงับเหตุด่วนเพื่อป้องกันความเสียหายต่อตัวบ้านและทรัพย์สิน หรือปรึกษาช่างประปา AI เพื่อขอคำแนะนำทีละขั้นตอน
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 5 Cols: Emergency Action Checklists */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
              ขั้นตอนตัดระบบฉุกเฉินเร่งด่วน
            </h3>

            {/* Protocol Tabs */}
            <div className="space-y-2">
              {EMERGENCY_PROTOCOLS.map((proto) => {
                const IconComponent = proto.icon;
                const isSelected = activeProtocol === proto.id;

                return (
                  <div
                    key={proto.id}
                    onClick={() => setActiveProtocol(proto.id)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-slate-950 border-cyan-500/60 shadow-md shadow-cyan-950/40'
                        : 'bg-slate-950/50 border-slate-800/80 hover:bg-slate-950'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2.5">
                        <IconComponent className={`w-4 h-4 ${proto.iconColor}`} />
                        <span className="text-xs font-bold text-white">{proto.title}</span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                        proto.urgency === 'วิกฤตอันตราย' ? 'bg-rose-950 text-rose-300 border border-rose-700' : 'bg-amber-950 text-amber-300 border border-amber-700'
                      }`}>
                        {proto.urgency}
                      </span>
                    </div>

                    {isSelected && (
                      <div className="mt-3 pt-3 border-t border-slate-800 space-y-2 text-xs text-slate-300">
                        {proto.steps.map((step, idx) => (
                          <div key={idx} className="flex items-start space-x-2">
                            <span className="text-cyan-400 font-bold font-mono text-[10px] mt-0.5">
                              {idx + 1}.
                            </span>
                            <span className="text-[11px] leading-relaxed">{step}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right 7 Cols: Interactive AI Master Plumber Chat */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col h-[520px]">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-full bg-cyan-950 border border-cyan-700 flex items-center justify-center text-cyan-400">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">ช่างประปาผู้เชี่ยวชาญ LeakGuard AI</h3>
                  <span className="text-[10px] text-emerald-400 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    พร้อมให้คำปรึกษาตลอด 24 ชม.
                  </span>
                </div>
              </div>

              <button
                onClick={() => setMessages([messages[0]])}
                className="text-slate-400 hover:text-slate-200 text-xs p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
                title="ล้างประวัติการสนทนา"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Chat Messages Body */}
            <div className="flex-1 overflow-y-auto py-3 space-y-3 pr-1 text-xs">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-cyan-600 text-white rounded-tr-none'
                        : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-tl-none space-y-1'
                    }`}
                  >
                    <div className="whitespace-pre-wrap">{m.content}</div>
                    <div className={`text-[9px] mt-1 font-mono ${m.role === 'user' ? 'text-cyan-200' : 'text-slate-500'} text-right`}>
                      {m.timestamp}
                    </div>
                  </div>
                </div>
              ))}
              {isSending && (
                <div className="flex justify-start">
                  <div className="bg-slate-950 border border-slate-800 text-slate-400 text-xs rounded-2xl rounded-tl-none p-3 flex items-center space-x-2">
                    <Sparkles className="w-3.5 h-3.5 animate-spin text-cyan-400" />
                    <span>กำลังวิเคราะห์แผนผังระบบท่อและประมวลผลคำแนะนำ...</span>
                  </div>
                </div>
              )}
            </div>

            {/* Suggested Prompt Pills */}
            <div className="py-2 border-t border-slate-800/80 overflow-x-auto scrollbar-none flex items-center space-x-1.5">
              {SUGGESTED_QUESTIONS.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendMessage(q)}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[10px] text-slate-300 whitespace-nowrap transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Chat Input Bar */}
            <div className="pt-2 flex items-center space-x-2">
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSendMessage();
                }}
                placeholder="สอบถามตำแหน่งวาล์ว, การตัดต่อท่อ PVC/PEX/ทองแดง, แคลมป์รัดท่อ..."
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <button
                onClick={() => handleSendMessage()}
                disabled={isSending || !inputText.trim()}
                className="p-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-xs shadow-md shadow-cyan-600/30 transition-colors disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
