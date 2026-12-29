/**
 * Manages target cadence, current BPM, and real-time beat tracking.
 */
export class TempoSystem {
    /**
     * @param {import("../core/EventBus.js").EventBus} eventBus
     * @param {Object} [options]
     * @param {number} [options.targetBpm=110]
     * @param {number} [options.toleranceBpm=5]
     */
    constructor(eventBus, { targetBpm = 110, toleranceBpm = 5 } = {}) {
        this.eventBus = eventBus;
        this.targetBpm = targetBpm;
        this.toleranceBpm = toleranceBpm;

        this.currentBpm = targetBpm;
        this.beatCount = 0;
        this.beatPhase = 0; // [0..1)
        this.syncProgress = 0; // [0..1]
        this.isOnTarget = false;

        this._beatAccumulator = 0;
    }

    /**
     * @param {number} targetBpm
     */
    setTargetBpm(targetBpm) {
        this.targetBpm = targetBpm;
    }

    /**
     * Update beat tracking and synchronization progress.
     * @param {number} dt Delta time in seconds
     * @param {number} currentBpm Current pendulum cadence in BPM
     */
    update(dt, currentBpm) {
        this.currentBpm = currentBpm;
        this.isOnTarget = Math.abs(this.currentBpm - this.targetBpm) <= this.toleranceBpm;

        const beatInterval = 60 / Math.max(20, this.currentBpm);
        this._beatAccumulator += dt;
        this.beatPhase = (this._beatAccumulator % beatInterval) / beatInterval;

        while (this._beatAccumulator >= beatInterval) {
            this._beatAccumulator -= beatInterval;
            this.beatCount += 1;
            this.eventBus.emit("tempo:beat", {
                bpm: this.currentBpm,
                targetBpm: this.targetBpm,
                beatCount: this.beatCount,
                isOnTarget: this.isOnTarget,
            });
        }

        // Smoothly advance or decay sync progress
        if (this.isOnTarget) {
            this.syncProgress = Math.min(1, this.syncProgress + dt * 0.22);
        } else {
            this.syncProgress = Math.max(0, this.syncProgress - dt * 0.08);
        }
    }

    reset() {
        this.beatCount = 0;
        this.beatPhase = 0;
        this.syncProgress = 0;
        this._beatAccumulator = 0;
    }
}
