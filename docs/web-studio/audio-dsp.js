/**
 * SoundKandee Web Studio — Real-Time DSP Processor, Synthetic Music Generator,
 * Tempo-Sync PLL / LFO Clock Engine & Multi-Source Web Audio Controller.
 */

import { BeatDivisionById, LfoMath, clamp } from './models.js';

export function emptyAudioFrame(sampleRateHz = 44100) {
  return {
    waveform: new Float32Array(256),
    bands64: new Float32Array(64),
    linearSpectrum: new Float32Array(512),
    sampleRateHz,
    subBass: 0,
    bass: 0,
    lowMid: 0,
    highMid: 0,
    treble: 0,
    overallRms: 0,
    rmsDb: -60,
    spectralCentroid: 0,
    dominantHz: 0,
    beatPulse: 0,
    beatOnset: false,
    beatTimestampMs: 0,
    isSignalActive: false,
  };
}

/**
 * Faithful port of SyntheticMusicGenerator.kt
 * Generates realistic multi-voice musical PCM waveforms fed directly into FFT/Beat DSP.
 */
export class SyntheticMusicGenerator {
  constructor(sampleRateHz = 44100) {
    this.sampleRateHz = sampleRateHz;
    this.totalSamples = 0;
    this.bassPhase = 0;
    this.arpPhase = 0;
    this.padPhaseA = 0;
    this.padPhaseB = 0;
    this.rngState = 7719;
    this.scaleHz = [
      110.0, 130.81, 146.83, 164.81, 196.0, 220.0,
      261.63, 293.66, 329.63, 392.0, 440.0, 523.25,
    ];
  }

  nextRand() {
    this.rngState = (Math.imul(this.rngState, 1664525) + 1013904223) >>> 0;
    return this.rngState / 4294967295;
  }

  reset() {
    this.totalSamples = 0;
    this.bassPhase = 0;
    this.arpPhase = 0;
    this.padPhaseA = 0;
    this.padPhaseB = 0;
  }

