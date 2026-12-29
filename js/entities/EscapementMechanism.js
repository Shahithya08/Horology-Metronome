import { lerp } from "../utils/math.js";

/**
 * Anchor escapement-pallet mechanism that transfers pendulum motion
 * into controlled, discrete escape-wheel rotation.
 */
export class EscapementMechanism {
    /**
     * @param {Object} options
     * @param {number} options.pivotX
     * @param {number} options.pivotY
     * @param {number} [options.wheelYOffset=64]
     * @param {number} [options.wheelRadius=46]
     * @param {number} [options.teeth=15]
     */
    constructor({
        pivotX,
        pivotY,
        wheelYOffset = 64,
        wheelRadius = 46,
        teeth = 15,
    }) {
        this.pivotX = pivotX;
        this.pivotY = pivotY;
        this.wheelX = pivotX;
        this.wheelY = pivotY + wheelYOffset;
        this.wheelRadius = wheelRadius;
        this.teeth = teeth;

        this._stepAngle = (Math.PI * 2) / teeth;
        this._targetWheelAngle = 0;
        this._wheelAngle = 0;
        this._palletAngle = 0;
        this._contactSide = 0; // -1 left pallet, 1 right pallet, 0 none
        this._contactFlash = 0;
    }

    /**
     * Advance the escape wheel by half a tooth-step on each pendulum beat.
     */
    onBeat() {
        this._targetWheelAngle += this._stepAngle * 0.5;
        this._contactFlash = 1;
    }

    /**
     * @param {number} dt
     * @param {number} pendulumAngle Current upper pendulum angle in radians
     */
    update(dt, pendulumAngle) {
        // Pallet fork rocks in sync with the pendulum
        this._palletAngle = pendulumAngle * 0.85;

        // Smoothly step the escape wheel with crisp mechanical settle
        this._wheelAngle = lerp(this._wheelAngle, this._targetWheelAngle, 1 - Math.exp(-16 * dt));

        // Detect pallet-tooth engagement near swing extremes
        if (Math.abs(pendulumAngle) > 0.14) {
            this._contactSide = pendulumAngle > 0 ? 1 : -1;
        } else {
            this._contactSide = 0;
        }

        if (this._contactFlash > 0) {
            this._contactFlash = Math.max(0, this._contactFlash - dt * 5);
        }
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        this._drawEscapeWheel(ctx);
        this._drawPalletFork(ctx);
    }

    _drawEscapeWheel(ctx) {
        const { wheelX, wheelY, wheelRadius, teeth } = this;
        const innerR = wheelRadius * 0.72;
        const rimR = wheelRadius * 0.56;
        const step = this._stepAngle;

        ctx.save();
        ctx.translate(wheelX, wheelY);
        ctx.rotate(this._wheelAngle);

        ctx.strokeStyle = "rgba(227, 193, 120, 0.72)";
        ctx.fillStyle = "rgba(197, 155, 67, 0.14)";
        ctx.lineWidth = 1.5;

        // Ratchet-style escapement teeth
        ctx.beginPath();
        for (let i = 0; i < teeth; i++) {
            const a0 = i * step;
            const aTip = a0 + step * 0.35;
            const aBack = a0 + step * 0.52;

            if (i === 0) {
                ctx.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
            } else {
                ctx.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
            }
            ctx.lineTo(Math.cos(aTip) * wheelRadius, Math.sin(aTip) * wheelRadius);
            ctx.lineTo(Math.cos(aBack) * innerR, Math.sin(aBack) * innerR);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner rim & 3-spoke cross
        ctx.beginPath();
        ctx.arc(0, 0, rimR, 0, Math.PI * 2);
        ctx.stroke();

        for (let s = 0; s < 3; s++) {
            const sa = (s * Math.PI * 2) / 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(sa) * rimR, Math.sin(sa) * rimR);
            ctx.stroke();
        }

        // Center pinion jewel
        ctx.fillStyle = "#20252f";
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    _drawPalletFork(ctx) {
        ctx.save();
        ctx.translate(this.pivotX, this.pivotY);
        ctx.rotate(this._palletAngle);

        const armSpan = 34;
        const armDrop = 30;

        // Anchor arms
        ctx.strokeStyle = "rgba(227, 193, 120, 0.85)";
        ctx.lineWidth = 3;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(-armSpan, armDrop);
        ctx.quadraticCurveTo(0, 8, armSpan, armDrop);
        ctx.stroke();

        // Entry & exit ruby pallet stones
        for (const side of [-1, 1]) {
            const px = side * armSpan;
            const py = armDrop;
            const isEngaged = this._contactSide === side && this._contactFlash > 0.1;

            if (isEngaged) {
                ctx.shadowColor = "rgba(227, 193, 120, 0.85)";
                ctx.shadowBlur = 12;
            } else {
                ctx.shadowBlur = 0;
            }

            ctx.fillStyle = isEngaged ? "#e64a5c" : "#a8303e";
            ctx.strokeStyle = "rgba(244, 239, 230, 0.5)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.arc(px, py, 4.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        }

        ctx.restore();
    }
}
