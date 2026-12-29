import { BaseScene } from "./BaseScene.js";

/**
 * Main menu background scene rendering an animated antique pocketwatch clockwork.
 */
export class BootScene extends BaseScene {
    constructor(game) {
        super(game);
        this._elapsed = 0;
        this._gears = [
            { x: 240, y: 190, radius: 130, teeth: 24, speed: 0.18, alpha: 0.2 },
            { x: 430, y: 310, radius: 92, teeth: 16, speed: -0.27, alpha: 0.24 },
            { x: 1020, y: 520, radius: 155, teeth: 28, speed: -0.14, alpha: 0.18 },
            { x: 855, y: 375, radius: 84, teeth: 15, speed: 0.26, alpha: 0.22 },
            { x: 1080, y: 175, radius: 70, teeth: 12, speed: 0.32, alpha: 0.16 },
        ];
    }

    enter() {
        this._elapsed = 0;
    }

    /**
     * @param {number} dt
     */
    update(dt) {
        this._elapsed += dt;
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        const { virtualWidth, virtualHeight } = this.game.canvasManager;
        const cx = virtualWidth * 0.5;
        const cy = virtualHeight * 0.5;

        // Animated interlocking clockwork gears
        for (const gear of this._gears) {
            this._drawGear(
                ctx,
                gear.x,
                gear.y,
                gear.radius,
                gear.teeth,
                this._elapsed * gear.speed,
                gear.alpha
            );
        }

        // Antique pocketwatch outer bezel & dial rings
        ctx.save();
        ctx.strokeStyle = "rgba(197, 155, 67, 0.28)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 315, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "rgba(227, 193, 120, 0.14)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, 296, 0, Math.PI * 2);
        ctx.stroke();

        // 60-tick chapter ring
        const tickCount = 60;
        for (let i = 0; i < tickCount; i++) {
            const angle = (i / tickCount) * Math.PI * 2;
            const isMajor = i % 5 === 0;
            const innerR = isMajor ? 286 : 296;
            const outerR = 306;

            ctx.strokeStyle = isMajor
                ? "rgba(227, 193, 120, 0.45)"
                : "rgba(197, 155, 67, 0.18)";
            ctx.lineWidth = isMajor ? 2 : 1;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
            ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
            ctx.stroke();
        }

        // Subtle sweeping second hand behind the menu card
        const handAngle = this._elapsed * 0.35 - Math.PI * 0.5;
        ctx.strokeStyle = "rgba(227, 193, 120, 0.22)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(handAngle) * 40, cy - Math.sin(handAngle) * 40);
        ctx.lineTo(cx + Math.cos(handAngle) * 280, cy + Math.sin(handAngle) * 280);
        ctx.stroke();
        ctx.restore();
    }

    /**
     * Draw a stylized brass clockwork gear.
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {number} radius
     * @param {number} teeth
     * @param {number} rotation
     * @param {number} alpha
     */
    _drawGear(ctx, x, y, radius, teeth, rotation, alpha) {
        const outerR = radius;
        const innerR = radius * 0.86;
        const rimR = radius * 0.72;
        const hubR = radius * 0.22;
        const step = (Math.PI * 2) / teeth;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.strokeStyle = `rgba(227, 193, 120, ${alpha})`;
        ctx.lineWidth = 1.6;

        // Gear teeth perimeter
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
        ctx.stroke();

        // Inner rim and spokes
        ctx.beginPath();
        ctx.arc(0, 0, rimR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, hubR, 0, Math.PI * 2);
        ctx.stroke();

        for (let s = 0; s < 4; s++) {
            const sa = (s * Math.PI) / 2;
            ctx.beginPath();
            ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
            ctx.lineTo(Math.cos(sa) * rimR, Math.sin(sa) * rimR);
            ctx.stroke();
        }
        ctx.restore();
    }
}