  generateFloatBuffer(outBuffer, config) {
    const sampleCount = outBuffer.length;
    const bpm = clamp(config.tempoBpm || 126, 60, 180);
    const beatsPerSec = bpm / 60.0;
    const samplesPerBeat = this.sampleRateHz / beatsPerSec;
    const intensity = clamp(config.intensity ?? 0.85, 0.2, 1.2);
    const dt = 1.0 / this.sampleRateHz;
    const style = config.style || 'TECHNO_PULSE';
    const TWO_PI = Math.PI * 2;

    for (let i = 0; i < sampleCount; i++) {
      const beatPos = this.totalSamples / samplesPerBeat;
      const beatFloor = Math.floor(beatPos);
      const beatInBar = ((beatFloor % 4) + 4) % 4;
      const beatFrac = beatPos - beatFloor;
      const eighthPos = beatPos * 2.0;
      const eighthFrac = eighthPos - Math.floor(eighthPos);
      const sixteenthPos = beatPos * 4.0;
      const sixteenthIndex = Math.floor(sixteenthPos);
      const sixteenthFrac = sixteenthPos - sixteenthIndex;

      let sample = 0;
      if (style === 'TECHNO_PULSE') {
        const kickEnv = Math.exp(-beatFrac * 11);
        const kickHz = 46 + 135 * Math.exp(-beatFrac * 26);
        const kick = Math.sin(TWO_PI * kickHz * (beatFrac / beatsPerSec)) * kickEnv * 0.62;

        const bassIdx = beatInBar === 3 ? 2 : 0;
        const bassHz = this.scaleHz[bassIdx] * 0.5;
        this.bassPhase = (this.bassPhase + bassHz * dt) % 1;
        const bassEnv = beatFrac > 0.35 ? Math.exp(-(beatFrac - 0.35) * 6) : 0.15;
        const bass = Math.sin(TWO_PI * this.bassPhase) * bassEnv * 0.38;

        const hatTrig = sixteenthIndex % 2 === 1 ? 1.0 : 0.35;
        const hatEnv = Math.exp(-sixteenthFrac * 22) * hatTrig;
        const hat = (this.nextRand() * 2 - 1) * hatEnv * 0.22;

        const arpNoteIdx = ((sixteenthIndex * 3) % 8) + 4;
        this.arpPhase = (this.arpPhase + this.scaleHz[arpNoteIdx] * dt) % 1;
        const arpEnv = Math.exp(-eighthFrac * 7.5);
        const arp = (Math.sin(TWO_PI * this.arpPhase) + 0.45 * Math.sin(TWO_PI * 2 * this.arpPhase)) * arpEnv * 0.22;

        sample = kick + bass + hat + arp;
      } else if (style === 'PSYCHEDELIC_ARP') {
        const kickActive = beatInBar === 0 || beatInBar === 2 || (beatInBar === 3 && beatFrac > 0.5);
        const kickEnv = kickActive ? Math.exp(-beatFrac * 13) : 0;
        const kickHz = 50 + 140 * Math.exp(-beatFrac * 28);
        const kick = Math.sin(TWO_PI * kickHz * (beatFrac / beatsPerSec)) * kickEnv * 0.52;

        const noteIdx = (sixteenthIndex * 5 + beatInBar) % this.scaleHz.length;
        const noteHz = this.scaleHz[noteIdx] * (sixteenthIndex % 4 === 0 ? 2 : 1);
        this.arpPhase = (this.arpPhase + noteHz * dt) % 1;
        const arpEnv = Math.exp(-sixteenthFrac * 6.5);
        const fmMod = Math.sin(TWO_PI * this.arpPhase * 2) * 0.8;
        const arp = Math.sin(TWO_PI * this.arpPhase + fmMod) * arpEnv * 0.35;

        this.bassPhase = (this.bassPhase + this.scaleHz[0] * 0.5 * dt) % 1;
        const bass = Math.sin(TWO_PI * this.bassPhase) * 0.26;

        const hatEnv = Math.exp(-sixteenthFrac * 24) * (sixteenthIndex % 2 === 1 ? 0.8 : 0.2);
        const hat = (this.nextRand() * 2 - 1) * hatEnv * 0.16;

        sample = kick + arp + bass + hat;
      } else if (style === 'DUB_BASS') {
        const kickEnv = (beatInBar === 0 || (beatInBar === 2 && beatFrac > 0.5)) ? Math.exp(-beatFrac * 9) : 0;
        const kick = Math.sin(TWO_PI * (44 + 95 * Math.exp(-beatFrac * 20)) * (beatFrac / beatsPerSec)) * kickEnv * 0.58;

        const subNote = this.scaleHz[Math.floor(beatFloor / 2) % 4] * 0.5;
        this.bassPhase = (this.bassPhase + subNote * dt) % 1;
        const wobble = 0.5 + 0.5 * Math.sin(TWO_PI * eighthFrac * 2);
        const sub = (Math.sin(TWO_PI * this.bassPhase) + 0.35 * Math.sin(TWO_PI * 2 * this.bassPhase) * wobble) * 0.45;

        const snareActive = beatInBar === 1 || beatInBar === 3;
        const snareEnv = snareActive ? Math.exp(-beatFrac * 14) : 0;
        const snare = (this.nextRand() * 2 - 1) * snareEnv * 0.28;

        sample = kick + sub + snare;
      } else {
        // AMBIENT_DRIFT
        const barIdx = Math.floor(beatFloor / 4) % 4;
        const rootHz = this.scaleHz[barIdx * 2];
        this.padPhaseA = (this.padPhaseA + rootHz * dt) % 1;
        this.padPhaseB = (this.padPhaseB + rootHz * 1.498 * dt) % 1;
        this.arpPhase = (this.arpPhase + rootHz * 2 * dt) % 1;

        const swell = 0.45 + 0.55 * Math.sin(Math.PI * (beatPos % 4) / 4);
        const pulse = Math.exp(-beatFrac * 4.5) * 0.25 + 0.18;
        sample = (
          Math.sin(TWO_PI * this.padPhaseA) * 0.35 +
          Math.sin(TWO_PI * this.padPhaseB) * 0.28 +
          Math.sin(TWO_PI * this.arpPhase) * 0.18 * swell
        ) * (0.65 + pulse);
      }

      outBuffer[i] = clamp(sample * intensity * 0.79, -1, 1);
      this.totalSamples++;
    }
    return outBuffer;
  }
}

/**
 * Pure JS Radix-2 Cooley-Tukey DSP processor matching ConfigurableDspProcessor.kt
 */
export class ConfigurableDspProcessor {
  constructor(fftSize = 1024) {
    this.fftSize = fftSize;
    this.halfFft = fftSize / 2;
    this.real = new Float32Array(fftSize);
    this.imag = new Float32Array(fftSize);
    this.prevSpectrum = new Float32Array(this.halfFft);
    this.smoothedBands = new Float32Array(64);
    this.smoothedLinear = new Float32Array(this.halfFft);
    this.smoothedWave = new Float32Array(256);
    this.magnitudes = new Float32Array(this.halfFft);

    this.fluxAverage = 0.05;
    this.lastBeatMs = 0;
    this.beatPulse = 0;

    this.subSmooth = 0;
    this.bassSmooth = 0;
    this.lowMidSmooth = 0;
    this.highMidSmooth = 0;
    this.trebleSmooth = 0;
    this.rmsSmooth = 0;

    this.cachedWindowType = null;
    this.windowWeights = new Float32Array(fftSize);
  }

