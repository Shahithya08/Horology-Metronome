import { clamp, distance, lerp } from "../utils/math.js";

/**
 * Animated two-node pendulum mechanism with movable brass weights,
 * connecting rods, and pivot points.
 */
export class TwoNodePendulum {
    /**
     * @param {Object} options
     * @param {number} options.pivotX
     * @param {number} options.pivotY
     * @param {number} [options.length1=155]
     * @param {number} [options.length2=155]
     */
    constructor({ pivotX, pivotY, length1 = 155, length2 = 155 }) {
        this.pivotX = pivotX;
        this.pivotY = pivotY;
        this.length1 = length1;
        this.length2 = length2;

        // Normalized weight positions along each rod [0.25 .. 0.9]
        this.weight1Ratio = 0.55;
        this.weight2Ratio = 0.75;
        this._targetWeight1Ratio = this.weight1Ratio;
        this._targetWeight2Ratio = this.weight2Ratio;

        // Current angles (radians from vertical)
        this.angle1 = 0;
        this.angle2 = 0;
        this._phase = 0;
        this._currentFreq = 2.1;

        // Interaction state
        this._hoveredWeight = null; // 1 | 2 | null
        this._draggingWeight = null; // 1 | 2 | null

        // Computed world positions
        this.node1 = { x: pivotX, y: pivotY + length1 };
        this.node2 = { x: pivotX, y: pivotY + length1 + length2 };
        this.weight1 = { x: pivotX, y: pivotY + length1 * this.weight1Ratio, radius: 16 };
        this.weight2 = { x: pivotX, y: pivotY + length1 + length2 * this.weight2Ratio, radius: 20 };
    }

    /**
     * Effective oscillation frequency based on movable weight positions.
     * Higher weight (smaller ratio) -> faster cadence; lower weight -> slower cadence.
     * @returns {number}
     */
    getTargetFrequency() {
        const avgRatio = (this._targetWeight1Ratio + this._targetWeight2Ratio) * 0.5;
        return lerp(2.9, 1.45, clamp((avgRatio - 0.25) / 0.65, 0, 1));
    }

    /**
     * @param {number} dt
     */
    update(dt) {
        // Smoothly interpolate weight positions & frequency
        const smooth = 1 - Math.exp(-10 * dt);
        this.weight1Ratio = lerp(this.weight1Ratio, this._targetWeight1Ratio, smooth);
        this.weight2Ratio = lerp(this.weight2Ratio, this._targetWeight2Ratio, smooth);
        this._currentFreq = lerp(this._currentFreq, this.getTargetFrequency(), 1 - Math.exp(-4 * dt));

        this._phase += dt * this._currentFreq;

        // Coupled two-node harmonic motion with subtle secondary phase lag
        const amp1 = 0.26;
        const amp2 = 0.34;
        this.angle1 = Math.sin(this._phase) * amp1;
        this.angle2 = this.angle1 + Math.sin(this._phase - 0.55) * amp2;

        // Compute joint & bob positions
        this.node1.x = this.pivotX + Math.sin(this.angle1) * this.length1;
        this.node1.y = this.pivotY + Math.cos(this.angle1) * this.length1;

        this.node2.x = this.node1.x + Math.sin(this.angle2) * this.length2;
        this.node2.y = this.node1.y + Math.cos(this.angle2) * this.length2;

        // Compute movable weight positions along each rod
        this.weight1.x = lerp(this.pivotX, this.node1.x, this.weight1Ratio);
        this.weight1.y = lerp(this.pivotY, this.node1.y, this.weight1Ratio);

        this.weight2.x = lerp(this.node1.x, this.node2.x, this.weight2Ratio);
        this.weight2.y = lerp(this.node1.y, this.node2.y, this.weight2Ratio);
    }

    /**
     * @param {number} x
     * @param {number} y
     * @returns {boolean} True if pointer hit a movable weight
     */
    onPointerDown(x, y) {
        if (distance(x, y, this.weight1.x, this.weight1.y) <= this.weight1.radius + 8) {
            this._draggingWeight = 1;
            return true;
        }
        if (distance(x, y, this.weight2.x, this.weight2.y) <= this.weight2.radius + 8) {
            this._draggingWeight = 2;
            return true;
        }
        return false;
    }

