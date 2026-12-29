import { lerp } from "../utils/math.js";

/**
 * Metallic platform synchronized with the target tempo,
 * displaying clear visual indicators for correct and incorrect cadence.
 */
export class MovingPlatform {
    /**
     * @param {Object} options
     * @param {number} options.centerX
     * @param {number} options.y
     * @param {number} [options.width=220]
     * @param {number} [options.height=22]
     * @param {number} [options.range=180]
     */
    constructor({ centerX, y, width = 220, height = 22, range = 180 }) {
        this.centerX = centerX;
        this.y = y;
        this.width = width;
        this.height = height;
        this.range = range;

        this.x = centerX - width * 0.5;
        this._phase = 0;
        this._isOnTarget = false;
        this._syncBlend = 0; // 0 = incorrect cadence, 1 = correct cadence
        this._beatPulse = 0;
    }

    /**
     * @param {number} dt
     * @param {number} targetBpm
     * @param {boolean} isOnTarget
     */
    update(dt, targetBpm, isOnTarget) {
        this._isOnTarget = isOnTarget;

        // Smoothly transition visual cadence state
        const targetBlend = isOnTarget ? 1 : 0;
        this._syncBlend = lerp(this._syncBlend, targetBlend, 1 - Math.exp(-8 * dt));

        if (this._beatPulse > 0) {
            this._beatPulse = Math.max(0, this._beatPulse - dt * 3.5);
        }

        // Synchronize platform oscillation to target BPM
        const omega = (Math.PI * Math.max(20, targetBpm)) / 60;
        this._phase += dt * omega;

        const offsetX = Math.sin(this._phase) * this.range;
        this.x = this.centerX + offsetX - this.width * 0.5;
    }

    /**
     * Trigger a subtle visual pulse on each pendulum beat.
     */
    onBeat() {
        this._beatPulse = 1;
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        ctx.save();

        // Recessed guide rail
        const railLeft = this.centerX - this.range - this.width * 0.5;
        const railWidth = this.range * 2 + this.width;
        const railY = this.y + this.height * 0.5;

        ctx.strokeStyle = "rgba(197, 155, 67, 0.22)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(railLeft, railY);
        ctx.lineTo(railLeft + railWidth, railY);
        ctx.stroke();

        // Rail end-stops
        for (const stopX of [railLeft, railLeft + railWidth]) {
            ctx.fillStyle = "rgba(197, 155, 67, 0.45)";
            ctx.beginPath();
            ctx.arc(stopX, railY, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        // Cadence glow (emerald-gold when on target, muted crimson-amber when off target)
        const onColor = `rgba(110, 214, 155, ${0.35 + this._beatPulse * 0.35})`;
        const offColor = `rgba(218, 92, 78, ${0.28 + this._beatPulse * 0.2})`;
        ctx.shadowColor = this._isOnTarget ? onColor : offColor;
        ctx.shadowBlur = 12 + this._beatPulse * 8;

        // Brushed gunmetal body
        const platGrad = ctx.createLinearGradient(this.x, this.y, this.x, this.y + this.height);
        platGrad.addColorStop(0, "#3a414f");
        platGrad.addColorStop(0.5, "#252a34");
        platGrad.addColorStop(1, "#181b22");

        ctx.fillStyle = platGrad;
        ctx.strokeStyle = this._isOnTarget
            ? "rgba(126, 224, 168, 0.85)"
            : "rgba(218, 108, 92, 0.72)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(this.x, this.y, this.width, this.height, 6);
        ctx.fill();
        ctx.stroke();

        // Reset shadow for crisp inner details
        ctx.shadowBlur = 0;

        // Center cadence jewel indicator
        const cx = this.x + this.width * 0.5;
        const cy = this.y + this.height * 0.5;
        ctx.fillStyle = this._isOnTarget ? "#7ee0a8" : "#da6c5c";
        ctx.beginPath();
        ctx.arc(cx, cy, 4.5 + this._beatPulse * 1.5, 0, Math.PI * 2);
        ctx.fill();

        // Brass end-cap rivets
        for (const rx of [this.x + 14, this.x + this.width - 14]) {
            ctx.fillStyle = "#c59b43";
            ctx.beginPath();
            ctx.arc(rx, cy, 3.2, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}