  ensureWindow(type) {
    if (this.cachedWindowType === type) return;
    this.cachedWindowType = type;
    const nMinus1 = this.fftSize - 1;
    for (let i = 0; i < this.fftSize; i++) {
      const r = i / nMinus1;
      if (type === 'HAMMING') {
        this.windowWeights[i] = 0.54 - 0.46 * Math.cos(2 * Math.PI * r);
      } else if (type === 'BLACKMAN') {
        this.windowWeights[i] = 0.42 - 0.5 * Math.cos(2 * Math.PI * r) + 0.08 * Math.cos(4 * Math.PI * r);
      } else if (type === 'RECTANGULAR') {
        this.windowWeights[i] = 1.0;
      } else {
        this.windowWeights[i] = 0.5 * (1 - Math.cos(2 * Math.PI * r));
      }
    }
  }

  processFloatSamples(samples, sampleRateHz, settings, nowMs = performance.now()) {
    const usable = Math.min(samples.length, this.fftSize);
    if (usable <= 0) return emptyAudioFrame(sampleRateHz);
    this.ensureWindow(settings.fftWindow || 'HANN');

    const gainLin = Math.pow(10, (settings.inputGainDb ?? 6) / 20);
    let sumSq = 0;

    for (let i = 0; i < this.fftSize; i++) {
      const s = i < usable ? samples[i] * gainLin : 0;
      const c = clamp(s, -2, 2);
      sumSq += c * c;
      this.real[i] = c * this.windowWeights[i];
      this.imag[i] = 0;
    }

    const rawRms = clamp(Math.sqrt(sumSq / usable), 0, 1.5);
    const waveOut = new Float32Array(256);
    const stride = Math.max(1, Math.floor(usable / 256));
    const waveSmoothFactor = 0.45 * (1 - (settings.globalSmoothing ?? 0.55) * 0.5);
    for (let i = 0; i < 256; i++) {
      const idx = Math.min(usable - 1, i * stride);
      const s = clamp(samples[idx] * gainLin, -1, 1);
      this.smoothedWave[i] += (s - this.smoothedWave[i]) * waveSmoothFactor;
      waveOut[i] = this.smoothedWave[i];
    }

    this.fftInPlace(this.real, this.imag);

    const scale = 2.0 / this.fftSize;
    for (let i = 0; i < this.halfFft; i++) {
      const mag = Math.hypot(this.real[i], this.imag[i]) * scale;
      this.magnitudes[i] = clamp(mag * 3.8, 0, 2);
    }

    return this.buildAudioFrame(waveOut, this.magnitudes, rawRms, sampleRateHz, settings, nowMs);
  }