    /**
     * @param {number} x
     * @param {number} y
     */
    onPointerMove(x, y) {
        if (this._draggingWeight === 1) {
            this._targetWeight1Ratio = this._projectOntoRod(
                x, y, this.pivotX, this.pivotY, this.node1.x, this.node1.y
            );
            return;
        }
        if (this._draggingWeight === 2) {
            this._targetWeight2Ratio = this._projectOntoRod(
                x, y, this.node1.x, this.node1.y, this.node2.x, this.node2.y
            );
            return;
        }

        if (distance(x, y, this.weight1.x, this.weight1.y) <= this.weight1.radius + 8) {
            this._hoveredWeight = 1;
        } else if (distance(x, y, this.weight2.x, this.weight2.y) <= this.weight2.radius + 8) {
            this._hoveredWeight = 2;
        } else {
            this._hoveredWeight = null;
        }
    }

    onPointerUp() {
        this._draggingWeight = null;
    }

    _projectOntoRod(px, py, ax, ay, bx, by) {
        const dx = bx - ax;
        const dy = by - ay;
        const lenSq = dx * dx + dy * dy;
        if (lenSq === 0) return 0.5;
        const t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
        return clamp(t, 0.25, 0.9);
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        ctx.save();

        // Connecting rods
        this._drawRod(ctx, this.pivotX, this.pivotY, this.node1.x, this.node1.y, 4);
        this._drawRod(ctx, this.node1.x, this.node1.y, this.node2.x, this.node2.y, 3.2);

        // Pivot points (top anchor & middle joint)
        this._drawPivot(ctx, this.pivotX, this.pivotY, 12, true);
        this._drawPivot(ctx, this.node1.x, this.node1.y, 9, false);

        // Lower terminal bob
        this._drawPivot(ctx, this.node2.x, this.node2.y, 7, false);

        // Movable brass weights
        this._drawWeight(
            ctx,
            this.weight1.x,
            this.weight1.y,
            this.weight1.radius,
            this.angle1,
            this._hoveredWeight === 1 || this._draggingWeight === 1
        );
        this._drawWeight(
            ctx,
            this.weight2.x,
            this.weight2.y,
            this.weight2.radius,
            this.angle2,
            this._hoveredWeight === 2 || this._draggingWeight === 2
        );

        ctx.restore();
    }

    _drawRod(ctx, x1, y1, x2, y2, width) {
        ctx.strokeStyle = "rgba(227, 193, 120, 0.78)";
        ctx.lineWidth = width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Calibration ticks along the rod
        const steps = 6;
        ctx.strokeStyle = "rgba(197, 155, 67, 0.35)";
        ctx.lineWidth = 1;
        const angle = Math.atan2(y2 - y1, x2 - x1) + Math.PI * 0.5;
        const nx = Math.cos(angle) * 5;
        const ny = Math.sin(angle) * 5;
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const tx = lerp(x1, x2, t);
            const ty = lerp(y1, y2, t);
            ctx.beginPath();
            ctx.moveTo(tx - nx, ty - ny);
            ctx.lineTo(tx + nx, ty + ny);
            ctx.stroke();
        }
    }

    _drawPivot(ctx, x, y, radius, withJewel) {
        ctx.fillStyle = "#20252f";
        ctx.strokeStyle = "rgba(227, 193, 120, 0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (withJewel) {
            ctx.fillStyle = "rgba(168, 48, 62, 0.85)";
            ctx.beginPath();
            ctx.arc(x, y, radius * 0.42, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    _drawWeight(ctx, x, y, radius, angle, isHighlighted) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-angle);

        if (isHighlighted) {
            ctx.shadowColor = "rgba(227, 193, 120, 0.65)";
            ctx.shadowBlur = 16;
        }

        const grad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 2, 0, 0, radius);
        grad.addColorStop(0, "#f5dc9c");
        grad.addColorStop(0.55, "#c59b43");
        grad.addColorStop(1, "#7d5d1e");

        ctx.fillStyle = grad;
        ctx.strokeStyle = isHighlighted ? "#f5dc9c" : "rgba(244, 239, 230, 0.45)";
        ctx.lineWidth = isHighlighted ? 2.2 : 1.5;

        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner collar ring
        ctx.strokeStyle = "rgba(23, 26, 33, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }
}
