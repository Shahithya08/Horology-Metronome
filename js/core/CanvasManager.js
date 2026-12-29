/**
 * Manages responsive HiDPI canvas sizing and virtual-to-screen coordinate mapping.
 */
export class CanvasManager {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {number} virtualWidth
     * @param {number} virtualHeight
     */
    constructor(canvas, virtualWidth = 1280, virtualHeight = 720) {
        this.canvas = canvas;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            throw new Error("2D canvas context is not supported.");
        }
        this.ctx = ctx;

        this.virtualWidth = virtualWidth;
        this.virtualHeight = virtualHeight;

        this.dpr = 1;
        this.scale = 1;
        this.offsetX = 0;
        this.offsetY = 0;
        this.displayWidth = 0;
        this.displayHeight = 0;

        this._onResize = this.resize.bind(this);
        window.addEventListener("resize", this._onResize);
        this.resize();
    }

    /**
     * Recalculate canvas backing store and viewport transform on resize.
     */
    resize() {
        const rect = this.canvas.parentElement
            ? this.canvas.parentElement.getBoundingClientRect()
            : { width: window.innerWidth, height: window.innerHeight };

        this.dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.displayWidth = Math.max(1, Math.floor(rect.width));
        this.displayHeight = Math.max(1, Math.floor(rect.height));

        this.canvas.width = Math.floor(this.displayWidth * this.dpr);
        this.canvas.height = Math.floor(this.displayHeight * this.dpr);

        const scaleX = this.displayWidth / this.virtualWidth;
        const scaleY = this.displayHeight / this.virtualHeight;
        this.scale = Math.min(scaleX, scaleY);

        this.offsetX = (this.displayWidth - this.virtualWidth * this.scale) * 0.5;
        this.offsetY = (this.displayHeight - this.virtualHeight * this.scale) * 0.5;
    }

    /**
     * Clear the entire canvas and apply the virtual coordinate transform.
     */
    beginFrame() {
        const { ctx, dpr, scale, offsetX, offsetY } = this;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, this.displayWidth, this.displayHeight);
        ctx.setTransform(
            dpr * scale,
            0,
            0,
            dpr * scale,
            dpr * offsetX,
            dpr * offsetY
        );
    }

    /**
     * Convert client (screen) coordinates to virtual world coordinates.
     * @param {number} clientX
     * @param {number} clientY
     * @returns {{ x: number, y: number }}
     */
    screenToVirtual(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const x = (clientX - rect.left - this.offsetX) / this.scale;
        const y = (clientY - rect.top - this.offsetY) / this.scale;
        return { x, y };
    }

    destroy() {
        window.removeEventListener("resize", this._onResize);
    }
}