  buildAudioFrame(rawWaveform, rawSpectrum, rawRms, sampleRateHz, settings, nowMs) {
    const nyquist = sampleRateHz * 0.5;
    const binHz = nyquist / this.halfFft;
    const smoothAlpha = clamp(1 - (settings.globalSmoothing ?? 0.55) * 0.78, 0.12, 0.95);
    const bassTiltLin = Math.pow(10, (settings.bassTiltDb ?? 3) / 20);
    const noiseFloor = settings.noiseFloor ?? 0.02;

    let weightedFreqSum = 0;
    let totalMagSum = 0;
    let maxMag = 0;
    let maxBin = 1;
    let flux = 0;

    const ln75 = Math.log(7.5);
    for (let i = 0; i < this.halfFft; i++) {
      const freq = i * binHz;
      const tilt = freq < 250 ? 1 + (bassTiltLin - 1) * (1 - freq / 250) : 1;
      const presenceBoost = 1 + (i / this.halfFft) * 1.35;
      const gated = Math.max(0, rawSpectrum[i] * tilt * presenceBoost - noiseFloor);
      const compressed = clamp(Math.log(1 + gated * 6.5) / ln75, 0, 1);

      const prev = this.prevSpectrum[i];
      if (compressed > prev && i >= 1 && i <= 120) {
        flux += compressed - prev;
      }
      this.prevSpectrum[i] = compressed;
      this.smoothedLinear[i] += (compressed - this.smoothedLinear[i]) * smoothAlpha;

      if (i >= 1) {
        weightedFreqSum += freq * compressed;
        totalMagSum += compressed;
        if (compressed > maxMag) {
          maxMag = compressed;
          maxBin = i;
        }
      }
    }

    const bands64 = new Float32Array(64);
    const minLog = Math.log(25);
    const maxLog = Math.log(Math.max(200, nyquist * 0.88));
    for (let b = 0; b < 64; b++) {
      const f0 = Math.exp(minLog + (maxLog - minLog) * (b / 64));
      const f1 = Math.exp(minLog + (maxLog - minLog) * ((b + 1) / 64));
      const bin0 = clamp(Math.floor(f0 / binHz), 1, this.halfFft - 1);
      const bin1 = clamp(Math.floor(f1 / binHz), bin0, this.halfFft - 1);
      let sum = 0;
      let peak = 0;
      let cnt = 0;
      for (let k = bin0; k <= bin1; k++) {
        const v = this.smoothedLinear[k];
        sum += v;
        if (v > peak) peak = v;
        cnt++;
      }
      const bandVal = cnt > 0 ? (sum / cnt) * 0.55 + peak * 0.45 : 0;
      this.smoothedBands[b] += (bandVal - this.smoothedBands[b]) * smoothAlpha;
      bands64[b] = clamp(this.smoothedBands[b], 0, 1);
    }

    const bandAvg = (lowHz, highHz) => {
      const b0 = clamp(Math.floor(lowHz / binHz), 1, this.halfFft - 1);
      const b1 = clamp(Math.floor(highHz / binHz), b0, this.halfFft - 1);
      let sum = 0;
      let peak = 0;
      let count = 0;
      for (let k = b0; k <= b1; k++) {
        const v = this.smoothedLinear[k];
        sum += v;
        if (v > peak) peak = v;
        count++;
      }
      return count > 0 ? clamp((sum / count) * 0.6 + peak * 0.4, 0, 1) : 0;
    };

    this.subSmooth += (bandAvg(20, 80) - this.subSmooth) * smoothAlpha;
    this.bassSmooth += (bandAvg(80, 250) - this.bassSmooth) * smoothAlpha;
    this.lowMidSmooth += (bandAvg(250, 800) - this.lowMidSmooth) * smoothAlpha;
    this.highMidSmooth += (bandAvg(800, 3000) - this.highMidSmooth) * smoothAlpha;
    this.trebleSmooth += (bandAvg(3000, 16000) - this.trebleSmooth) * smoothAlpha;

    const gatedRms = clamp(Math.max(0, rawRms - noiseFloor), 0, 1);
    this.rmsSmooth += (gatedRms - this.rmsSmooth) * smoothAlpha;
    const rmsDb = clamp(20 * Math.log10(Math.max(1e-4, rawRms)), -60, 0);

    this.fluxAverage = this.fluxAverage * 0.92 + flux * 0.08;
    const dynamicThresh = Math.max(0.28, this.fluxAverage * (settings.beatThreshold ?? 1.35));
    const isBeatOnset = flux > dynamicThresh && (nowMs - this.lastBeatMs) >= (settings.beatCooldownMs ?? 140) && gatedRms > 0.02;
    if (isBeatOnset) {
      this.beatPulse = 1.0;
      this.lastBeatMs = nowMs;
    } else {
      this.beatPulse *= 0.86;
      if (this.beatPulse < 0.01) this.beatPulse = 0;
    }

    const centroidHz = totalMagSum > 1e-4 ? weightedFreqSum / totalMagSum : 0;
    const centroidNorm = clamp(Math.log(Math.max(40, centroidHz) / 40) / Math.log(12000 / 40), 0, 1);
    const dominantHz = maxBin * binHz;
    const isSignalActive = this.rmsSmooth > 0.008 || maxMag > 0.03;

    return {
      waveform: rawWaveform,
      bands64,
      linearSpectrum: this.smoothedLinear,
      sampleRateHz,
      subBass: this.subSmooth,
      bass: this.bassSmooth,
      lowMid: this.lowMidSmooth,
      highMid: this.highMidSmooth,
      treble: this.trebleSmooth,
      overallRms: this.rmsSmooth,
      rmsDb,
      spectralCentroid: centroidNorm,
      dominantHz,
      beatPulse: this.beatPulse,
      beatOnset: isBeatOnset,
      beatTimestampMs: isBeatOnset ? nowMs : this.lastBeatMs,
      isSignalActive,
    };
  }

