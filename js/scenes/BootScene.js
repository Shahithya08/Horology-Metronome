import { BaseScene } from "./BaseScene.js";

/**
 * Initial boot/title scene.
 * Renders a minimal horology-inspired frame while gameplay is not yet implemented.
 */
export class BootScene extends BaseScene {
    constructor(game) {
        super(game);
        this._elapsed = 0;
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

        // Subtle outer dial ring
        ctx.save();
        ctx.strokeStyle = "rgba(197, 155, 67, 0.25)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 210, 0, Math.PI * 2);
        ctx.stroke();

        // Inner tick marks
        const tickCount = 60;
        for (let i = 0; i < tickCount; i++) {
            const angle = (i / tickCount) * Math.PI * 2;
            const isMajor = i % 5 === 0;
            const innerR = isMajor ? 188 : 196;
            const outerR = 204;

            ctx.strokeStyle = isMajor
                ? "rgba(227, 193, 120, 0.55)"
                : "rgba(197, 155, 67, 0.22)";
            ctx.lineWidth = isMajor ? 2 : 1;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(angle) * innerR, cy + Math.sin(angle) * innerR);
            ctx.lineTo(cx + Math.cos(angle) * outerR, cy + Math.sin(angle) * outerR);
            ctx.stroke();
        }

        // Title text
        ctx.fillStyle = "#e3c178";
        ctx.font = '600 42px Georgia, "Times New Roman", serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("HOROLOGY METRONOME", cx, cy - 16);

        ctx.fillStyle = "rgba(244, 239, 230, 0.6)";
        ctx.font = '16px system-ui, -apple-system, "Segoe UI", sans-serif';
        ctx.fillText("Canvas Engine Ready", cx, cy + 28);
        ctx.restore();
    }
}
