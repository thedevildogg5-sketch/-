import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '25mb' }));

// Lazy Google GenAI Client
let genAIClient: GoogleGenAI | null = null;
function getGenAI(): GoogleGenAI {
  if (!genAIClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn('GEMINI_API_KEY not set. Mock/Fallback responses will be used if needed.');
    }
    genAIClient = new GoogleGenAI({
      apiKey: apiKey || 'dummy-key',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return genAIClient;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Visual Leak Inspection endpoint
app.post('/api/diagnose-image', async (req, res) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', locationContext, notes } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: 'จำเป็นต้องระบุข้อมูลรูปภาพ' });
    }

    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+-]+;base64,/, '');

    const prompt = `You are a certified master plumber, building forensic inspector, and non-destructive testing (NDT) leak detection expert.
Analyze this submitted inspection photograph for evidence of leaks, moisture intrusion, pipe degradation, condensation, pooling water, or corrosion.

Location / Context provided by user: "${locationContext || 'ระบบประปาที่พักอาศัย / อาคารพาณิชย์'}"
User Notes: "${notes || 'ไม่มี'}"

CRITICAL INSTRUCTION: All descriptions, observations, explanations, safety precautions, tool names, and step-by-step instructions MUST be written in fluent, professional THAI language (ภาษาไทย) (with common technical English terms in parentheses where helpful).

Perform a forensic assessment and output ONLY a valid JSON object matching this schema:
{
  "leakDetected": boolean,
  "confidenceScore": number (0 to 100),
  "leakType": "string in Thai (เช่น รูรั่วขนาดเข็มบนท่อทองแดง (Pinhole Leak), รอยต่อท่อ PEX หลุดหลวม, รอยซึมท่อระบายน้ำ PVC, ถังเครื่องทำน้ำอุ่นรั่ว, น้ำรั่วซึมฝ้าเพดาน, น้ำล้นท่อแอร์ HVAC, ไม่พบรอยรั่วที่ชัดเจน)",
  "severity": "Critical" | "High" | "Moderate" | "Low" | "None",
  "urgencyLevel": "Immediate Action Required" | "Address Within 24 Hours" | "Monitor / Schedule Maintenance" | "Normal / Clear",
  "observedVisualEvidence": [
    "string in Thai (คำอธิบายหลักฐานภาพ เช่น คราบสนิมเขียวบนทองแดง, ทิศทางหยดน้ำ, สีฝ้าเพดานโป่งพอง, คราบน้ำเป็นวง, น้ำขังบนพื้นไม้ ฯลฯ)"
  ],
  "estimatedLossRate": "string in Thai (เช่น ~5.5 ลิตร/ชม., 30 หยด/นาที หรือ เล็กน้อยมาก)",
  "estimatedFinancialImpact": "string in Thai (เช่น ประมาณ 350-900 บาท/เดือน จากค่าน้ำสูญเสียและเสี่ยงเกิดเชื้อรา)",
  "primaryRootCause": "string in Thai (คำอธิบายทางเทคนิคสั้นๆ ถึงสาเหตุการรั่วซึม)",
  "safetyPrecautions": [
    "string in Thai (เช่น ปิดวาล์วน้ำหลักทันที, สับเบรกเกอร์ตัดไฟหากอยู่ใกล้สายไฟ, เปิดหน้าต่างระบายอากาศ)"
  ],
  "stepByStepRepairPlan": [
    {
      "step": number,
      "title": "string in Thai",
      "instruction": "string in Thai",
      "diyDifficulty": "Easy" | "Intermediate" | "Advanced / Pro Plumber"
    }
  ],
  "recommendedToolsAndMaterials": [
    "string in Thai (เช่น ข้อต่อสวมเร็ว SharkBite 3/4 นิ้ว, คัตเตอร์ตัดท่อ, ผ้าทรายขัดท่อ, เทปพันเกลียว PTFE, เครื่องวัดความชื้น)"
  ],
  "costEstimates": {
    "diyMaterialCost": "string in Thai (เช่น 150 - 450 บาท)",
    "licensedPlumberLaborCost": "string in Thai (เช่น 800 - 2,500 บาท)"
  }
}
Output strictly pure JSON, no markdown code fence ticks.`;

    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: {
        parts: [
          {
            inlineData: {
              data: cleanBase64,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
      },
    });

    const responseText = response.text || '{}';
    let parsed;
    try {
      parsed = JSON.parse(responseText.trim());
    } catch {
      // Regex cleanup fallback
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('Failed to parse Gemini JSON output');
      }
    }

    res.json(parsed);
  } catch (error: any) {
    console.error('Error diagnosing image:', error);
    res.status(500).json({
      error: error?.message || 'Failed to complete visual leak diagnosis.',
    });
  }
});