  fftInPlace(re, im) {
    const n = re.length;
    let j = 0;
    for (let i = 1; i < n; i++) {
      let bit = n >> 1;
      while ((j & bit) !== 0) {
        j ^= bit;
        bit >>= 1;
      }
      j ^= bit;
      if (i < j) {
        const tr = re[i]; re[i] = re[j]; re[j] = tr;
        const ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len;
      const wLenRe = Math.cos(ang);
      const wLenIm = Math.sin(ang);
      const half = len >> 1;
      for (let i = 0; i < n; i += len) {
        let wRe = 1;
        let wIm = 0;
        for (let k = 0; k < half; k++) {
          const uRe = re[i + k];
          const uIm = im[i + k];
          const vRe = re[i + k + half] * wRe - im[i + k + half] * wIm;
          const vIm = re[i + k + half] * wIm + im[i + k + half] * wRe;
          re[i + k] = uRe + vRe;
          im[i + k] = uIm + vIm;
          re[i + k + half] = uRe - vRe;
          im[i + k + half] = uIm - vIm;
          const nextRe = wRe * wLenRe - wIm * wLenIm;
          wIm = wRe * wLenIm + wIm * wLenRe;
          wRe = nextRe;
        }
      }
    }
  }
}

/**
 * Real-time Tempo-Sync & Master LFO Engine matching TempoSyncEngine.kt
 */
export class TempoSyncEngine {
  constructor() {
    this.tapTimestamps = [];
    this.tapBpm = 126;
    this.lastAutoOnsetMs = 0;
    this.autoIntervalsMs = [];
    this.autoDetectedBpm = 126;
    this.autoConfidence = 0;
    this.pendingAutoPhaseNudge = 0;

    this.totalBeats = 0;
    this.lastBeatIndex = 0;
    this.lfoBusCycles = [0, 0, 0];
    this.lfoBusValues = [0.5, 0.5, 0.5];
    this.lfoBusPhases = [0, 0, 0];
    // Ring buffers for live LFO oscilloscope drawing
    this.lfoHistory = [
      new Float32Array(72).fill(0.5),
      new Float32Array(72).fill(0.5),
      new Float32Array(72).fill(0.5),
    ];
    this.historyCursor = 0;
  }

  onAutoBeatDetected(timestampMs) {
    if (this.lastAutoOnsetMs === 0 || (timestampMs - this.lastAutoOnsetMs) > 2200) {
      this.autoIntervalsMs = [];
      this.lastAutoOnsetMs = timestampMs;
      this.autoConfidence = 0;
      return;
    }
    const interval = timestampMs - this.lastAutoOnsetMs;
    if (interval < 220) return;
    this.lastAutoOnsetMs = timestampMs;

    let rawBpm = 60000 / interval;
    while (rawBpm < 65) rawBpm *= 2;
    while (rawBpm > 180) rawBpm *= 0.5;
    const normInt = 60000 / rawBpm;

    if (this.autoIntervalsMs.length >= 12) this.autoIntervalsMs.shift();
    this.autoIntervalsMs.push(normInt);

    if (this.autoIntervalsMs.length >= 2) {
      const sorted = [...this.autoIntervalsMs].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      const inliers = sorted.filter((x) => Math.abs(x - median) <= median * 0.16);
      const avgInt = inliers.length ? inliers.reduce((s, v) => s + v, 0) / inliers.length : median;
      const targetBpm = clamp(60000 / avgInt, 40, 220);

      const stability = clamp(inliers.length / sorted.length, 0, 1);
      const sampleWeight = clamp(this.autoIntervalsMs.length / 6, 0, 1);
      this.autoConfidence = clamp(stability * sampleWeight, 0, 1);

      const alpha = this.autoConfidence > 0.5 ? 0.42 : 0.25;
      this.autoDetectedBpm = clamp(this.autoDetectedBpm + (targetBpm - this.autoDetectedBpm) * alpha, 40, 220);

      const beatFrac = ((this.totalBeats % 1) + 1) % 1;
      const phaseErr = beatFrac > 0.5 ? 1 - beatFrac : -beatFrac;
      if (Math.abs(phaseErr) > 0.015 && this.autoConfidence >= 0.25) {
        this.pendingAutoPhaseNudge = clamp(this.pendingAutoPhaseNudge + phaseErr * 0.28, -0.22, 0.22);
      }
    } else {
      this.autoConfidence = 0.15;
    }
  }

  recordTap(timestampMs = performance.now()) {
    const prev = this.tapTimestamps[this.tapTimestamps.length - 1];
    if (prev == null || (timestampMs - prev) > 2400) {
      this.tapTimestamps = [timestampMs];
    } else {
      const dt = timestampMs - prev;
      if (dt >= 220) {
        if (this.tapTimestamps.length >= 7) this.tapTimestamps.shift();
        this.tapTimestamps.push(timestampMs);
        if (this.tapTimestamps.length >= 2) {
          const intervals = [];
          for (let i = 1; i < this.tapTimestamps.length; i++) {
            intervals.push(clamp(this.tapTimestamps[i] - this.tapTimestamps[i - 1], 220, 2400));
          }
          const sorted = [...intervals].sort((a, b) => a - b);
          const median = sorted[Math.floor(sorted.length / 2)];
          const inliers = sorted.filter((x) => Math.abs(x - median) <= median * 0.25);
          const avg = inliers.length ? inliers.reduce((s, v) => s + v, 0) / inliers.length : median;
          this.tapBpm = clamp(60000 / avg, 40, 220);
        }
      }
    }
    const nextBeat = Math.floor(this.totalBeats) + 1;
    this.totalBeats = nextBeat;
    this.lastBeatIndex = nextBeat;
    this.pendingAutoPhaseNudge = 0;
    return this.tapBpm;
  }

