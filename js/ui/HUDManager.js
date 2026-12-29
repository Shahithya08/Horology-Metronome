/**
 * Manages the in-game HUD DOM elements and updates via EventBus.
 */
export class HUDManager {
    /**
     * @param {import("../core/EventBus.js").EventBus} eventBus
     */
    constructor(eventBus) {
        this.eventBus = eventBus;

        this._hudEl = document.getElementById("in-game-hud");
        this._levelEl = document.getElementById("hud-level");
        this._targetTempoEl = document.getElementById("hud-target-tempo");
        this._cadenceEl = document.getElementById("hud-cadence");
        this._progressTextEl = document.getElementById("hud-progress-text");
        this._progressFillEl = document.getElementById("hud-progress-fill");
        this._progressTrackEl = this._progressFillEl?.parentElement || null;
        this._pauseBtn = document.getElementById("btn-pause");

        this._bindEvents();
    }

    _bindEvents() {
        this._pauseBtn?.addEventListener("click", () => {
            this.eventBus.emit("game:pause");
        });

        this.eventBus.on("hud:update", (data) => {
            if (!data) return;
            if (typeof data.level === "number") this.setLevel(data.level);
            if (typeof data.targetTempo === "number") this.setTargetTempo(data.targetTempo);
            if (typeof data.cadence === "number") this.setCurrentCadence(data.cadence);
            if (typeof data.progress === "number") this.setProgress(data.progress);
        });
    }

    show() {
        if (this._hudEl) this._hudEl.hidden = false;
    }

    hide() {
        if (this._hudEl) this._hudEl.hidden = true;
    }

    /**
     * @param {number} level
     */
    setLevel(level) {
        if (this._levelEl) {
            this._levelEl.textContent = String(level).padStart(2, "0");
        }
    }

    /**
     * @param {number} bpm
     */
    setTargetTempo(bpm) {
        if (this._targetTempoEl) {
            this._targetTempoEl.innerHTML = `${Math.round(bpm)} <small>BPM</small>`;
        }
    }

    /**
     * @param {number} bpm
     */
    setCurrentCadence(bpm) {
        if (this._cadenceEl) {
            this._cadenceEl.innerHTML = `${Math.round(bpm)} <small>BPM</small>`;
        }
    }

    /**
     * @param {number} ratio Value between 0 and 1
     */
    setProgress(ratio) {
        const clamped = Math.max(0, Math.min(1, ratio));
        const percent = Math.round(clamped * 100);
        if (this._progressTextEl) {
            this._progressTextEl.textContent = `${percent}%`;
        }
        if (this._progressFillEl) {
            this._progressFillEl.style.width = `${percent}%`;
        }
        if (this._progressTrackEl) {
            this._progressTrackEl.setAttribute("aria-valuenow", String(percent));
        }
    }
}
