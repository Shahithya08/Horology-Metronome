/**
 * Procedural Web Audio API sound & ambient music manager
 * with independent SFX and Music controls.
 */
export class AudioManager {
    /**
     * @param {import("../core/EventBus.js").EventBus} eventBus
     */
    constructor(eventBus) {
        this.eventBus = eventBus;
        this.sfxEnabled = true;
        this.musicEnabled = true;

        /** @type {AudioContext | null} */
        this._ctx = null;
        this._musicOsc = null;
        this._musicGain = null;
        this._tickToggle = false;

        this._bindEvents();
    }

    _ensureContext() {
        if (!this._ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            this._ctx = new AudioCtx();
        }
        if (this._ctx.state === "suspended") {
            this._ctx.resume();
        }
        return this._ctx;
    }

    _bindEvents() {
        this.eventBus.on("audio:sfx", ({ enabled }) => {
            this.sfxEnabled = Boolean(enabled);
        });

        this.eventBus.on("audio:music", ({ enabled }) => {
            this.musicEnabled = Boolean(enabled);
            if (this.musicEnabled) {
                this._startMusic();
            } else {
                this._stopMusic();
            }
        });

        this.eventBus.on("tempo:beat", () => {
            this.playTick();
        });

        this.eventBus.on("level:complete", () => {
            this.playSuccess();
        });

        // Subtle button clicks for all menu & HUD buttons
        document.addEventListener("click", (e) => {
            if (e.target instanceof HTMLElement && e.target.closest("button")) {
                this._ensureContext();
                if (this.musicEnabled && !this._musicOsc) {
                    this._startMusic();
                }
                this.playButtonClick();
            }
        });
    }

    playTick() {
        if (!this.sfxEnabled) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        this._tickToggle = !this._tickToggle;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(this._tickToggle ? 1150 : 920, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.025);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.035);
    }

    playButtonClick() {
        if (!this.sfxEnabled) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(680, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.04);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.05);
    }

    playSuccess() {
        if (!this.sfxEnabled) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        const notes = [523.25, 659.25, 783.99]; // C5, E5, G5
        const now = ctx.currentTime;

        notes.forEach((freq, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const start = now + idx * 0.09;

            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, start);

            gain.gain.setValueAtTime(0.001, start);
            gain.gain.linearRampToValueAtTime(0.08, start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);

            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(start);
            osc.stop(start + 0.6);
        });
    }

    playFailure() {
        if (!this.sfxEnabled) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.45);

        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.5);
    }

    _startMusic() {
        if (!this.musicEnabled || this._musicOsc) return;
        const ctx = this._ensureContext();
        if (!ctx) return;

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(110, ctx.currentTime); // Warm A2 drone

        gain.gain.setValueAtTime(0.02, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();

        this._musicOsc = osc;
        this._musicGain = gain;
    }

    _stopMusic() {
        if (this._musicOsc) {
            try {
                this._musicOsc.stop();
                this._musicOsc.disconnect();
            } catch {
                // Ignore if already stopped
            }
            this._musicOsc = null;
            this._musicGain = null;
        }
    }
}