  syncDownbeatPhase() {
    const nextBeat = Math.floor(this.totalBeats) + 1;
    this.totalBeats = nextBeat;
    this.lastBeatIndex = nextBeat;
    this.pendingAutoPhaseNudge = 0;
  }

  step(dtSec, config, lfoChannels) {
    const safeDt = clamp(dtSec, 0, 0.1);
    let rawBpm = config.manualBpm || 126;
    if (config.mode === 'AUTO_BEAT') {
      rawBpm = this.autoConfidence > 0.1 ? this.autoDetectedBpm : (config.manualBpm || 126);
    } else if (config.mode === 'TAP_TEMPO') {
      rawBpm = this.tapBpm;
    }
    rawBpm = clamp(rawBpm, 40, 220);

    const effectiveBpm = clamp(rawBpm * clamp(config.bpmMultiplier || 1, 0.25, 4), 30, 300);
    this.totalBeats += (effectiveBpm / 60) * safeDt;

    if (config.enabled && config.mode === 'AUTO_BEAT' && Math.abs(this.pendingAutoPhaseNudge) > 1e-4) {
      const applied = this.pendingAutoPhaseNudge * 0.35;
      if (applied > 0) this.totalBeats += applied;
      this.pendingAutoPhaseNudge -= applied;
    }

    const currentBeatIndex = Math.floor(this.totalBeats);
    const crossedBeat = currentBeatIndex > this.lastBeatIndex;
    this.lastBeatIndex = currentBeatIndex;

    const beatPhase = ((this.totalBeats % 1) + 1) % 1;
    const barPhase = (((this.totalBeats / 4) % 1) + 1) % 1;
    const beatInBar = ((currentBeatIndex % 4) + 4) % 4;

    this.historyCursor = (this.historyCursor + 1) % 72;
    for (let busIdx = 0; busIdx < 3; busIdx++) {
      const cfg = lfoChannels[busIdx];
      if (!cfg || !cfg.enabled) {
        this.lfoBusValues[busIdx] = 0.5;
        this.lfoBusPhases[busIdx] = 0;
        this.lfoHistory[busIdx][this.historyCursor] = 0.5;
        continue;
      }
      if (cfg.retriggerOnBeat && crossedBeat) {
        this.lfoBusCycles[busIdx] = Math.floor(this.lfoBusCycles[busIdx]) + 1;
      }
      const divInfo = BeatDivisionById[cfg.beatDivision] || BeatDivisionById.DIV_QUARTER;
      const freqHz = (cfg.tempoSynced && config.enabled)
        ? (effectiveBpm / 60) * divInfo.cyclesPerBeat
        : clamp(cfg.rateHz || 0.5, 0.02, 20);
      this.lfoBusCycles[busIdx] += freqHz * safeDt;

      const totalCyclesWithPhase = this.lfoBusCycles[busIdx] + (cfg.phaseDeg || 0) / 360;
      const normPhase = ((totalCyclesWithPhase % 1) + 1) % 1;
      const rawWave = LfoMath.evaluateNormalized(cfg.waveform, totalCyclesWithPhase, cfg.dutyCycle ?? 0.5, (busIdx + 1) * 97);
      const val = LfoMath.applyDepth(rawWave, cfg.depth ?? 1);
      this.lfoBusValues[busIdx] = val;
      this.lfoBusPhases[busIdx] = normPhase;
      this.lfoHistory[busIdx][this.historyCursor] = val;
    }

    return {
      enabled: config.enabled,
      mode: config.mode,
      effectiveBpm,
      rawBpm,
      autoDetectedBpm: this.autoDetectedBpm,
      tapBpm: this.tapBpm,
      confidence: this.autoConfidence,
      totalBeats: this.totalBeats,
      beatPhase,
      barPhase,
      beatInBar,
      beatIndex: currentBeatIndex,
      oscillatorTimeSec: this.totalBeats * 0.5,
      lockVisualOscillators: config.enabled && config.lockVisualOscillators,
      quantizeTransformerChanges: config.enabled && config.quantizeTransformerChanges,
      transformerQuantizeDivision: config.transformerQuantizeDivision,
      lfoBusValues: [...this.lfoBusValues],
      lfoBusPhases: [...this.lfoBusPhases],
    };
  }
}

/**
 * Unified Web Audio Controller supporting:
 * - SYNTH_IDLE (visual-only or audible Web Audio synth!)
 * - MICROPHONE (getUserMedia)
 * - SYSTEM_TAB (getDisplayMedia audio capture)
 * - AUDIO_FILE (local audio file playback)
 */
export class WebAudioController {
  constructor() {
    this.sourceMode = 'SYNTH_IDLE'; // SYNTH_IDLE | MICROPHONE | SYSTEM_TAB | AUDIO_FILE
    this.dsp = new ConfigurableDspProcessor(1024);
    this.synth = new SyntheticMusicGenerator(44100);
    this.synthBuffer = new Float32Array(1024);
    this.timeDomainBuf = new Float32Array(1024);

    this.audioCtx = null;
    this.analyser = null;
    this.activeStream = null;
    this.mediaSourceNode = null;

    // Audible synth playback node
    this.synthAudible = false;
    this.synthProcessorNode = null;
    this.synthGainNode = null;
    this.synthConfigRef = { enabled: true, style: 'TECHNO_PULSE', intensity: 0.85, tempoBpm: 126, silenceDelaySec: 1.5 };

    // Audio file element
    this.audioEl = null;
    this.fileSourceNode = null;
    this.fileName = '';
    this.fileObjectUrl = null;

    this.lastActiveLiveMs = 0;
    this.statusText = 'Synth Idle • Techno Pulse';
    this.errorText = '';
    this.lastFrame = emptyAudioFrame(44100);
  }

