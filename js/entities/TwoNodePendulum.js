import { clamp, distance, lerp } from "../utils/math.js";

const MIN_RATIO = 0.2;
const MAX_RATIO = 0.9;
const SNAP_NOTCHES = [0.2, 0.34, 0.48, 0.62, 0.76, 0.9];
const KEY_SLIDE_SPEED = 0.55; // ratio units per second

/**
 * Animated two-node pendulum mechanism with movable brass weights,
 * connecting rods, pivot points, snapping, and collision detection.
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

        // Normalized weight positions along each rod [MIN_RATIO .. MAX_RATIO]
        this.weight1Ratio = 0.48;
        this.weight2Ratio = 0.76;
        this._targetWeight1Ratio = this.weight1Ratio;
        this._targetWeight2Ratio = this.weight2Ratio;

        // Current angles (radians from vertical)
        this.angle1 = 0;
        this.angle2 = 0;
        this._phase = 0;
        this._currentBpm = this.getTargetBpm();

        // Interaction & feedback state
        this._selectedWeight = 1; // 1 | 2
        this._hoveredWeight = null; // 1 | 2 | null
        this._draggingWeight = null; // 1 | 2 | null
        this._colliding = false;
        this._snapFlash = 0;
        this._keysHeld = new Set();

        // Computed world positions
        this.node1 = { x: pivotX, y: pivotY + length1 };
        this.node2 = { x: pivotX, y: pivotY + length1 + length2 };
        this.weight1 = { x: pivotX, y: pivotY + length1 * this.weight1Ratio, radius: 16 };
        this.weight2 = { x: pivotX, y: pivotY + length1 + length2 * this.weight2Ratio, radius: 20 };
    }

    /**
     * Reset pendulum motion and interaction state for clean level restarts.
     */
    reset() {
        this.angle1 = 0;
        this.angle2 = 0;
        this._phase = 0;
        this._draggingWeight = null;
        this._hoveredWeight = null;
        this._keysHeld.clear();
        this._snapFlash = 0;
        this._currentBpm = this.getTargetBpm();
    }

    /**
     * Target cadence in BPM based on movable weight positions.
     * Higher weight (smaller ratio) -> faster BPM; lower weight -> slower BPM.
     * @returns {number}
     */
    getTargetBpm() {
        const avgRatio = (this._targetWeight1Ratio + this._targetWeight2Ratio) * 0.5;
        return lerp(160, 60, clamp((avgRatio - MIN_RATIO) / (MAX_RATIO - MIN_RATIO), 0, 1));
    }

    /**
     * Current smoothed cadence in BPM.
     * @returns {number}
     */
    getCurrentBpm() {
        return this._currentBpm;
    }

    /**
     * @param {number} dt
     */
    update(dt) {
        this._handleKeyboardSlide(dt);

        // Smoothly interpolate weight positions & BPM
        const smooth = 1 - Math.exp(-12 * dt);
        this.weight1Ratio = lerp(this.weight1Ratio, this._targetWeight1Ratio, smooth);
        this.weight2Ratio = lerp(this.weight2Ratio, this._targetWeight2Ratio, smooth);
        this._currentBpm = lerp(this._currentBpm, this.getTargetBpm(), 1 - Math.exp(-5 * dt));

        if (this._snapFlash > 0) {
            this._snapFlash = Math.max(0, this._snapFlash - dt * 3);
        }

        // One full sine period (2*PI) = 2 beats (left-to-right and right-to-left)
        const omega = (Math.PI * this._currentBpm) / 60;
        this._phase += dt * omega;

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

        // Collision check between weights near the middle joint
        const minDist = this.weight1.radius + this.weight2.radius + 6;
        this._colliding = distance(this.weight1.x, this.weight1.y, this.weight2.x, this.weight2.y) <= minDist;
    }

    _handleKeyboardSlide(dt) {
        const moveLeft = this._keysHeld.has("KeyA") || this._keysHeld.has("ArrowLeft");
        const moveRight = this._keysHeld.has("KeyD") || this._keysHeld.has("ArrowRight");
        if (!moveLeft && !moveRight) return;

        const dir = (moveRight ? 1 : 0) - (moveLeft ? 1 : 0);
        if (dir === 0) return;

        const delta = dir * KEY_SLIDE_SPEED * dt;
        if (this._selectedWeight === 1) {
            this._setTargetRatio(1, this._targetWeight1Ratio + delta);
        } else {
            this._setTargetRatio(2, this._targetWeight2Ratio + delta);
        }
    }

    _setTargetRatio(weightIndex, nextRatio) {
        const clamped = clamp(nextRatio, MIN_RATIO, MAX_RATIO);
        // Prevent weight1 and weight2 from colliding across the middle joint
        if (weightIndex === 1) {
            const maxAllowed = this._targetWeight2Ratio < 0.3 ? 0.76 : MAX_RATIO;
            this._targetWeight1Ratio = Math.min(clamped, maxAllowed);
        } else {
            const minAllowed = this._targetWeight1Ratio > 0.78 ? 0.34 : MIN_RATIO;
            this._targetWeight2Ratio = Math.max(clamped, minAllowed);
        }
    }

    _snapToNearestNotch(weightIndex) {
        const current = weightIndex === 1 ? this._targetWeight1Ratio : this._targetWeight2Ratio;
        let nearest = SNAP_NOTCHES[0];
        let bestDist = Math.abs(current - nearest);
        for (const notch of SNAP_NOTCHES) {
            const d = Math.abs(current - notch);
            if (d < bestDist) {
                bestDist = d;
                nearest = notch;
            }
        }
        this._setTargetRatio(weightIndex, nearest);
        this._snapFlash = 1;
    }

    /**
     * @param {number} x
     * @param {number} y
     * @returns {boolean} True if pointer hit a movable weight
     */
    onPointerDown(x, y) {
        if (distance(x, y, this.weight1.x, this.weight1.y) <= this.weight1.radius + 10) {
            this._draggingWeight = 1;
            this._selectedWeight = 1;
            return true;
        }
        if (distance(x, y, this.weight2.x, this.weight2.y) <= this.weight2.radius + 10) {
            this._draggingWeight = 2;
            this._selectedWeight = 2;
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
            const ratio = this._projectOntoRod(x, y, this.pivotX, this.pivotY, this.node1.x, this.node1.y);
            this._setTargetRatio(1, ratio);
            return;
        }
        if (this._draggingWeight === 2) {
            const ratio = this._projectOntoRod(x, y, this.node1.x, this.node1.y, this.node2.x, this.node2.y);
            this._setTargetRatio(2, ratio);
            return;
        }

        if (distance(x, y, this.weight1.x, this.weight1.y) <= this.weight1.radius + 10) {
            this._hoveredWeight = 1;
        } else if (distance(x, y, this.weight2.x, this.weight2.y) <= this.weight2.radius + 10) {
            this._hoveredWeight = 2;
        } else {
            this._hoveredWeight = null;
        }
    }

    onPointerUp() {
        if (this._draggingWeight !== null) {
            this._snapToNearestNotch(this._draggingWeight);
            this._draggingWeight = null;
        }
    }

    /**
     * @param {string} code
     */
    onKeyDown(code) {
        if (code === "Digit1") this._selectedWeight = 1;
        if (code === "Digit2") this._selectedWeight = 2;
        if (code === "Tab" || code === "ArrowUp" || code === "ArrowDown" || code === "KeyW" || code === "KeyS") {
            this._selectedWeight = this._selectedWeight === 1 ? 2 : 1;
        }
        this._keysHeld.add(code);
    }

    /**
     * @param {string} code
     */
    onKeyUp(code) {
        this._keysHeld.delete(code);
        if (code === "KeyA" || code === "KeyD" || code === "ArrowLeft" || code === "ArrowRight") {
            this._snapToNearestNotch(this._selectedWeight);
        }
    }

    _projectOntoRod(px, py, ax, ay, bx, by) {
        const dx = bx - ax;
        const dy = by - ay;
        const lenSq = dx * dx + dy * dy;
        if (lenSq === 0) return 0.5;
        const t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
        return clamp(t, MIN_RATIO, MAX_RATIO);
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        ctx.save();

        // Connecting rods with calibration notches
        this._drawRod(ctx, this.pivotX, this.pivotY, this.node1.x, this.node1.y, 4);
        this._drawRod(ctx, this.node1.x, this.node1.y, this.node2.x, this.node2.y, 3.2);

        // Pivot points (top anchor, middle joint, lower terminal bob)
        this._drawPivot(ctx, this.pivotX, this.pivotY, 12, true);
        this._drawPivot(ctx, this.node1.x, this.node1.y, 9, false);
        this._drawPivot(ctx, this.node2.x, this.node2.y, 7, false);

        // Movable brass weights
        this._drawWeight(
            ctx,
            this.weight1.x,
            this.weight1.y,
            this.weight1.radius,
            this.angle1,
            this._hoveredWeight === 1 || this._draggingWeight === 1,
            this._selectedWeight === 1
        );
        this._drawWeight(
            ctx,
            this.weight2.x,
            this.weight2.y,
            this.weight2.radius,
            this.angle2,
            this._hoveredWeight === 2 || this._draggingWeight === 2,
            this._selectedWeight === 2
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

        // Calibration notches
        ctx.strokeStyle = "rgba(197, 155, 67, 0.42)";
        ctx.lineWidth = 1.2;
        const angle = Math.atan2(y2 - y1, x2 - x1) + Math.PI * 0.5;
        const nx = Math.cos(angle) * 6;
        const ny = Math.sin(angle) * 6;
        for (const t of SNAP_NOTCHES) {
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

    _drawWeight(ctx, x, y, radius, angle, isHighlighted, isSelected) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-angle);

        if (isHighlighted || (isSelected && this._snapFlash > 0)) {
            ctx.shadowColor = this._colliding
                ? "rgba(220, 90, 75, 0.75)"
                : "rgba(227, 193, 120, 0.7)";
            ctx.shadowBlur = 16;
        }

        const grad = ctx.createRadialGradient(-radius * 0.3, -radius * 0.3, 2, 0, 0, radius);
        grad.addColorStop(0, "#f5dc9c");
        grad.addColorStop(0.55, "#c59b43");
        grad.addColorStop(1, "#7d5d1e");

        ctx.fillStyle = grad;
        ctx.strokeStyle = this._colliding && isSelected
            ? "#e06c58"
            : isHighlighted
                ? "#f5dc9c"
                : "rgba(244, 239, 230, 0.45)";
        ctx.lineWidth = isHighlighted ? 2.4 : 1.5;

        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Selection ring
        if (isSelected) {
            ctx.strokeStyle = `rgba(227, 193, 120, ${0.45 + this._snapFlash * 0.5})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.arc(0, 0, radius + 5, 0, Math.PI * 2);
            ctx.stroke();
        }

        // Inner collar ring
        ctx.strokeStyle = "rgba(23, 26, 33, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
    }
}
