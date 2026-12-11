/**
 * SoundKandee Web Studio — Complete Interactive Studio Application Controller.
 * Connects WebAudioController, TempoSyncEngine, SoundKandeeRenderer, localStorage Preset Persistence,
 * Keyboard Shortcuts, Canvas Pinch/Pan Steering, DeviceMotion Shake-to-Randomize, and all 6 Studio Tabs.
 */

import {
  BeatDivision,
  BlendModeById,
  ColorEngine,
  FftWindowType,
  LayerBlendModes,
  LfoWaveform,
  ModulationDrivers,
  Palettes,
  ResponseCurves,
  SynthMusicStyles,
  TempoSyncMode,
  TransformerList,
  TransformerTypes,
  TransitionCurves,
  VisualStyleList,
  VisualStyleTypes,
  buildBuiltInPresets,
  clamp,
  cloneDeep,
  createLayer,
  createTransformer,
  defaultColorEngine,
  defaultDspSettings,
  defaultLfoBank,
  formatHz,
  hzToNorm,
  mutateState,
  normToHz,
  randomizeState,
  uid,
} from './models.js';
import { TempoSyncEngine, WebAudioController } from './audio-dsp.js';
import { SoundKandeeRenderer } from './renderer.js';

const STORAGE_KEY_PRESETS = 'soundkandee_web_user_presets_v1';

class SoundKandeeStudioApp {
  constructor() {
    this.builtInPresets = buildBuiltInPresets();
    this.userPresets = this.loadUserPresets();

    const initialPreset = cloneDeep(this.builtInPresets[0]);
    this.state = {
      activeTab: 'LAYERS',
      activePresetId: initialPreset.id,
      hasUnsavedChanges: false,
      layers: initialPreset.layers,
      transformers: initialPreset.transformers,
      colorEngine: initialPreset.colorEngine,
      dspSettings: initialPreset.dspSettings || defaultDspSettings(),
      lfoBank: initialPreset.lfoBank || defaultLfoBank(),
      expandedLayerId: initialPreset.layers[0]?.id || null,
      expandedTxId: initialPreset.transformers[0]?.id || null,
      synthConfig: {
        enabled: true,
        style: 'TECHNO_PULSE',
        intensity: 0.85,
        tempoBpm: 126,
        silenceDelaySec: 1.5,
      },
      presetTransition: {
        enabled: true,
        durationMs: 750,
        curve: 'SMOOTHSTEP',
        morphShadersAndPalettes: true,
        crossfadeOnRandomize: true,
      },
      deviceTap: {
        enabled: false,
        action: 'RANDOMIZE', // RANDOMIZE | MUTATE | NEXT_PRESET
        threshold: 16,
      },
      zenMode: false,
      dockCollapsed: false,
    };

    this.audio = new WebAudioController();
    this.tempoEngine = new TempoSyncEngine();
    this.canvas = document.getElementById('visualizerCanvas');
    this.renderer = new SoundKandeeRenderer(this.canvas);

    this.lastTimeMs = performance.now();
    this.lastTempoSnap = this.tempoEngine.step(0.016, this.state.dspSettings.tempoSync, this.state.lfoBank);
    this.liveTelemetry = {};
    this.lastShakeMs = 0;
    this.toastTimer = null;

    this.bindGlobalControls();
    this.bindCanvasGestures();
    this.bindKeyboardShortcuts();
    this.bindDeviceMotion();
    this.updateHudSummary();
    this.renderActiveTab();

    requestAnimationFrame((now) => this.loop(now));
  }

