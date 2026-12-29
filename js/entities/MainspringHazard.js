import { distance } from "../utils/math.js";

/**
 * Animated slipping mainspring coil hazard for Level 2.
 * Periodically winds up with a warning indicator, then slips—disrupting
 * nearby pendulum weights and timing if they are within its hazard radius.
 */
export class MainspringHazard {
    /**
     * @param {Object} options
     * @param {number} options.x
     * @param {number} options.y
     * @param {number} [options.radius=36]
     * @param {number} [options.cycleSeconds=5.5]
     * @param {number} [options.phaseOffset=0]
     */
    constructor({ x, y, radius = 36, cycleSeconds = 5.5, phaseOffset = 0 }) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.cycleSeconds = cycleSeconds;
        this._timer = phaseOffset;
        this._state = "idle"; // "idle" | "warning" | "slipping"
        this._dangerFlash = 0;
    }

    /**
     * @param {number} dt
     * @param {import("./TwoNodePendulum.js").TwoNodePendulum} pendulum
     * @returns {boolean} True if a weight was disrupted this frame
     */
    update(dt, pendulum) {
        this._timer = (this._timer + dt) % this.cycleSeconds;
        const t = this._timer / this.cycleSeconds;

        if (t < 0.62) {
            this._state = "idle";
        } else if (t < 0.85) {
            this._state = "warning";
        } else {
            this._state = "slipping";
        }

        if (this._dangerFlash > 0) {
            this._dangerFlash = Math.max(0, this._dangerFlash - dt * 3);
        }

        if (this._state !== "slipping") return false;

        // Check collision with pendulum weights
        const hit1 = distance(this.x, this.y, pendulum.weight1.x, pendulum.weight1.y) <= this.radius + pendulum.weight1.radius;
        const hit2 = distance(this.x, this.y, pendulum.weight2.x, pendulum.weight2.y) <= this.radius + pendulum.weight2.radius;

        if (hit1 || hit2) {
            this._dangerFlash = 1;
            return true;
        }
        return false;
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        ctx.save();
        ctx.translate(this.x, this.y);

        const isWarning = this._state === "warning";
        const isSlipping = this._state === "slipping";

        // Warning / danger aura
        if (isWarning || isSlipping) {
            ctx.strokeStyle = isSlipping
                ? "rgba(230, 74, 92, 0.85)"
                : "rgba(235, 168, 68, 0.65)";
            ctx.lineWidth = isSlipping ? 2.5 : 1.5;
            ctx.setLineDash(isWarning ? [6, 6] : []);
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + (isSlipping ? 8 : 4), 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        // Coiled mainspring spiral
        const turns = 3.5;
        const maxR = this.radius * 0.78;
        const tension = isWarning ? 0.85 : isSlipping ? 1.15 : 1.0;

        ctx.strokeStyle = isSlipping
            ? "#e64a5c"
            : isWarning
                ? "#eba844"
                : "rgba(197, 155, 67, 0.55)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        const steps = 60;
        for (let i = 0; i <= steps; i++) {
            const p = i / steps;
            const angle = p * turns * Math.PI * 2;
            const r = p * maxR * tension;
            const px = Math.cos(angle) * r;
            const py = Math.sin(angle) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Danger flash ring on collision
        if (this._dangerFlash > 0) {
            ctx.fillStyle = `rgba(230, 74, 92, ${this._dangerFlash * 0.3})`;
            ctx.beginPath();
            ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}
