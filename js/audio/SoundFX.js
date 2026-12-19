// Sintetizador leve de efeitos sonoros via Web Audio API (sem arquivos externos)
class SoundFXManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.curveWashNodes = null;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) this.ctx = new AudioCtx();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  tone(freqStart, freqEnd, duration, type = "square", volume = 0.08) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  jump() {
    this.tone(260, 560, 0.13, "triangle", 0.1);
  }

  shoot() {
    this.tone(720, 260, 0.09, "square", 0.06);
  }

  checkpoint() {
    this.tone(440, 440, 0.09, "triangle", 0.09);
    setTimeout(() => this.tone(554, 554, 0.09, "triangle", 0.09), 80);
    setTimeout(() => this.tone(659, 880, 0.22, "triangle", 0.11), 160);
  }

  hitEnemy() {
    this.tone(190, 90, 0.1, "sawtooth", 0.07);
  }

  hurt() {
    this.tone(220, 75, 0.22, "sawtooth", 0.11);
  }

  victory() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      setTimeout(() => this.tone(n, n, 0.18, "triangle", 0.11), i * 110);
    });
  }

  elNinoAlert() {
    // Trovão grave + alerta de tempestade
    this.tone(110, 42, 0.45, "sawtooth", 0.11);
    setTimeout(() => this.tone(320, 210, 0.16, "square", 0.07), 120);
    setTimeout(() => this.tone(280, 170, 0.22, "square", 0.07), 300);
  }

  // Som clássico de pneu cantando / patinando no asfalto (estilo Super Mario Kart SNES)
  tireScreech(duration = 0.17, intensity = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const sampleCount = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    // 1. Ruído filtrado (chiado de borracha no asfalto)
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1750, now);
    filter.frequency.exponentialRampToValueAtTime(2350, now + duration * 0.5);
    filter.frequency.exponentialRampToValueAtTime(1450, now + duration);
    filter.Q.value = 6.5;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, now);
    noiseGain.gain.linearRampToValueAtTime(0.095 * intensity, now + 0.02);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration);

    // 2. Guinchado agudo característico do SNES Mario Kart
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1260, now + duration * 0.45);
    osc.frequency.exponentialRampToValueAtTime(860, now + duration);

    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.028 * intensity, now + 0.025);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  // Marulho contínuo e orgânico de pneu no asfalto molhado durante curvas (loop 100% imperceptível)
  setCurveTireWash(intensity, speedRatio = 0.5) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.curveWashNodes) {
      // Buffer de 3 segundos de ruído rosa suave com crossfade nas pontas para loop invisível
      const dur = 3.0;
      const len = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.14) * 0.7;
      }
      // Crossfade suave nas bordas (0.15s) para eliminar qualquer clique no loop
      const fadeSamples = Math.floor(ctx.sampleRate * 0.15);
      for (let i = 0; i < fadeSamples; i++) {
        const t = i / fadeSamples;
        data[i] = data[i] * t + data[len - fadeSamples + i] * (1 - t);
      }

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      // Filtro de marulho de asfalto molhado + atrito lateral de pneu
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 950;
      bp.Q.value = 1.6;

      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 2100;

      const gain = ctx.createGain();
      gain.gain.value = 0.0001;

      src.connect(bp);
      bp.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      src.start();

      this.curveWashNodes = { src, bp, lp, gain };
    }

    const now = ctx.currentTime;
    const targetGain = Math.max(0.0001, Math.min(0.28, intensity * 0.24));
    const targetFreq = 720 + speedRatio * 520 + intensity * 260;

    this.curveWashNodes.bp.frequency.setTargetAtTime(targetFreq, now, 0.08);
    this.curveWashNodes.gain.gain.setTargetAtTime(targetGain, now, 0.08);
  }

  stopCurveTireWash() {
    if (!this.curveWashNodes || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.curveWashNodes.gain.gain.setTargetAtTime(0.0001, now, 0.05);
  }
}

export const SoundFX = new SoundFXManager();
