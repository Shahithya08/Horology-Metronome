import { lerp } from "../utils/math.js";

/**
 * Interconnected rotating gear train that transfers momentum
 * synchronized with pendulum cadence and platform movement.
 */
export class GearTrain {
    constructor() {
        // Meshed gear chain: each gear's speed is derived from its tooth ratio
        // relative to the primary drive gear.
        this._gears = [
            { x: 250, y: 220, radius: 112, teeth: 24, dir: 1, alpha: 0.26, jewel: true },
            { x: 416, y: 312, radius: 78, teeth: 16, dir: -1, alpha: 0.3, jewel: false },
            { x: 1030, y: 235, radius: 104, teeth: 22, dir: -1, alpha: 0.24, jewel: true },
            { x: 874, y: 342, radius: 74, teeth: 16, dir: 1, alpha: 0.28, jewel: false },
            { x: 640, y: 495, radius: 136, teeth: 28, dir: 1, alpha: 0.2, jewel: true },
        ];

        this._angles = this._gears.map(() => 0);
        this._baseSpeed = 0;
        this._syncGlow = 0;
    }

    /**
     * @param {number} dt
     * @param {number} currentBpm
     * @param {boolean} isOnTarget
     */
    update(dt, currentBpm, isOnTarget) {
        // Base angular velocity proportional to pendulum cadence
        const targetSpeed = (currentBpm / 120) * 0.35;
        this._baseSpeed = lerp(this._baseSpeed, targetSpeed, 1 - Math.exp(-6 * dt));
        this._syncGlow = lerp(this._syncGlow, isOnTarget ? 1 : 0, 1 - Math.exp(-6 * dt));

        const baseTeeth = this._gears[0].teeth;
        for (let i = 0; i < this._gears.length; i++) {
            const gear = this._gears[i];
            const ratio = baseTeeth / gear.teeth;
            this._angles[i] += dt * this._baseSpeed * ratio * gear.dir;
        }
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        for (let i = 0; i < this._gears.length; i++) {
            const gear = this._gears[i];
            this._drawGear(ctx, gear, this._angles[i]);
        }
    }

    _drawGear(ctx, gear, rotation) {
        const { x, y, radius, teeth, alpha, jewel } = gear;
        const outerR = radius;
        const innerR = radius * 0.87;
        const rimR = radius * 0.72;
        const hubR = radius * 0.24;
        const step = (Math.PI * 2) / teeth;
        const boost = alpha + this._syncGlow * 0.1;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        ctx.strokeStyle = `rgba(227, 193, 120, ${boost})`;
        ctx.fillStyle = `rgba(197, 155, 67, ${boost * 0.16})`;
        ctx.lineWidth = 1.6;

        ctx.beginPath();
        for (let i = 0; i < teeth; i++) {
            const a0 = i * step;
            const a1 = a0 + step * 0.22;
            const a2 = a0 + step * 0.48;
            const a3 = a0 + step * 0.7;

            if (i === 0) {
                ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
            } else {
                ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
            }
            ctx.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
            ctx.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
            ctx.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, rimR, 0, Math.PI * 2);
        ctx.stroke();

        for (let s = 0; s < 5; s++) {
            const sa = (s * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
            ctx.lineTo(Math.cos(sa) * rimR, Math.sin(sa) * rimR);
            ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(0, 0, hubR, 0, Math.PI * 2);
        ctx.stroke();

        if (jewel) {
            ctx.fillStyle = `rgba(168, 48, 62, ${Math.min(0.7, boost * 2.2)})`;
            ctx.beginPath();
            ctx.arc(0, 0, hubR * 0.45, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}
