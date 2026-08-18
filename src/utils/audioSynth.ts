// Web Audio Synthesizer for Pipe Acoustic Leak Emulation

export type SyntheticLeakPreset = 'high-pressure-hiss' | 'drip-cadence' | 'joint-seep' | 'cavitation' | 'quiet-ambient';

export class AcousticLeakSimulator {
  private ctx: AudioContext | null = null;
  private isRunning: boolean = false;
  private noiseNode: AudioNode | null = null;
  private filterNode: BiquadFilterNode | null = null;
  private gainNode: GainNode | null = null;
  private timerId: number | null = null;

  public init(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public getContext(): AudioContext | null {
    return this.ctx;
  }

  public startPreset(preset: SyntheticLeakPreset, masterGainValue: number = 0.6) {
    this.stop();
    const ctx = this.init();
    this.isRunning = true;

    this.gainNode = ctx.createGain();
    this.gainNode.gain.setValueAtTime(masterGainValue, ctx.currentTime);
    this.gainNode.connect(ctx.destination);

    if (preset === 'high-pressure-hiss') {
      // White noise through high-pass and resonant bandpass around 3.5kHz - 6kHz (classic pinhole water jet)
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;
      whiteNoise.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.setValueAtTime(4200, ctx.currentTime);
      bandpass.Q.setValueAtTime(3.0, ctx.currentTime);

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.setValueAtTime(2500, ctx.currentTime);

      whiteNoise.connect(bandpass);
      bandpass.connect(highpass);
      highpass.connect(this.gainNode);

      whiteNoise.start();
      this.noiseNode = whiteNoise;
      this.filterNode = bandpass;
    } else if (preset === 'drip-cadence') {
      // Periodic water droplet impact pulses with resonant sine & bandpassed noise
      const intervalMs = 600; // ~100 BPM
      const playDrip = () => {
        if (!this.isRunning || !this.ctx || !this.gainNode) return;
        const now = this.ctx.currentTime;

        const osc = this.ctx.createOscillator();
        const dripGain = this.ctx.createGain();

        // Frequency drop characteristic of water droplet
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, now);
        osc.frequency.exponentialRampToValueAtTime(450, now + 0.08);

        dripGain.gain.setValueAtTime(0.8, now);
        dripGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

        osc.connect(dripGain);
        dripGain.connect(this.gainNode);

        osc.start(now);
        osc.stop(now + 0.1);
      };

      playDrip();
      this.timerId = window.setInterval(playDrip, intervalMs);
    } else if (preset === 'joint-seep') {
      // Low rumble bubbling seep noise (pinkish low-pass turbulence)
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        output[i] = (b0 + b1 + b2 + white * 0.5362) * 0.11;
      }

      const pinkSource = ctx.createBufferSource();
      pinkSource.buffer = buffer;
      pinkSource.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.setValueAtTime(800, ctx.currentTime);

      pinkSource.connect(lowpass);
      lowpass.connect(this.gainNode);
      pinkSource.start();
      this.noiseNode = pinkSource;
    } else if (preset === 'cavitation') {
      // Harsh fluctuating acoustic cavitation bursts
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * (Math.random() > 0.85 ? 1.5 : 0.2);
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2800, ctx.currentTime);
      bp.Q.setValueAtTime(2.0, ctx.currentTime);

      src.connect(bp);
      bp.connect(this.gainNode);
      src.start();
      this.noiseNode = src;
    } else {
      // Quiet ambient room noise
      const bufferSize = ctx.sampleRate;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = (Math.random() * 2 - 1) * 0.02;
      }
      const amb = ctx.createBufferSource();
      amb.buffer = buffer;
      amb.loop = true;
      amb.connect(this.gainNode);
      amb.start();
      this.noiseNode = amb;
    }
  }

  public setVolume(val: number) {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime);
    }
  }

  public stop() {
    this.isRunning = false;
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.noiseNode) {
      try {
        (this.noiseNode as AudioScheduledSourceNode).stop?.();
        this.noiseNode.disconnect();
      } catch {}
      this.noiseNode = null;
    }
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {}
      this.gainNode = null;
    }
  }

  public isSimulating(): boolean {
    return this.isRunning;
  }
}

export const acousticSimulator = new AcousticLeakSimulator();