// Acoustic Spectrum AI Analysis endpoint
app.post('/api/acoustic-analyze', async (req, res) => {
  try {
    const { dominantFreqHz, avgDecibels, peakDecibels, spectralCentroid, dripBpm, pipeMaterial, fluidType } = req.body;

    const prompt = `You are an acoustic leak detection engineer specializing in listening sticks, ground microphones, correlation loggers, and ultrasonic leak detectors.
Analyze the following acoustic frequency and amplitude data collected from an acoustic sensor or microphone touching or near a pipe/vessel:

- Dominant Frequency: ${dominantFreqHz} Hz
- Average Sound Level: ${avgDecibels} dB
- Peak Sound Level: ${peakDecibels} dB
- Spectral Centroid: ${spectralCentroid} Hz
- Periodic Drip / Pulse Cadence: ${dripBpm ? dripBpm + ' BPM' : 'เสียงต่อเนื่อง (ไม่มีจังหวะหยดซ้ำ)'}
- Pipe Material: ${pipeMaterial || 'ท่อทองแดง / PEX / PVC'}
- Fluid Type: ${fluidType || 'น้ำประปามีแรงดัน (50-70 PSI)'}

CRITICAL INSTRUCTION: All descriptions and recommendations MUST be written in fluent, professional THAI language (ภาษาไทย).

Provide a forensic acoustic diagnosis as a strict JSON object:
{
  "acousticProfile": "string in Thai (เช่น เสียงฟู่รูรั่วแรงดันสูง (High-Pressure Hiss), เสียงน้ำกระเพื่อมตามรอยซึม, เสียงหยดกระทบผิวเป็นจังหวะ, เสียงค้อนน้ำกระแทก (Water Hammer), หรือ เสียงรบกวนพื้นหลังปกติ)",
  "leakProbability": number (0 to 100),
  "frequencyBandInterpretation": "string in Thai (คำอธิบายความถี่ ${dominantFreqHz}Hz และค่า Centroid ${spectralCentroid}Hz บ่งบอกถึงอะไร)",
  "leakCharacteristic": "Orifice Spray" | "Pinhole Jet" | "Drip Impact" | "Joint Seepage" | "No Leak Detected",
  "estimatedDistanceFeet": "string in Thai (เช่น ภายในระยะ 0.3 - 1 เมตรจากจุดสัมผัส)",
  "recommendedAcousticAction": "string in Thai (เช่น นำอุปกรณ์ตรวจฟังแนบตามแนวท่อทุกระยะ 1 เมตร มุ่งหน้าไปยังจุดมาตรวัดน้ำเพื่อตีกรอบจุดรั่ว)"
}
Output strictly pure JSON.`;

    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text?.trim() || '{}');
    res.json(parsed);
  } catch (error: any) {
    console.error('Error in acoustic analysis:', error);
    res.status(500).json({
      error: error?.message || 'Failed to complete acoustic analysis.',
    });
  }
});

// Plumbing & Leak Troubleshooting Chat
app.post('/api/troubleshoot-chat', async (req, res) => {
  try {
    const { messages, currentContext } = req.body;

    const systemInstruction = `คุณคือ "LeakGuard AI" ผู้เชี่ยวชาญด้านงานประปาระดับมาสเตอร์และผู้ตรวจสอบอาคารมืออาชีพ
หน้าที่ของคุณคือให้คำแนะนำผู้ใช้ภาษาไทยเกี่ยวกับการตัดน้ำฉุกเฉิน, การค้นหาจุดท่อรั่วด้วยคลื่นเสียง, การตรวจคราบความชื้น, และวิธีซ่อมแซมท่อประปา (ทั้งแบบทำเอง DIY และงานที่ต้องใช้ช่างมืออาชีพ)
ตอบคำถามอย่างกระชับ ตรงประเด็น ปลอดภัย เป็นระบบ มีหัวข้อย่อยและเน้นข้อความสำคัญ ตอบเป็นภาษาไทยที่สุภาพ เข้าใจง่าย และถูกต้องตามหลักวิศวกรรมสุขาภิบาล
บริบทปัจจุบัน: ${JSON.stringify(currentContext || {})}`;

    const formattedContents = (messages || []).map((m: any) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));

    const ai = getGenAI();
    const response = await ai.models.generateContent({
      model: 'gemini-3.7-flash',
      contents: formattedContents,
      config: {
        systemInstruction,
      },
    });

    res.json({
      reply: response.text || 'พร้อมให้คำปรึกษาและวิเคราะห์ปัญหาท่อรั่วครับ',
    });
  } catch (error: any) {
    console.error('Error in troubleshooting chat:', error);
    res.status(500).json({ error: error?.message || 'Chat assistant error' });
  }
});

// Vite middleware in dev or static files in production
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Leak Detector Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