  ensureAudioContext() {
    if (!this.audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.audioCtx = new AC();
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0;
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  stopLiveStream() {
    if (this.mediaSourceNode) {
      try { this.mediaSourceNode.disconnect(); } catch {}
      this.mediaSourceNode = null;
    }
    if (this.activeStream) {
      this.activeStream.getTracks().forEach((t) => t.stop());
      this.activeStream = null;
    }
  }

  stopAudibleSynth() {
    this.synthAudible = false;
    if (this.synthProcessorNode) {
      try { this.synthProcessorNode.disconnect(); } catch {}
      this.synthProcessorNode = null;
    }
    if (this.synthGainNode) {
      try { this.synthGainNode.disconnect(); } catch {}
      this.synthGainNode = null;
    }
  }

  setSynthAudible(enabled, synthConfig) {
    this.synthConfigRef = synthConfig;
    if (!enabled) {
      this.stopAudibleSynth();
      return false;
    }
    const ctx = this.ensureAudioContext();
    this.stopAudibleSynth();
    this.synth = new SyntheticMusicGenerator(ctx.sampleRate);
    // ScriptProcessorNode works cleanly offline on file:// and https:// without extra AudioWorklet worker files
    const node = ctx.createScriptProcessor(1024, 0, 2);
    const gain = ctx.createGain();
    gain.gain.value = 0.42;
    const monoBuf = new Float32Array(1024);
    node.onaudioprocess = (ev) => {
      this.synth.generateFloatBuffer(monoBuf, this.synthConfigRef);
      const outL = ev.outputBuffer.getChannelData(0);
      const outR = ev.outputBuffer.getChannelData(1);
      for (let i = 0; i < monoBuf.length; i++) {
        outL[i] = monoBuf[i];
        outR[i] = monoBuf[i];
      }
      this.synthBuffer.set(monoBuf);
    };
    node.connect(gain);
    gain.connect(ctx.destination);
    this.synthProcessorNode = node;
    this.synthGainNode = gain;
    this.synthAudible = true;
    return true;
  }

  async selectSource(mode, onStatusChange) {
    this.errorText = '';
    if (mode !== 'SYNTH_IDLE') {
      this.stopAudibleSynth();
    }
    if (mode !== 'AUDIO_FILE' && this.audioEl && !this.audioEl.paused) {
      this.audioEl.pause();
    }
    this.stopLiveStream();

    if (mode === 'SYNTH_IDLE') {
      this.sourceMode = 'SYNTH_IDLE';
      this.statusText = 'Synth Idle';
      onStatusChange?.();
      return true;
    }

    if (mode === 'MICROPHONE') {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Microphone capture requires HTTPS or localhost.');
        }
        const ctx = this.ensureAudioContext();
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        this.activeStream = stream;
        this.mediaSourceNode = ctx.createMediaStreamSource(stream);
        this.mediaSourceNode.connect(this.analyser);
        this.sourceMode = 'MICROPHONE';
        this.lastActiveLiveMs = performance.now();
        this.statusText = 'Live Microphone';
        onStatusChange?.();
        return true;
      } catch (err) {
        this.errorText = err.message || 'Microphone access denied';
        this.sourceMode = 'SYNTH_IDLE';
        onStatusChange?.();
        return false;
      }
    }

    if (mode === 'SYSTEM_TAB') {
      try {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          throw new Error('Tab/System audio capture not supported in this browser.');
        }
        const ctx = this.ensureAudioContext();
        const stream = await navigator.mediaDevices.getDisplayMedia({
          video: true,
          audio: true,
        });
        const audioTracks = stream.getAudioTracks();
        if (!audioTracks.length) {
          stream.getTracks().forEach((t) => t.stop());
          throw new Error('No audio track shared — check "Share tab audio" when selecting a tab.');
        }
        // Stop video track if we only need audio? Keep track end listener so closing share cleanly falls back
        audioTracks[0].addEventListener('ended', () => {
          this.stopLiveStream();
          this.sourceMode = 'SYNTH_IDLE';
          this.statusText = 'Synth Idle (Tab share ended)';
          onStatusChange?.();
        });
        this.activeStream = stream;
        this.mediaSourceNode = ctx.createMediaStreamSource(new MediaStream(audioTracks));
        this.mediaSourceNode.connect(this.analyser);
        this.sourceMode = 'SYSTEM_TAB';
        this.lastActiveLiveMs = performance.now();
        this.statusText = 'Tab / System Audio';
        onStatusChange?.();
        return true;
      } catch (err) {
        this.errorText = err.message || 'Tab audio capture cancelled';
        this.sourceMode = 'SYNTH_IDLE';
        onStatusChange?.();
        return false;
      }
    }

