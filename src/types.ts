export type DetectionMode = 'acoustic' | 'visual' | 'pressure' | 'zones' | 'triage';

export interface VisualDiagnosisResult {
  leakDetected: boolean;
  confidenceScore: number;
  leakType: string;
  severity: 'Critical' | 'High' | 'Moderate' | 'Low' | 'None';
  urgencyLevel: string;
  observedVisualEvidence: string[];
  estimatedLossRate: string;
  estimatedFinancialImpact: string;
  primaryRootCause: string;
  safetyPrecautions: string[];
  stepByStepRepairPlan: Array<{
    step: number;
    title: string;
    instruction: string;
    diyDifficulty: 'Easy' | 'Intermediate' | 'Advanced / Pro Plumber';
  }>;
  recommendedToolsAndMaterials: string[];
  costEstimates: {
    diyMaterialCost: string;
    licensedPlumberLaborCost: string;
  };
}

export interface AcousticAnalysisResult {
  acousticProfile: string;
  leakProbability: number;
  frequencyBandInterpretation: string;
  leakCharacteristic: 'Orifice Spray' | 'Pinhole Jet' | 'Drip Impact' | 'Joint Seepage' | 'No Leak Detected';
  estimatedDistanceFeet: string;
  recommendedAcousticAction: string;
}

export interface ZoneSensor {
  id: string;
  name: string;
  location: string;
  status: 'normal' | 'warning' | 'critical' | 'offline';
  moistureDetected: boolean;
  pressurePsi: number;
  flowGpm: number;
  acousticDbfs: number;
  lastUpdated: string;
  valveOpen: boolean;
}

export interface InspectionHistoryItem {
  id: string;
  timestamp: string;
  mode: 'visual' | 'acoustic' | 'pressure';
  title: string;
  severity: 'Critical' | 'High' | 'Moderate' | 'Low' | 'None';
  summary: string;
  imageUrl?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}