  loadUserPresets() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_PRESETS);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveUserPresets() {
    try {
      localStorage.setItem(STORAGE_KEY_PRESETS, JSON.stringify(this.userPresets));
    } catch {}
  }

  allPresets() {
    return [...this.userPresets, ...this.builtInPresets];
  }

  showToast(msg) {
    const el = document.getElementById('studioToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
  }

  markDirty() {
    this.state.hasUnsavedChanges = true;
    this.updateHudSummary();
  }

  loadPreset(preset) {
    const prevLayers = this.state.layers;
    const prevColor = this.state.colorEngine;
    this.renderer.triggerTransition(prevLayers, prevColor, this.state.presetTransition);

    const copy = cloneDeep(preset);
    this.state.activePresetId = copy.id;
    this.state.hasUnsavedChanges = false;
    this.state.layers = copy.layers;
    this.state.transformers = copy.transformers;
    this.state.colorEngine = copy.colorEngine || defaultColorEngine(copy.paletteId || 'acid_sunset');
    if (copy.lfoBank) this.state.lfoBank = copy.lfoBank;
    this.state.expandedLayerId = copy.layers[0]?.id || null;
    this.state.expandedTxId = copy.transformers[0]?.id || null;

    this.updateHudSummary();
    this.renderActiveTab();
    this.showToast(`Loaded: ${copy.name}`);
  }

  stepPreset(delta) {
    const all = this.allPresets();
    const idx = all.findIndex((p) => p.id === this.state.activePresetId);
    const nextIdx = ((idx < 0 ? 0 : idx) + delta + all.length) % all.length;
    this.loadPreset(all[nextIdx]);
  }

  triggerMutate() {
    if (this.state.presetTransition.crossfadeOnRandomize) {
      this.renderer.triggerTransition(this.state.layers, this.state.colorEngine, this.state.presetTransition);
    }
    const res = mutateState(this.state.layers, this.state.transformers, this.state.colorEngine);
    this.state.layers = res.layers;
    this.state.transformers = res.transformers;
    this.state.colorEngine = res.colorEngine;
    this.markDirty();
    this.renderActiveTab();
    this.showToast('Mutated unlocked scopes');
  }

  triggerRandomize() {
    if (this.state.presetTransition.crossfadeOnRandomize) {
      this.renderer.triggerTransition(this.state.layers, this.state.colorEngine, this.state.presetTransition);
    }
    const res = randomizeState(this.state.layers, this.state.transformers, this.state.colorEngine);
    this.state.layers = res.layers;
    this.state.transformers = res.transformers;
    this.state.colorEngine = res.colorEngine;
    this.state.expandedLayerId = res.layers[0]?.id || null;
    this.state.expandedTxId = res.transformers[0]?.id || null;
    this.markDirty();
    this.renderActiveTab();
    this.showToast('Randomized stack (locks preserved)');
  }

  recordTapTempo() {
    const bpm = this.tempoEngine.recordTap(performance.now());
    this.state.dspSettings.tempoSync.tapBpm = bpm;
    this.state.dspSettings.tempoSync.mode = 'TAP_TEMPO';
    this.updateHudSummary();
    if (this.state.activeTab === 'LFOS') this.renderActiveTab();
  }

  toggleZenMode(force) {
    this.state.zenMode = typeof force === 'boolean' ? force : !this.state.zenMode;
    document.body.classList.toggle('zen-mode', this.state.zenMode);
    const btn = document.getElementById('hudZenBtn');
    if (btn) btn.classList.toggle('active', this.state.zenMode);
  }

  toggleDock(force) {
    this.state.dockCollapsed = typeof force === 'boolean' ? force : !this.state.dockCollapsed;
    document.body.classList.toggle('dock-collapsed', this.state.dockCollapsed);
    const btn = document.getElementById('hudDockBtn');
    if (btn) btn.textContent = this.state.dockCollapsed ? 'Studio' : 'Dock';
  }

  toggleAudibleSynth() {
    if (this.audio.sourceMode !== 'SYNTH_IDLE') {
      this.audio.selectSource('SYNTH_IDLE', () => this.updateHudSummary());
    }
    const next = !this.audio.synthAudible;
    this.audio.setSynthAudible(next, this.state.synthConfig);
    this.updateHudSummary();
    if (this.state.activeTab === 'AUDIO_DSP') this.renderActiveTab();
    this.showToast(next ? `Audible Synth ON (${this.state.synthConfig.style.replace('_', ' ')})` : 'Audible Synth Muted (Visual-Only)');
  }

  bindGlobalControls() {
    document.getElementById('hudPrevPreset')?.addEventListener('click', () => this.stepPreset(-1));
    document.getElementById('hudNextPreset')?.addEventListener('click', () => this.stepPreset(1));
    document.getElementById('hudTapBtn')?.addEventListener('click', () => this.recordTapTempo());
    document.getElementById('hudSoundBtn')?.addEventListener('click', () => this.toggleAudibleSynth());
    document.getElementById('hudMutateBtn')?.addEventListener('click', () => this.triggerMutate());
    document.getElementById('hudRandomBtn')?.addEventListener('click', () => this.triggerRandomize());
    document.getElementById('hudZenBtn')?.addEventListener('click', () => this.toggleZenMode());
    document.getElementById('zenExitPill')?.addEventListener('click', () => this.toggleZenMode(false));
    document.getElementById('hudDockBtn')?.addEventListener('click', () => this.toggleDock());
    document.getElementById('hudFsBtn')?.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });

    document.querySelectorAll('.dock-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.state.activeTab = btn.getAttribute('data-tab');
        document.querySelectorAll('.dock-tab').forEach((b) => b.classList.toggle('active', b === btn));
        this.renderActiveTab();
      });
    });

    // Global drag & drop audio file onto stage
    window.addEventListener('dragover', (e) => { e.preventDefault(); });
    window.addEventListener('drop', (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file && file.type.startsWith('audio/')) {
        this.audio.loadAudioFile(file, () => {
          this.updateHudSummary();
          if (this.state.activeTab === 'AUDIO_DSP') this.renderActiveTab();
        });
        this.showToast(`Playing: ${file.name}`);
      }
    });
  }

  bindCanvasGestures() {
    let dragging = false;
    let moved = false;
    let lastX = 0;
    let lastY = 0;

    this.canvas.addEventListener('pointerdown', (e) => {
      dragging = true;
      moved = false;
      lastX = e.clientX;
      lastY = e.clientY;
      this.canvas.setPointerCapture?.(e.pointerId);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
      lastX = e.clientX;
      lastY = e.clientY;
      this.renderer.userPanX = clamp(this.renderer.userPanX + dx, -360, 360);
      this.renderer.userPanY = clamp(this.renderer.userPanY + dy, -360, 360);
    });

    this.canvas.addEventListener('pointerup', () => {
      if (dragging && !moved && this.state.zenMode) {
        this.toggleZenMode(false);
      }
      dragging = false;
    });

    this.canvas.addEventListener('dblclick', () => {
      this.renderer.resetView();
      this.showToast('Focal pan & zoom reset');
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.07 : 0.93;
      this.renderer.userZoom = clamp(this.renderer.userZoom * factor, 0.6, 2.2);
    }, { passive: false });
  }

  bindKeyboardShortcuts() {
    window.addEventListener('keydown', (e) => {
      if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
      if (e.code === 'Space') { e.preventDefault(); this.recordTapTempo(); }
      else if (e.key === 'z' || e.key === 'Z') this.toggleZenMode();
      else if (e.key === 'r' || e.key === 'R') this.triggerRandomize();
      else if (e.key === 'm' || e.key === 'M') this.triggerMutate();
      else if (e.key === 'ArrowRight') this.stepPreset(1);
      else if (e.key === 'ArrowLeft') this.stepPreset(-1);
      else if (e.key === 'Escape' && this.state.zenMode) this.toggleZenMode(false);
    });
  }

  bindDeviceMotion() {
    window.addEventListener('devicemotion', (e) => {
      if (!this.state.deviceTap.enabled) return;
      const a = e.acceleration || e.accelerationIncludingGravity;
      if (!a) return;
      const mag = Math.hypot(a.x || 0, a.y || 0, a.z || 0);
      const now = performance.now();
      if (mag >= this.state.deviceTap.threshold && (now - this.lastShakeMs) > 650) {
        this.lastShakeMs = now;
        this.executeDeviceTapAction();
      }
    });
  }

  executeDeviceTapAction() {
    const act = this.state.deviceTap.action;
    if (act === 'MUTATE') this.triggerMutate();
    else if (act === 'NEXT_PRESET') this.stepPreset(1);
    else this.triggerRandomize();
  }

  updateHudSummary() {
    const all = this.allPresets();
    const active = all.find((p) => p.id === this.state.activePresetId);
    const nameEl = document.getElementById('hudPresetName');
    if (nameEl) {
      nameEl.textContent = (active ? active.name : 'Custom Patch') + (this.state.hasUnsavedChanges ? ' *' : '');
    }
    const soundBtn = document.getElementById('hudSoundBtn');
    if (soundBtn) {
      soundBtn.classList.toggle('active', this.audio.synthAudible);
      soundBtn.textContent = this.audio.synthAudible ? '🔊 Synth' : '🔇 Synth';
    }
    const footerEl = document.getElementById('dockFooterStatus');
    if (footerEl) {
      const gpuLabel = this.renderer.usingWebGl ? 'WebGL GPU Shaders' : 'Canvas2D Mode';
      const activeLayers = this.state.layers.filter((l) => l.enabled).length;
      const activeTx = this.state.transformers.filter((t) => t.enabled).length;
      footerEl.textContent = `${gpuLabel} • ${activeLayers}L / ${activeTx}FX • ${this.audio.statusText}`;
    }
  }

  /* =========================================================================
   * Main 60fps Loop
   * ========================================================================= */
  loop(nowMs) {
    const dtSec = clamp((nowMs - this.lastTimeMs) / 1000, 0.001, 0.05);
    this.lastTimeMs = nowMs;

    const { frame, usingSynthFallback } = this.audio.sampleFrame(
      this.state.dspSettings,
      this.state.synthConfig,
      nowMs,
    );

    if (frame.beatOnset) {
      this.tempoEngine.onAutoBeatDetected(nowMs);
    }

    const tempoSnap = this.tempoEngine.step(dtSec, this.state.dspSettings.tempoSync, this.state.lfoBank);
    this.lastTempoSnap = tempoSnap;

    this.liveTelemetry = this.renderer.renderFrame(dtSec, this.state, frame, tempoSnap);

    // Update live HUD LEDs & BPM
    const bpmEl = document.getElementById('hudBpmReadout');
    if (bpmEl) bpmEl.textContent = `${Math.round(tempoSnap.effectiveBpm)} BPM`;
    for (let i = 0; i < 4; i++) {
      const led = document.getElementById(`hudLed${i}`);
      if (led) led.classList.toggle('active', i === tempoSnap.beatInBar);
    }

    // Live updates inside active tab (without DOM re-creation!)
    this.updateLiveScopedIndicators();
    if (this.state.activeTab === 'LFOS') this.drawLfoOscilloscopes(tempoSnap);
    if (this.state.activeTab === 'AUDIO_DSP') this.drawDspMonitor(frame, usingSynthFallback);

    requestAnimationFrame((t) => this.loop(t));
  }

  updateLiveScopedIndicators() {
    document.querySelectorAll('[data-scoped-id]').forEach((el) => {
      const id = el.getAttribute('data-scoped-id');
      const val = this.liveTelemetry[id];
      if (val === undefined) return;
      const hardMin = parseFloat(el.getAttribute('data-hmin'));
      const hardMax = parseFloat(el.getAttribute('data-hmax'));
      const unit = el.getAttribute('data-unit') || '';
      const pct = clamp(((val - hardMin) / Math.max(1e-5, hardMax - hardMin)) * 100, 0, 100);
      const dot = el.querySelector('.dual-live-dot');
      if (dot) dot.style.left = `${pct}%`;
      const readout = el.querySelector('.scoped-live-val');
      if (readout) readout.textContent = `${this.fmtNum(val)}${unit}`;
    });
  }

  fmtNum(v) {
    if (Math.abs(v) >= 100) return Math.round(v).toString();
    if (Math.abs(v) >= 10) return v.toFixed(1);
    return v.toFixed(2);
  }

  /* =========================================================================
   * Reusable Bounded ScopedParam DOM Component
   * ========================================================================= */
  buildScopedParamEl(param, onChange) {
    const wrap = document.createElement('div');
    wrap.className = 'scoped-box';
    wrap.setAttribute('data-scoped-id', param.id);
    wrap.setAttribute('data-hmin', param.hardMin);
    wrap.setAttribute('data-hmax', param.hardMax);
    wrap.setAttribute('data-unit', param.unit || '');

    const span = Math.max(1e-5, param.hardMax - param.hardMin);
    const step = span > 50 ? 1 : span > 5 ? 0.1 : 0.01;
    const minPct = clamp(((Math.min(param.scopeMin, param.scopeMax) - param.hardMin) / span) * 100, 0, 100);
    const maxPct = clamp(((Math.max(param.scopeMin, param.scopeMax) - param.hardMin) / span) * 100, 0, 100);
    const liveVal = this.liveTelemetry[param.id] ?? ((param.scopeMin + param.scopeMax) * 0.5);
    const livePct = clamp(((liveVal - param.hardMin) / span) * 100, 0, 100);

    wrap.innerHTML = `
      <div class="scoped-header">
        <span class="scoped-name">${param.label}</span>
        <span class="scoped-readout mono">
          [<span class="sc-min-txt">${this.fmtNum(param.scopeMin)}</span>..<span class="sc-max-txt">${this.fmtNum(param.scopeMax)}</span>]
          • <strong class="scoped-live-val">${this.fmtNum(liveVal)}${param.unit || ''}</strong>
        </span>
      </div>
      <div class="dual-range-wrap">
        <div class="dual-track-bg"></div>
        <div class="dual-track-fill" style="left:${minPct}%;width:${Math.max(1, maxPct - minPct)}%"></div>
        <div class="dual-live-dot" style="left:${livePct}%"></div>
        <input type="range" class="thumb-min" min="${param.hardMin}" max="${param.hardMax}" step="${step}" value="${param.scopeMin}" aria-label="${param.label} scope minimum" />
        <input type="range" class="thumb-max" min="${param.hardMin}" max="${param.hardMax}" step="${step}" value="${param.scopeMax}" aria-label="${param.label} scope maximum" />
      </div>
      <div class="scoped-meta">
        <select class="drv-sel" title="Modulation Driver">
          ${ModulationDrivers.map((d) => `<option value="${d.id}" ${d.id === param.driver ? 'selected' : ''}>${d.label}</option>`).join('')}
        </select>
        <select class="crv-sel" title="Response Curve" style="max-width:84px;">
          ${ResponseCurves.map((c) => `<option value="${c.id}" ${c.id === param.curve ? 'selected' : ''}>${c.label}</option>`).join('')}
        </select>
        <button type="button" class="icon-btn inv-btn ${param.inverted ? 'active' : ''}" title="Invert Modulation">INV</button>
        <button type="button" class="icon-btn lck-btn ${param.locked ? 'locked' : ''}" title="Lock Parameter">${param.locked ? '🔒' : '🔓'}</button>
      </div>
    `;

    const minInput = wrap.querySelector('.thumb-min');
    const maxInput = wrap.querySelector('.thumb-max');
    const fillEl = wrap.querySelector('.dual-track-fill');
    const minTxt = wrap.querySelector('.sc-min-txt');
    const maxTxt = wrap.querySelector('.sc-max-txt');

    const updateFill = () => {
      const a = Math.min(param.scopeMin, param.scopeMax);
      const b = Math.max(param.scopeMin, param.scopeMax);
      const pA = clamp(((a - param.hardMin) / span) * 100, 0, 100);
      const pB = clamp(((b - param.hardMin) / span) * 100, 0, 100);
      fillEl.style.left = `${pA}%`;
      fillEl.style.width = `${Math.max(1, pB - pA)}%`;
      minTxt.textContent = this.fmtNum(a);
      maxTxt.textContent = this.fmtNum(b);
    };

    minInput.addEventListener('input', () => {
      let v = parseFloat(minInput.value);
      if (v > param.scopeMax) { v = param.scopeMax; minInput.value = v; }
      param.scopeMin = v;
      updateFill();
      onChange?.();
    });

    maxInput.addEventListener('input', () => {
      let v = parseFloat(maxInput.value);
      if (v < param.scopeMin) { v = param.scopeMin; maxInput.value = v; }
      param.scopeMax = v;
      updateFill();
      onChange?.();
    });

    wrap.querySelector('.drv-sel').addEventListener('change', (e) => {
      param.driver = e.target.value;
      onChange?.();
    });

    wrap.querySelector('.crv-sel').addEventListener('change', (e) => {
      param.curve = e.target.value;
      onChange?.();
    });

    const invBtn = wrap.querySelector('.inv-btn');
    invBtn.addEventListener('click', () => {
      param.inverted = !param.inverted;
      invBtn.classList.toggle('active', param.inverted);
      onChange?.();
    });

    const lckBtn = wrap.querySelector('.lck-btn');
    lckBtn.addEventListener('click', () => {
      param.locked = !param.locked;
      lckBtn.classList.toggle('locked', param.locked);
      lckBtn.textContent = param.locked ? '🔒' : '🔓';
      onChange?.();
    });

    return wrap;
  }

  /* =========================================================================
   * Tab Dispatcher
   * ========================================================================= */
  renderActiveTab() {
    const body = document.getElementById('dockBody');
    if (!body) return;
    if (this._lastRenderedTab !== this.state.activeTab) {
      body.scrollTop = 0;
      this._lastRenderedTab = this.state.activeTab;
    }
    body.innerHTML = '';

    switch (this.state.activeTab) {
      case 'LAYERS': this.renderLayersTab(body); break;
      case 'TRANSFORMERS': this.renderTransformersTab(body); break;
      case 'LFOS': this.renderLfoTempoTab(body); break;
      case 'PALETTES': this.renderPalettesTab(body); break;
      case 'PRESETS': this.renderPresetsTab(body); break;
      case 'AUDIO_DSP': this.renderAudioDspTab(body); break;
    }
    this.updateHudSummary();
  }

  /* -------------------------------------------------------------------------
   * TAB 1: LAYERS (12 Visual Generators)
   * ------------------------------------------------------------------------- */
  renderLayersTab(container) {
    const addBar = document.createElement('div');
    addBar.className = 'panel-card';
    addBar.innerHTML = `
      <div class="section-label">
        <span>Active Visual Stack (${this.state.layers.length})</span>
        <span class="mono" style="color:var(--dim)">12 Generators</span>
      </div>
      <div class="row">
        <select id="addLayerStyleSel" style="flex:1;">
          ${VisualStyleList.map((s) => `<option value="${s.id}">${s.displayName} (${s.category})</option>`).join('')}
        </select>
        <button type="button" id="addLayerBtn" class="hud-btn primary">+ Add Layer</button>
      </div>
    `;
    addBar.querySelector('#addLayerBtn').addEventListener('click', () => {
      const styleId = addBar.querySelector('#addLayerStyleSel').value;
      const newL = createLayer(styleId, this.state.layers.length ? 'SCREEN' : 'NORMAL');
      this.state.layers.push(newL);
      this.state.expandedLayerId = newL.id;
      this.markDirty();
      this.renderActiveTab();
    });
    container.appendChild(addBar);

    this.state.layers.forEach((layer, idx) => {
      const meta = VisualStyleTypes[layer.styleType] || VisualStyleTypes.RADIAL_MANDALA;
      const expanded = this.state.expandedLayerId === layer.id;
      const card = document.createElement('div');
      card.className = `panel-card ${layer.enabled ? '' : 'disabled-card'}`;

      const header = document.createElement('div');
      header.className = 'card-header';
      header.innerHTML = `
        <div class="card-title-wrap">
          <span class="mini-tag ${meta.category === 'MilkDrop' ? 'milk' : ''}">${meta.category}</span>
          <span class="card-title">${meta.displayName}${layer.solo ? ' [S]' : ''}</span>
        </div>
        <div class="row" style="gap:4px;flex-wrap:nowrap;flex-shrink:0;">
          <button type="button" class="icon-btn ${layer.enabled ? 'active' : ''}" data-act="toggle" title="Enable/Mute">${layer.enabled ? 'ON' : 'OFF'}</button>
          <button type="button" class="icon-btn ${layer.locked ? 'locked' : ''}" data-act="lock" title="Lock Layer">${layer.locked ? '🔒' : '🔓'}</button>
          <button type="button" class="icon-btn danger" data-act="del" title="Remove Layer">✕</button>
        </div>
      `;

      header.querySelector('.card-title-wrap').addEventListener('click', () => {
        this.state.expandedLayerId = expanded ? null : layer.id;
        this.renderActiveTab();
      });
      header.querySelector('[data-act="toggle"]').addEventListener('click', () => {
        layer.enabled = !layer.enabled;
        this.markDirty();
        this.renderActiveTab();
      });
      header.querySelector('[data-act="lock"]').addEventListener('click', () => {
        layer.locked = !layer.locked;
        this.markDirty();
        this.renderActiveTab();
      });
      header.querySelector('[data-act="del"]').addEventListener('click', () => {
        if (this.state.layers.length <= 1) {
          this.showToast('Keep at least 1 active layer');
          return;
        }
        this.state.layers.splice(idx, 1);
        this.markDirty();
        this.renderActiveTab();
      });
      card.appendChild(header);

      if (expanded) {
        const metaRow = document.createElement('div');
        metaRow.className = 'row-between';
        metaRow.innerHTML = `
          <div class="row" style="gap:4px;">
            <button type="button" class="chip-btn ${layer.solo ? 'active' : ''}" data-act="solo" title="Solo Layer">Solo</button>
            <button type="button" class="icon-btn" data-act="up" title="Move Up" ${idx === 0 ? 'disabled' : ''}>↑</button>
            <button type="button" class="icon-btn" data-act="down" title="Move Down" ${idx === this.state.layers.length - 1 ? 'disabled' : ''}>↓</button>
            <button type="button" class="chip-btn dup-btn">Dup</button>
          </div>
          <select class="blend-sel" title="Blend Mode">
            ${LayerBlendModes.map((b) => `<option value="${b.id}" ${b.id === layer.blendMode ? 'selected' : ''}>${b.label}</option>`).join('')}
          </select>
        `;
        metaRow.querySelector('[data-act="solo"]').addEventListener('click', () => {
          layer.solo = !layer.solo;
          this.markDirty();
          this.renderActiveTab();
        });
        metaRow.querySelector('[data-act="up"]').addEventListener('click', () => {
          if (idx > 0) {
            [this.state.layers[idx - 1], this.state.layers[idx]] = [this.state.layers[idx], this.state.layers[idx - 1]];
            this.markDirty();
            this.renderActiveTab();
          }
        });
        metaRow.querySelector('[data-act="down"]').addEventListener('click', () => {
          if (idx < this.state.layers.length - 1) {
            [this.state.layers[idx + 1], this.state.layers[idx]] = [this.state.layers[idx], this.state.layers[idx + 1]];
            this.markDirty();
            this.renderActiveTab();
          }
        });
        metaRow.querySelector('.blend-sel').addEventListener('change', (e) => {
          layer.blendMode = e.target.value;
          this.markDirty();
        });
        metaRow.querySelector('.dup-btn').addEventListener('click', () => {
          const copy = cloneDeep(layer);
          copy.id = uid('l');
          ['opacity', 'scale', 'rotationSpeed', 'offsetX', 'offsetY', 'primaryParam', 'secondaryParam', 'tertiaryParam'].forEach((k) => {
            copy[k].id = `${copy.id}_${k}`;
          });
          this.state.layers.splice(idx + 1, 0, copy);
          this.state.expandedLayerId = copy.id;
          this.markDirty();
          this.renderActiveTab();
        });
        card.appendChild(metaRow);

        // Bandpass Frequency Filter Window
        const filtBox = document.createElement('div');
        filtBox.className = 'scoped-box';
        const loN = hzToNorm(layer.audioFilter.lowCutHz);
        const hiN = hzToNorm(layer.audioFilter.highCutHz);
        filtBox.innerHTML = `
          <div class="scoped-header">
            <span class="scoped-name">Bandpass Audio Window</span>
            <span class="scoped-readout mono filt-readout">${formatHz(layer.audioFilter.lowCutHz)} – ${formatHz(layer.audioFilter.highCutHz)}</span>
          </div>
          <div class="dual-range-wrap">
            <div class="dual-track-bg"></div>
            <div class="dual-track-fill" style="left:${loN * 100}%;width:${Math.max(1, (hiN - loN) * 100)}%"></div>
            <input type="range" class="thumb-min" min="0" max="1" step="0.005" value="${loN}" />
            <input type="range" class="thumb-max" min="0" max="1" step="0.005" value="${hiN}" />
          </div>
        `;
        const fMin = filtBox.querySelector('.thumb-min');
        const fMax = filtBox.querySelector('.thumb-max');
        const fFill = filtBox.querySelector('.dual-track-fill');
        const fTxt = filtBox.querySelector('.filt-readout');
        const syncFilt = () => {
          const a = parseFloat(fMin.value);
          const b = parseFloat(fMax.value);
          layer.audioFilter.lowCutHz = normToHz(Math.min(a, b));
          layer.audioFilter.highCutHz = normToHz(Math.max(a, b));
          fFill.style.left = `${Math.min(a, b) * 100}%`;
          fFill.style.width = `${Math.max(1, Math.abs(b - a) * 100)}%`;
          fTxt.textContent = `${formatHz(layer.audioFilter.lowCutHz)} – ${formatHz(layer.audioFilter.highCutHz)}`;
          this.markDirty();
        };
        fMin.addEventListener('input', syncFilt);
        fMax.addEventListener('input', syncFilt);
        card.appendChild(filtBox);

        // Layer ScopedParams
        const paramKeys = ['opacity', 'scale', 'rotationSpeed', 'primaryParam', 'secondaryParam', 'tertiaryParam'];
        paramKeys.forEach((pk) => {
          card.appendChild(this.buildScopedParamEl(layer[pk], () => this.markDirty()));
        });
      }

      container.appendChild(card);
    });
  }

  /* -------------------------------------------------------------------------
   * TAB 2: TRANSFORMERS (17 Post-FX & MilkDrop Shaders)
   * ------------------------------------------------------------------------- */
  renderTransformersTab(container) {
    const addBox = document.createElement('div');
    addBox.className = 'panel-card';
    addBox.innerHTML = `
      <div class="section-label">
        <span>Stackable Post-FX &amp; MilkDrop Shaders</span>
        <span class="mono" style="color:var(--dim)">17 Modules</span>
      </div>
      <div class="row">
        <select id="addTxSel" style="flex:1;">
          ${TransformerList.map((t) => `<option value="${t.id}">${t.displayName} (${t.category})</option>`).join('')}
        </select>
        <button type="button" id="addTxBtn" class="hud-btn primary">+ Add FX</button>
      </div>
    `;
    addBox.querySelector('#addTxBtn').addEventListener('click', () => {
      const txId = addBox.querySelector('#addTxSel').value;
      const existing = this.state.transformers.find((t) => t.type === txId);
      if (existing) {
        existing.enabled = true;
        this.state.expandedTxId = existing.id;
      } else {
        const node = createTransformer(txId, true);
        this.state.transformers.push(node);
        this.state.expandedTxId = node.id;
      }
      this.markDirty();
      this.renderActiveTab();
    });
    container.appendChild(addBox);

    // Quick toggle chips for all 17 transformers
    const quickCard = document.createElement('div');
    quickCard.className = 'panel-card';
    quickCard.innerHTML = '<div class="section-label"><span>Quick Toggle Matrix</span></div><div class="row" id="txChipMatrix"></div>';
    const matrix = quickCard.querySelector('#txChipMatrix');
    TransformerList.forEach((def) => {
      const node = this.state.transformers.find((t) => t.type === def.id);
      const isOn = Boolean(node && node.enabled);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `chip-btn ${def.category === 'MilkDrop' ? 'magenta' : ''} ${isOn ? 'active' : ''}`;
      btn.textContent = def.displayName.replace('MilkDrop ', 'MD ');
      btn.addEventListener('click', () => {
        if (node) {
          node.enabled = !node.enabled;
          if (node.enabled) this.state.expandedTxId = node.id;
        } else {
          const created = createTransformer(def.id, true);
          this.state.transformers.push(created);
          this.state.expandedTxId = created.id;
        }
        this.markDirty();
        this.renderActiveTab();
      });
      matrix.appendChild(btn);
    });
    container.appendChild(quickCard);

    // Active transformer detail cards
    this.state.transformers.forEach((node, idx) => {
      const def = TransformerTypes[node.type];
      if (!def) return;
      const expanded = this.state.expandedTxId === node.id;
      const card = document.createElement('div');
      card.className = `panel-card ${node.enabled ? '' : 'disabled-card'}`;

      const header = document.createElement('div');
      header.className = 'card-header';
      header.innerHTML = `
        <div class="card-title-wrap">
          <span class="mini-tag ${def.category === 'MilkDrop' ? 'milk' : ''}">${def.category}</span>
          <span class="card-title">${def.displayName}</span>
        </div>
        <div class="row" style="gap:4px;flex-wrap:nowrap;">
          <button type="button" class="icon-btn ${node.enabled ? 'active' : ''}" data-act="toggle">${node.enabled ? 'ON' : 'OFF'}</button>
          <button type="button" class="icon-btn ${node.locked ? 'locked' : ''}" data-act="lock">${node.locked ? '🔒' : '🔓'}</button>
          <button type="button" class="icon-btn danger" data-act="del">✕</button>
        </div>
      `;
      header.querySelector('.card-title-wrap').addEventListener('click', () => {
        this.state.expandedTxId = expanded ? null : node.id;
        this.renderActiveTab();
      });
      header.querySelector('[data-act="toggle"]').addEventListener('click', () => {
        node.enabled = !node.enabled;
        this.markDirty();
        this.renderActiveTab();
      });
      header.querySelector('[data-act="lock"]').addEventListener('click', () => {
        node.locked = !node.locked;
        this.markDirty();
        this.renderActiveTab();
      });
      header.querySelector('[data-act="del"]').addEventListener('click', () => {
        this.state.transformers.splice(idx, 1);
        this.markDirty();
        this.renderActiveTab();
      });
      card.appendChild(header);

      if (expanded) {
        const desc = document.createElement('div');
        desc.className = 'card-subtitle';
        desc.textContent = def.description;
        card.appendChild(desc);
        card.appendChild(this.buildScopedParamEl(node.amount, () => this.markDirty()));
        card.appendChild(this.buildScopedParamEl(node.frequency, () => this.markDirty()));
        card.appendChild(this.buildScopedParamEl(node.phaseOrDrift, () => this.markDirty()));
      }
      container.appendChild(card);
    });
  }

  /* -------------------------------------------------------------------------
   * TAB 3: TEMPO & 3 MASTER LFO BUSES
   * ------------------------------------------------------------------------- */
  renderLfoTempoTab(container) {
    const ts = this.state.dspSettings.tempoSync;
    const snap = this.lastTempoSnap;

    const tempoCard = document.createElement('div');
    tempoCard.className = 'panel-card';
    tempoCard.innerHTML = `
      <div class="section-label">
        <span>Tempo-Sync Clock &amp; PLL</span>
        <span class="mono" style="color:var(--amber)">Conf ${Math.round(snap.confidence * 100)}%</span>
      </div>
      <button type="button" id="bigTapBtn" class="tap-tempo-pad">
        <div>
          <div style="font-size:0.72rem;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:0.08em;">Tap Tempo (or Space)</div>
          <div style="font-size:0.74rem;color:var(--dim);">Snaps downbeat &amp; averages intervals</div>
        </div>
        <div class="tap-bpm-big mono" id="tabBpmVal">${Math.round(snap.effectiveBpm)} BPM</div>
      </button>
      <div class="row">
        ${Object.values(TempoSyncMode).map((m) => `<button type="button" class="chip-btn mode-btn ${ts.mode === m.id ? 'active' : ''}" data-mode="${m.id}">${m.label}</button>`).join('')}
      </div>
      <div class="row">
        <button type="button" class="chip-btn" id="bpmHalf">÷2</button>
        <button type="button" class="chip-btn ${ts.bpmMultiplier === 1 ? 'active' : ''}" id="bpmOne">1x</button>
        <button type="button" class="chip-btn" id="bpmDbl">×2</button>
        <button type="button" class="chip-btn amber active" id="bpmSync1" style="margin-left:auto;">Sync 1</button>
      </div>
      <div class="slider-row">
        <div class="slider-label-row"><span>Manual / Fallback BPM</span><span class="val mono" id="manBpmTxt">${Math.round(ts.manualBpm)} BPM</span></div>
        <input type="range" class="sk-slider" id="manBpmSlider" min="40" max="220" step="1" value="${ts.manualBpm}" />
      </div>
      <div class="row">
        <button type="button" class="chip-btn ${ts.lockVisualOscillators ? 'active' : ''}" id="lockVisClkBtn">Lock Visual Clock: ${ts.lockVisualOscillators ? 'ON' : 'OFF'}</button>
        <button type="button" class="chip-btn magenta ${ts.quantizeTransformerChanges ? 'active' : ''}" id="quantTxBtn">FX Beat Quantize: ${ts.quantizeTransformerChanges ? 'ON' : 'OFF'}</button>
      </div>
      <div class="row-between">
        <span class="card-subtitle">FX Quantize Grid</span>
        <select id="quantDivSel">
          ${BeatDivision.map((d) => `<option value="${d.id}" ${d.id === ts.transformerQuantizeDivision ? 'selected' : ''}>${d.label}</option>`).join('')}
        </select>
      </div>
    `;

    tempoCard.querySelector('#bigTapBtn').addEventListener('click', () => this.recordTapTempo());
    tempoCard.querySelectorAll('.mode-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        ts.mode = btn.getAttribute('data-mode');
        this.markDirty();
        this.renderActiveTab();
      });
    });
    tempoCard.querySelector('#bpmHalf').addEventListener('click', () => {
      ts.bpmMultiplier = clamp(ts.bpmMultiplier * 0.5, 0.25, 4);
      this.renderActiveTab();
    });
    tempoCard.querySelector('#bpmOne').addEventListener('click', () => {
      ts.bpmMultiplier = 1;
      this.renderActiveTab();
    });
    tempoCard.querySelector('#bpmDbl').addEventListener('click', () => {
      ts.bpmMultiplier = clamp(ts.bpmMultiplier * 2, 0.25, 4);
      this.renderActiveTab();
    });
    tempoCard.querySelector('#bpmSync1').addEventListener('click', () => {
      this.tempoEngine.syncDownbeatPhase();
      this.showToast('Downbeat phase snapped to 1');
    });
    const manSlider = tempoCard.querySelector('#manBpmSlider');
    manSlider.addEventListener('input', () => {
      ts.manualBpm = parseFloat(manSlider.value);
      tempoCard.querySelector('#manBpmTxt').textContent = `${Math.round(ts.manualBpm)} BPM`;
      if (ts.mode !== 'MANUAL_BPM') ts.mode = 'MANUAL_BPM';
    });
    tempoCard.querySelector('#lockVisClkBtn').addEventListener('click', () => {
      ts.lockVisualOscillators = !ts.lockVisualOscillators;
      this.renderActiveTab();
    });
    tempoCard.querySelector('#quantTxBtn').addEventListener('click', () => {
      ts.quantizeTransformerChanges = !ts.quantizeTransformerChanges;
      this.renderActiveTab();
    });
    tempoCard.querySelector('#quantDivSel').addEventListener('change', (e) => {
      ts.transformerQuantizeDivision = e.target.value;
    });
    container.appendChild(tempoCard);

    // 3 Global Master LFO Buses
    this.state.lfoBank.forEach((lfo, idx) => {
      const card = document.createElement('div');
      card.className = `panel-card ${lfo.enabled ? '' : 'disabled-card'}`;
      card.innerHTML = `
        <div class="card-header">
          <div class="row">
            <span class="mini-tag ${idx === 1 ? 'milk' : idx === 2 ? 'amber' : ''}">BUS ${lfo.id}</span>
            <span class="card-title">${lfo.name}</span>
          </div>
          <div class="row">
            <button type="button" class="chip-btn ${lfo.tempoSynced ? 'active' : ''}" data-act="sync">${lfo.tempoSynced ? 'BPM Sync' : 'Free Hz'}</button>
            <button type="button" class="icon-btn ${lfo.enabled ? 'active' : ''}" data-act="en">${lfo.enabled ? 'ON' : 'OFF'}</button>
          </div>
        </div>
        <canvas class="scope-canvas" id="lfoScope${idx}" width="320" height="54"></canvas>
        <div class="row">
          ${LfoWaveform.map((w) => `<button type="button" class="chip-btn magenta wf-btn ${lfo.waveform === w.id ? 'active' : ''}" data-wf="${w.id}">${w.shortLabel}</button>`).join('')}
        </div>
        <div class="row-between">
          ${lfo.tempoSynced ? `
            <span class="card-subtitle">Beat Division</span>
            <select class="lfo-div-sel">
              ${BeatDivision.map((d) => `<option value="${d.id}" ${d.id === lfo.beatDivision ? 'selected' : ''}>${d.label}</option>`).join('')}
            </select>
          ` : `
            <div class="slider-row" style="width:100%;">
              <div class="slider-label-row"><span>Rate</span><span class="val mono lfo-hz-txt">${lfo.rateHz.toFixed(2)} Hz</span></div>
              <input type="range" class="sk-slider lfo-hz-sl" min="0.05" max="12" step="0.05" value="${lfo.rateHz}" />
            </div>
          `}
        </div>
        <div class="grid-2">
          <div class="slider-row">
            <div class="slider-label-row"><span>Depth</span><span class="val mono d-txt">${Math.round(lfo.depth * 100)}%</span></div>
            <input type="range" class="sk-slider d-sl" min="0" max="1" step="0.02" value="${lfo.depth}" />
          </div>
          <div class="slider-row">
            <div class="slider-label-row"><span>Phase</span><span class="val mono p-txt">${Math.round(lfo.phaseDeg)}°</span></div>
            <input type="range" class="sk-slider p-sl" min="0" max="360" step="5" value="${lfo.phaseDeg}" />
          </div>
        </div>
        <div class="row">
          <button type="button" class="chip-btn ${lfo.retriggerOnBeat ? 'active' : ''}" data-act="retrig">Beat Retrigger: ${lfo.retriggerOnBeat ? 'ON' : 'OFF'}</button>
          <button type="button" class="chip-btn" data-act="patch-scale" style="margin-left:auto;">Patch → Layer 1 Scale</button>
          <button type="button" class="chip-btn" data-act="patch-hue">Patch → Hue</button>
        </div>
      `;

      card.querySelector('[data-act="en"]').addEventListener('click', () => {
        lfo.enabled = !lfo.enabled;
        this.renderActiveTab();
      });
      card.querySelector('[data-act="sync"]').addEventListener('click', () => {
        lfo.tempoSynced = !lfo.tempoSynced;
        this.renderActiveTab();
      });
      card.querySelectorAll('.wf-btn').forEach((b) => {
        b.addEventListener('click', () => {
          lfo.waveform = b.getAttribute('data-wf');
          this.renderActiveTab();
        });
      });
      const divSel = card.querySelector('.lfo-div-sel');
      if (divSel) divSel.addEventListener('change', (e) => { lfo.beatDivision = e.target.value; });
      const hzSl = card.querySelector('.lfo-hz-sl');
      if (hzSl) hzSl.addEventListener('input', () => {
        lfo.rateHz = parseFloat(hzSl.value);
        card.querySelector('.lfo-hz-txt').textContent = `${lfo.rateHz.toFixed(2)} Hz`;
      });
      const dSl = card.querySelector('.d-sl');
      dSl.addEventListener('input', () => {
        lfo.depth = parseFloat(dSl.value);
        card.querySelector('.d-txt').textContent = `${Math.round(lfo.depth * 100)}%`;
      });
      const pSl = card.querySelector('.p-sl');
      pSl.addEventListener('input', () => {
        lfo.phaseDeg = parseFloat(pSl.value);
        card.querySelector('.p-txt').textContent = `${Math.round(lfo.phaseDeg)}°`;
      });
      card.querySelector('[data-act="retrig"]').addEventListener('click', () => {
        lfo.retriggerOnBeat = !lfo.retriggerOnBeat;
        this.renderActiveTab();
      });
      card.querySelector('[data-act="patch-scale"]').addEventListener('click', () => {
        if (this.state.layers[0]) {
          this.state.layers[0].scale.driver = `LFO_BUS_${lfo.id}`;
          this.markDirty();
          this.showToast(`Patched ${lfo.name} → Layer 1 Scale`);
        }
      });
      card.querySelector('[data-act="patch-hue"]').addEventListener('click', () => {
        this.state.colorEngine.hueShift.driver = `LFO_BUS_${lfo.id}`;
        this.markDirty();
        this.showToast(`Patched ${lfo.name} → Color Hue Shift`);
      });

      container.appendChild(card);
    });
  }

  drawLfoOscilloscopes(tempoSnap) {
    const bpmEl = document.getElementById('tabBpmVal');
    if (bpmEl) bpmEl.textContent = `${Math.round(tempoSnap.effectiveBpm)} BPM`;
    const colors = ['#00F5D4', '#FF2A85', '#FFB703'];
    for (let i = 0; i < 3; i++) {
      const c = document.getElementById(`lfoScope${i}`);
      if (!c) continue;
      const ctx = c.getContext('2d');
      const w = c.width;
      const h = c.height;
      ctx.fillStyle = '#05040f';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(154,170,255,0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, h * 0.5);
      ctx.lineTo(w, h * 0.5);
      ctx.stroke();

      const hist = this.tempoEngine.lfoHistory[i];
      const cur = this.tempoEngine.historyCursor;
      ctx.strokeStyle = colors[i];
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x < hist.length; x++) {
        const idx = (cur + 1 + x) % hist.length;
        const px = (x / (hist.length - 1)) * w;
        const py = h - 6 - hist[idx] * (h - 12);
        if (x === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Current value dot
      const lastY = h - 6 - tempoSnap.lfoBusValues[i] * (h - 12);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(w - 3, lastY, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* -------------------------------------------------------------------------
   * TAB 4: COLOR ENGINE & 12 PALETTES + CUSTOM STOP EDITOR
   * ------------------------------------------------------------------------- */
  renderPalettesTab(container) {
    const ce = this.state.colorEngine;

    const headCard = document.createElement('div');
    headCard.className = 'panel-card';
    headCard.innerHTML = `
      <div class="row-between">
        <span class="section-label" style="margin:0;">12 Curated Palettes</span>
        <div class="row">
          <button type="button" class="chip-btn ${ce.useCustomPalette ? 'active' : ''}" id="toggleCustomPalBtn">Custom Stops</button>
          <button type="button" class="icon-btn ${ce.locked ? 'locked' : ''}" id="lockColorBtn" title="Lock Palette">${ce.locked ? '🔒' : '🔓'}</button>
        </div>
      </div>
      <div class="palette-mini-grid" id="palGrid"></div>
    `;
    headCard.querySelector('#toggleCustomPalBtn').addEventListener('click', () => {
      ce.useCustomPalette = !ce.useCustomPalette;
      this.markDirty();
      this.renderActiveTab();
    });
    headCard.querySelector('#lockColorBtn').addEventListener('click', () => {
      ce.locked = !ce.locked;
      this.markDirty();
      this.renderActiveTab();
    });

    const pGrid = headCard.querySelector('#palGrid');
    Palettes.forEach((p) => {
      const tile = document.createElement('div');
      tile.className = `palette-tile ${!ce.useCustomPalette && ce.paletteId === p.id ? 'active' : ''}`;
      tile.innerHTML = `
        <div class="palette-swatches">${p.colors.map((hex) => `<span style="background:${hex}"></span>`).join('')}</div>
        <div class="palette-tile-name">${p.name}</div>
      `;
      tile.addEventListener('click', () => {
        ce.paletteId = p.id;
        ce.useCustomPalette = false;
        this.markDirty();
        this.renderActiveTab();
      });
      pGrid.appendChild(tile);
    });
    container.appendChild(headCard);

    if (ce.useCustomPalette) {
      const customCard = document.createElement('div');
      customCard.className = 'panel-card';
      customCard.innerHTML = `
        <div class="row-between">
          <span class="section-label" style="margin:0;">Custom Palette (2–5 Stops)</span>
          <button type="button" class="chip-btn" id="addStopBtn" ${ce.customColors.length >= 5 ? 'disabled' : ''}>+ Add Stop</button>
        </div>
        <div class="row" id="customStopsRow"></div>
      `;
      const row = customCard.querySelector('#customStopsRow');
      ce.customColors.forEach((hex, idx) => {
        const stopWrap = document.createElement('div');
        stopWrap.className = 'row';
        stopWrap.style.gap = '4px';
        stopWrap.innerHTML = `
          <input type="color" value="${hex}" style="width:36px;height:28px;border:none;background:none;cursor:pointer;" />
          ${ce.customColors.length > 2 ? '<button type="button" class="icon-btn danger" style="width:22px;height:22px;">✕</button>' : ''}
        `;
        stopWrap.querySelector('input').addEventListener('input', (e) => {
          ce.customColors[idx] = e.target.value;
          this.markDirty();
        });
        const rm = stopWrap.querySelector('button');
        if (rm) rm.addEventListener('click', () => {
          ce.customColors.splice(idx, 1);
          this.markDirty();
          this.renderActiveTab();
        });
        row.appendChild(stopWrap);
      });
      customCard.querySelector('#addStopBtn').addEventListener('click', () => {
        if (ce.customColors.length < 5) {
          ce.customColors.push('#00F5D4');
          this.markDirty();
          this.renderActiveTab();
        }
      });
      container.appendChild(customCard);
    }

    const modCard = document.createElement('div');
    modCard.className = 'panel-card';
    modCard.innerHTML = '<div class="section-label"><span>Live HSV &amp; Chroma Modulation</span></div>';
    ['hueShift', 'hueDriftSpeed', 'saturation', 'contrast', 'beatFlash'].forEach((k) => {
      modCard.appendChild(this.buildScopedParamEl(ce[k], () => this.markDirty()));
    });
    container.appendChild(modCard);
  }

  /* -------------------------------------------------------------------------
   * TAB 5: PRESETS & CROSS-FADE TRANSITION ENGINE
   * ------------------------------------------------------------------------- */
  renderPresetsTab(container) {
    const tr = this.state.presetTransition;

    const actionsCard = document.createElement('div');
    actionsCard.className = 'panel-card';
    actionsCard.innerHTML = `
      <div class="section-label"><span>Studio Snapshot Manager</span></div>
      <div class="row">
        <input type="text" id="newPresetName" placeholder="New preset name..." style="flex:1;" />
        <button type="button" class="hud-btn primary" id="saveNewPresetBtn">Save New</button>
      </div>
      <div class="row">
        <button type="button" class="chip-btn" id="exportJsonBtn">Export JSON</button>
        <button type="button" class="chip-btn" id="importJsonBtn">Import JSON</button>
        <input type="file" id="importJsonInput" accept="application/json" style="display:none;" />
        <button type="button" class="chip-btn" id="revertPresetBtn" style="margin-left:auto;">Revert</button>
      </div>
    `;
    actionsCard.querySelector('#saveNewPresetBtn').addEventListener('click', () => {
      const rawName = actionsCard.querySelector('#newPresetName').value.trim();
      const name = rawName || `Custom Patch ${this.userPresets.length + 1}`;
      const activeLayers = this.state.layers.filter((l) => l.enabled).length;
      const activeTx = this.state.transformers.filter((t) => t.enabled).length;
      const newPreset = {
        id: uid('user_preset'),
        name,
        subtitle: `${activeLayers} layers • ${activeTx} FX • User Snapshot`,
        paletteId: this.state.colorEngine.paletteId,
        isBuiltIn: false,
        layers: cloneDeep(this.state.layers),
        transformers: cloneDeep(this.state.transformers),
        colorEngine: cloneDeep(this.state.colorEngine),
        lfoBank: cloneDeep(this.state.lfoBank),
      };
      this.userPresets.unshift(newPreset);
      this.saveUserPresets();
      this.state.activePresetId = newPreset.id;
      this.state.hasUnsavedChanges = false;
      this.renderActiveTab();
      this.showToast(`Saved "${name}"`);
    });
    actionsCard.querySelector('#revertPresetBtn').addEventListener('click', () => {
      const found = this.allPresets().find((p) => p.id === this.state.activePresetId);
      if (found) this.loadPreset(found);
    });
    actionsCard.querySelector('#exportJsonBtn').addEventListener('click', () => {
      const payload = {
        name: 'SoundKandee Web Patch',
        layers: this.state.layers,
        transformers: this.state.transformers,
        colorEngine: this.state.colorEngine,
        lfoBank: this.state.lfoBank,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `soundkandee-patch-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('Exported patch JSON');
    });
    const impInput = actionsCard.querySelector('#importJsonInput');
    actionsCard.querySelector('#importJsonBtn').addEventListener('click', () => impInput.click());
    impInput.addEventListener('change', async () => {
      const f = impInput.files?.[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (Array.isArray(parsed.layers) && Array.isArray(parsed.transformers)) {
          this.loadPreset({
            id: uid('imported'),
            name: parsed.name || f.name.replace(/\.json$/i, ''),
            subtitle: 'Imported JSON Patch',
            isBuiltIn: false,
            layers: parsed.layers,
            transformers: parsed.transformers,
            colorEngine: parsed.colorEngine || defaultColorEngine(),
            lfoBank: parsed.lfoBank || defaultLfoBank(),
          });
        }
      } catch {
        this.showToast('Invalid SoundKandee JSON file');
      }
    });
    container.appendChild(actionsCard);

    // Transition settings
    const trCard = document.createElement('div');
    trCard.className = 'panel-card';
    trCard.innerHTML = `
      <div class="row-between">
        <span class="section-label" style="margin:0;">Cross-Fade Transitions</span>
        <button type="button" class="chip-btn ${tr.enabled ? 'active' : ''}" id="trEnableBtn">${tr.enabled ? 'ON' : 'OFF'}</button>
      </div>
      <div class="row">
        ${TransitionCurves.map((c) => `<button type="button" class="chip-btn tr-curve-btn ${tr.curve === c.id ? 'active' : ''}" data-c="${c.id}">${c.label}</button>`).join('')}
      </div>
      <div class="slider-row">
        <div class="slider-label-row"><span>Cross-Fade Duration</span><span class="val mono" id="trDurTxt">${tr.durationMs} ms</span></div>
        <input type="range" class="sk-slider" id="trDurSl" min="0" max="2500" step="50" value="${tr.durationMs}" />
      </div>
    `;
    trCard.querySelector('#trEnableBtn').addEventListener('click', () => {
      tr.enabled = !tr.enabled;
      this.renderActiveTab();
    });
    trCard.querySelectorAll('.tr-curve-btn').forEach((b) => {
      b.addEventListener('click', () => {
        tr.curve = b.getAttribute('data-c');
        this.renderActiveTab();
      });
    });
    const trSl = trCard.querySelector('#trDurSl');
    trSl.addEventListener('input', () => {
      tr.durationMs = parseInt(trSl.value, 10);
      trCard.querySelector('#trDurTxt').textContent = `${tr.durationMs} ms`;
    });
    container.appendChild(trCard);

    // User Presets
    if (this.userPresets.length) {
      const lbl = document.createElement('div');
      lbl.className = 'section-label';
      lbl.textContent = `Saved User Presets (${this.userPresets.length})`;
      container.appendChild(lbl);
      this.userPresets.forEach((p, idx) => {
        const card = document.createElement('div');
        card.className = 'panel-card';
        if (this.state.activePresetId === p.id) card.style.borderColor = 'var(--cyan)';
        card.innerHTML = `
          <div class="card-header">
            <div class="card-title-wrap">
              <span class="mini-tag amber">USER</span>
              <span class="card-title">${p.name}</span>
            </div>
            <div class="row" style="gap:4px;">
              <button type="button" class="chip-btn" data-act="ow">Overwrite</button>
              <button type="button" class="icon-btn danger" data-act="del">✕</button>
            </div>
          </div>
          <div class="card-subtitle">${p.subtitle}</div>
        `;
        card.querySelector('.card-title-wrap').addEventListener('click', () => this.loadPreset(p));
        card.querySelector('[data-act="ow"]').addEventListener('click', () => {
          p.layers = cloneDeep(this.state.layers);
          p.transformers = cloneDeep(this.state.transformers);
          p.colorEngine = cloneDeep(this.state.colorEngine);
          p.lfoBank = cloneDeep(this.state.lfoBank);
          this.saveUserPresets();
          this.state.hasUnsavedChanges = false;
          this.updateHudSummary();
          this.showToast(`Overwrote "${p.name}"`);
        });
        card.querySelector('[data-act="del"]').addEventListener('click', () => {
          this.userPresets.splice(idx, 1);
          this.saveUserPresets();
          this.renderActiveTab();
        });
        container.appendChild(card);
      });
    }

    // Built-in Presets
    const bLbl = document.createElement('div');
    bLbl.className = 'section-label';
    bLbl.textContent = '8 Built-In Studio Presets';
    container.appendChild(bLbl);

    this.builtInPresets.forEach((p) => {
      const isAct = this.state.activePresetId === p.id;
      const card = document.createElement('div');
      card.className = 'panel-card';
      card.style.cursor = 'pointer';
      if (isAct) card.style.borderColor = 'var(--cyan)';
      const pal = Palettes.find((x) => x.id === p.paletteId) || Palettes[0];
      card.innerHTML = `
        <div class="card-header">
          <span class="card-title">${p.name}</span>
          <span class="mono" style="font-size:0.68rem;color:var(--dim)">${p.layers.length}L • ${p.transformers.length}FX</span>
        </div>
        <div class="card-subtitle">${p.subtitle}</div>
        <div class="palette-swatches" style="height:6px;margin:2px 0 0;">
          ${pal.colors.map((hex) => `<span style="background:${hex}"></span>`).join('')}
        </div>
      `;
      card.addEventListener('click', () => this.loadPreset(p));
      container.appendChild(card);
    });
  }

  /* -------------------------------------------------------------------------
   * TAB 6: AUDIO SOURCES, LIVE FFT MONITOR, SYNTH FALLBACK & DSP
   * ------------------------------------------------------------------------- */
  renderAudioDspTab(container) {
    const dsp = this.state.dspSettings;
    const synth = this.state.synthConfig;

    // Live Spectrum + Waveform Monitor
    const monCard = document.createElement('div');
    monCard.className = 'panel-card';
    monCard.innerHTML = `
      <div class="section-label">
        <span>Real-Time 64-Band FFT &amp; Oscilloscope</span>
        <span class="mono" id="dspReadoutTag" style="color:var(--cyan)">-60 dB</span>
      </div>
      <canvas class="dsp-monitor-canvas" id="dspMonitorCanvas" width="340" height="104"></canvas>
    `;
    container.appendChild(monCard);

    // 4 Audio Input Sources
    const srcCard = document.createElement('div');
    srcCard.className = 'panel-card';
    const sources = [
      { id: 'SYNTH_IDLE', label: 'Synth Idle' },
      { id: 'MICROPHONE', label: 'Microphone' },
      { id: 'SYSTEM_TAB', label: 'Tab / App Audio' },
      { id: 'AUDIO_FILE', label: 'Audio File' },
    ];
    srcCard.innerHTML = `
      <div class="section-label"><span>Audio Capture Source</span></div>
      <div class="grid-2">
        ${sources.map((s) => `<button type="button" class="chip-btn src-btn ${this.audio.sourceMode === s.id ? 'active' : ''}" data-src="${s.id}">${s.label}</button>`).join('')}
      </div>
      ${this.audio.errorText ? `<div style="font-size:0.74rem;color:var(--magenta);">${this.audio.errorText}</div>` : ''}
      <div class="drop-zone" id="audioDropZone">
        ${this.audio.fileName ? `Loaded: <strong>${this.audio.fileName}</strong> (click to change)` : 'Drop an MP3 / WAV / OGG track here or click to browse'}
        <input type="file" id="audioFileInput" accept="audio/*" style="display:none;" />
      </div>
      ${this.audio.audioEl && this.audio.fileName ? `
        <div class="row-between">
          <button type="button" class="chip-btn active" id="filePlayPauseBtn">${this.audio.audioEl.paused ? '▶ Play Track' : '❚❚ Pause Track'}</button>
          <span class="mono" style="font-size:0.7rem;color:var(--dim);">Loops automatically</span>
        </div>
      ` : ''}
    `;
    srcCard.querySelectorAll('.src-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const mode = btn.getAttribute('data-src');
        await this.audio.selectSource(mode, () => {
          this.updateHudSummary();
          this.renderActiveTab();
        });
      });
    });
    const dz = srcCard.querySelector('#audioDropZone');
    const fi = srcCard.querySelector('#audioFileInput');
    dz.addEventListener('click', () => fi.click());
    fi.addEventListener('change', () => {
      const f = fi.files?.[0];
      if (f) {
        this.audio.loadAudioFile(f, () => {
          this.updateHudSummary();
          this.renderActiveTab();
        });
      }
    });
    const ppBtn = srcCard.querySelector('#filePlayPauseBtn');
    if (ppBtn) {
      ppBtn.addEventListener('click', () => {
        if (this.audio.audioEl.paused) this.audio.audioEl.play().catch(() => {});
        else this.audio.audioEl.pause();
        this.renderActiveTab();
      });
    }
    container.appendChild(srcCard);

    // Synthetic Idle Music Generator
    const synCard = document.createElement('div');
    synCard.className = 'panel-card';
    synCard.innerHTML = `
      <div class="row-between">
        <span class="section-label" style="margin:0;">Synthetic Idle Music</span>
        <button type="button" class="chip-btn magenta ${this.audio.synthAudible ? 'active' : ''}" id="tabAudibleSynthBtn">
          ${this.audio.synthAudible ? '🔊 Sound: ON' : '🔇 Visual-Only'}
        </button>
      </div>
      <div class="grid-2">
        ${SynthMusicStyles.map((st) => `<button type="button" class="chip-btn syn-style-btn ${synth.style === st.id ? 'active' : ''}" data-st="${st.id}">${st.label}</button>`).join('')}
      </div>
      <div class="grid-2">
        <div class="slider-row">
          <div class="slider-label-row"><span>Synth BPM</span><span class="val mono" id="synBpmTxt">${Math.round(synth.tempoBpm)}</span></div>
          <input type="range" class="sk-slider" id="synBpmSl" min="60" max="180" step="1" value="${synth.tempoBpm}" />
        </div>
        <div class="slider-row">
          <div class="slider-label-row"><span>Intensity</span><span class="val mono" id="synIntTxt">${Math.round(synth.intensity * 100)}%</span></div>
          <input type="range" class="sk-slider" id="synIntSl" min="0.2" max="1.2" step="0.05" value="${synth.intensity}" />
        </div>
      </div>
    `;
    synCard.querySelector('#tabAudibleSynthBtn').addEventListener('click', () => this.toggleAudibleSynth());
    synCard.querySelectorAll('.syn-style-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const stId = b.getAttribute('data-st');
        const stObj = SynthMusicStyles.find((s) => s.id === stId);
        synth.style = stId;
        if (stObj) synth.tempoBpm = stObj.defaultBpm;
        this.audio.statusText = `Synth Idle • ${stObj?.label || stId}`;
        this.renderActiveTab();
      });
    });
    synCard.querySelector('#synBpmSl').addEventListener('input', (e) => {
      synth.tempoBpm = parseFloat(e.target.value);
      synCard.querySelector('#synBpmTxt').textContent = Math.round(synth.tempoBpm);
    });
    synCard.querySelector('#synIntSl').addEventListener('input', (e) => {
      synth.intensity = parseFloat(e.target.value);
      synCard.querySelector('#synIntTxt').textContent = `${Math.round(synth.intensity * 100)}%`;
    });
    container.appendChild(synCard);

    // DSP Settings
    const dspCard = document.createElement('div');
    dspCard.className = 'panel-card';
    dspCard.innerHTML = `
      <div class="section-label"><span>Configurable FFT &amp; Beat DSP</span></div>
      <div class="row">
        ${Object.values(FftWindowType).map((w) => `<button type="button" class="chip-btn win-btn ${dsp.fftWindow === w.id ? 'active' : ''}" data-win="${w.id}">${w.label}</button>`).join('')}
      </div>
      <div class="slider-row">
        <div class="slider-label-row"><span>Input Gain</span><span class="val mono" id="gTxt">${dsp.inputGainDb.toFixed(1)} dB</span></div>
        <input type="range" class="sk-slider" id="gSl" min="-12" max="24" step="0.5" value="${dsp.inputGainDb}" />
      </div>
      <div class="slider-row">
        <div class="slider-label-row"><span>Bass Tilt EQ</span><span class="val mono" id="bTxt">${dsp.bassTiltDb.toFixed(1)} dB</span></div>
        <input type="range" class="sk-slider" id="bSl" min="-6" max="12" step="0.5" value="${dsp.bassTiltDb}" />
      </div>
      <div class="grid-2">
        <div class="slider-row">
          <div class="slider-label-row"><span>Smoothing</span><span class="val mono" id="sTxt">${Math.round(dsp.globalSmoothing * 100)}%</span></div>
          <input type="range" class="sk-slider" id="sSl" min="0" max="0.9" step="0.05" value="${dsp.globalSmoothing}" />
        </div>
        <div class="slider-row">
          <div class="slider-label-row"><span>Beat Thresh</span><span class="val mono" id="btTxt">${dsp.beatThreshold.toFixed(2)}x</span></div>
          <input type="range" class="sk-slider" id="btSl" min="1.05" max="2.5" step="0.05" value="${dsp.beatThreshold}" />
        </div>
      </div>
    `;
    dspCard.querySelectorAll('.win-btn').forEach((b) => {
      b.addEventListener('click', () => {
        dsp.fftWindow = b.getAttribute('data-win');
        this.renderActiveTab();
      });
    });
    dspCard.querySelector('#gSl').addEventListener('input', (e) => {
      dsp.inputGainDb = parseFloat(e.target.value);
      dspCard.querySelector('#gTxt').textContent = `${dsp.inputGainDb.toFixed(1)} dB`;
    });
    dspCard.querySelector('#bSl').addEventListener('input', (e) => {
      dsp.bassTiltDb = parseFloat(e.target.value);
      dspCard.querySelector('#bTxt').textContent = `${dsp.bassTiltDb.toFixed(1)} dB`;
    });
    dspCard.querySelector('#sSl').addEventListener('input', (e) => {
      dsp.globalSmoothing = parseFloat(e.target.value);
      dspCard.querySelector('#sTxt').textContent = `${Math.round(dsp.globalSmoothing * 100)}%`;
    });
    dspCard.querySelector('#btSl').addEventListener('input', (e) => {
      dsp.beatThreshold = parseFloat(e.target.value);
      dspCard.querySelector('#btTxt').textContent = `${dsp.beatThreshold.toFixed(2)}x`;
    });
    container.appendChild(dspCard);

    // Device Tap / Shake Randomizer
    const tapCard = document.createElement('div');
    tapCard.className = 'panel-card';
    const dt = this.state.deviceTap;
    tapCard.innerHTML = `
      <div class="row-between">
        <span class="section-label" style="margin:0;">Tap / Shake Randomizer</span>
        <button type="button" class="chip-btn amber ${dt.enabled ? 'active' : ''}" id="shakeEnBtn">${dt.enabled ? 'Motion: ON' : 'Motion: OFF'}</button>
      </div>
      <div class="row">
        <button type="button" class="chip-btn dt-act ${dt.action === 'RANDOMIZE' ? 'active' : ''}" data-a="RANDOMIZE">Randomize</button>
        <button type="button" class="chip-btn dt-act ${dt.action === 'MUTATE' ? 'active' : ''}" data-a="MUTATE">Mutate</button>
        <button type="button" class="chip-btn dt-act ${dt.action === 'NEXT_PRESET' ? 'active' : ''}" data-a="NEXT_PRESET">Next Preset</button>
        <button type="button" class="chip-btn amber active" id="simTapNowBtn" style="margin-left:auto;">Test Tap</button>
      </div>
    `;
    tapCard.querySelector('#shakeEnBtn').addEventListener('click', async () => {
      if (!dt.enabled && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
        try { await DeviceMotionEvent.requestPermission(); } catch {}
      }
      dt.enabled = !dt.enabled;
      this.renderActiveTab();
    });
    tapCard.querySelectorAll('.dt-act').forEach((b) => {
      b.addEventListener('click', () => {
        dt.action = b.getAttribute('data-a');
        this.renderActiveTab();
      });
    });
    tapCard.querySelector('#simTapNowBtn').addEventListener('click', () => this.executeDeviceTapAction());
    container.appendChild(tapCard);
  }

  drawDspMonitor(frame, usingSynthFallback) {
    const tag = document.getElementById('dspReadoutTag');
    if (tag) {
      tag.textContent = `${frame.rmsDb.toFixed(0)} dB • ${Math.round(frame.dominantHz)} Hz ${usingSynthFallback ? '• SYNTH' : '• LIVE'}`;
    }
    const c = document.getElementById('dspMonitorCanvas');
    if (!c) return;
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    ctx.fillStyle = '#05040f';
    ctx.fillRect(0, 0, w, h);

    // 64 logarithmic FFT bars
    const barW = w / 64;
    for (let i = 0; i < 64; i++) {
      const mag = frame.bands64[i];
      const bh = mag * (h - 22);
      const hue = 172 + (i / 64) * 160;
      ctx.fillStyle = `hsla(${hue}, 95%, 60%, 0.85)`;
      ctx.fillRect(i * barW + 1, h - bh, Math.max(1, barW - 1.5), bh);
    }

    // Waveform overlay
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < frame.waveform.length; i += 2) {
      const x = (i / (frame.waveform.length - 1)) * w;
      const y = 22 + frame.waveform[i] * 18;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Beat flash indicator
    if (frame.beatPulse > 0.15) {
      ctx.fillStyle = `rgba(255, 42, 133, ${(frame.beatPulse * 0.25).toFixed(2)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__soundKandeeStudio = new SoundKandeeStudioApp();
});