    if (mode === 'AUDIO_FILE') {
      this.sourceMode = 'AUDIO_FILE';
      this.statusText = this.fileName ? `Track: ${this.fileName}` : 'Audio File (drop track)';
      onStatusChange?.();
      return true;
    }
    return false;
  }

  loadAudioFile(file, onStatusChange) {
    this.errorText = '';
    this.stopAudibleSynth();
    this.stopLiveStream();
    const ctx = this.ensureAudioContext();

    if (!this.audioEl) {
      this.audioEl = new Audio();
      this.audioEl.crossOrigin = 'anonymous';
      this.audioEl.loop = true;
      this.fileSourceNode = ctx.createMediaElementSource(this.audioEl);
      this.fileSourceNode.connect(this.analyser);
      this.analyser.connect(ctx.destination);
    }
    if (this.fileObjectUrl) {
      URL.revokeObjectURL(this.fileObjectUrl);
    }
    this.fileObjectUrl = URL.createObjectURL(file);
    this.fileName = file.name;
    this.audioEl.src = this.fileObjectUrl;
    this.sourceMode = 'AUDIO_FILE';
    this.lastActiveLiveMs = performance.now();
    this.audioEl.play().catch(() => {});
    this.statusText = `Track: ${file.name}`;
    onStatusChange?.();
  }

  sampleFrame(dspSettings, synthConfig, nowMs = performance.now()) {
    this.synthConfigRef = synthConfig;
    const sr = this.audioCtx?.sampleRate || 44100;

    if (this.sourceMode === 'MICROPHONE' || this.sourceMode === 'SYSTEM_TAB' || this.sourceMode === 'AUDIO_FILE') {
      const livePlaying = this.sourceMode !== 'AUDIO_FILE' || (this.audioEl && !this.audioEl.paused && this.audioEl.src);
      if (this.analyser && livePlaying) {
        this.analyser.getFloatTimeDomainData(this.timeDomainBuf);
        const frame = this.dsp.processFloatSamples(this.timeDomainBuf, sr, dspSettings, nowMs);
        if (frame.isSignalActive) {
          this.lastActiveLiveMs = nowMs;
          this.lastFrame = frame;
          return { frame, usingSynthFallback: false };
        }
        const silentSec = (nowMs - this.lastActiveLiveMs) / 1000;
        if (!synthConfig.enabled || silentSec < (synthConfig.silenceDelaySec ?? 1.5)) {
          this.lastFrame = frame;
          return { frame, usingSynthFallback: false };
        }
      } else if (!synthConfig.enabled) {
        const silent = emptyAudioFrame(sr);
        this.lastFrame = silent;
        return { frame: silent, usingSynthFallback: false };
      }
    }

    // Synth Idle / Fallback path
    if (synthConfig.enabled || this.sourceMode === 'SYNTH_IDLE') {
      if (!this.synthAudible) {
        this.synth.generateFloatBuffer(this.synthBuffer, synthConfig);
      }
      const frame = this.dsp.processFloatSamples(this.synthBuffer, sr, dspSettings, nowMs);
      this.lastFrame = frame;
      return { frame, usingSynthFallback: true };
    }

    const empty = emptyAudioFrame(sr);
    this.lastFrame = empty;
    return { frame: empty, usingSynthFallback: false };
  }
}
