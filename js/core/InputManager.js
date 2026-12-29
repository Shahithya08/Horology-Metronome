/**
 * Unified pointer and keyboard input manager mapped to virtual canvas coordinates.
 */
export class InputManager {
    /**
     * @param {import("./CanvasManager.js").CanvasManager} canvasManager
     * @param {import("./EventBus.js").EventBus} eventBus
     */
    constructor(canvasManager, eventBus) {
        this.canvasManager = canvasManager;
        this.eventBus = eventBus;

        this.pointer = {
            x: 0,
            y: 0,
            isDown: false,
        };

        /** @type {Set<string>} */
        this.keysDown = new Set();

        this._bindEvents();
    }

    _bindEvents() {
        const canvas = this.canvasManager.canvas;

        this._onPointerDown = (e) => {
            const pos = this.canvasManager.screenToVirtual(e.clientX, e.clientY);
            this.pointer.x = pos.x;
            this.pointer.y = pos.y;
            this.pointer.isDown = true;
            this.eventBus.emit("input:pointerdown", { ...this.pointer, button: e.button });
        };

        this._onPointerMove = (e) => {
            const pos = this.canvasManager.screenToVirtual(e.clientX, e.clientY);
            this.pointer.x = pos.x;
            this.pointer.y = pos.y;
            this.eventBus.emit("input:pointermove", { ...this.pointer });
        };

        this._onPointerUp = (e) => {
            const pos = this.canvasManager.screenToVirtual(e.clientX, e.clientY);
            this.pointer.x = pos.x;
            this.pointer.y = pos.y;
            this.pointer.isDown = false;
            this.eventBus.emit("input:pointerup", { ...this.pointer, button: e.button });
        };

        this._onKeyDown = (e) => {
            this.keysDown.add(e.code);
            this.eventBus.emit("input:keydown", { code: e.code, key: e.key });
        };

        this._onKeyUp = (e) => {
            this.keysDown.delete(e.code);
            this.eventBus.emit("input:keyup", { code: e.code, key: e.key });
        };

        canvas.addEventListener("pointerdown", this._onPointerDown);
        window.addEventListener("pointermove", this._onPointerMove);
        window.addEventListener("pointerup", this._onPointerUp);
        window.addEventListener("keydown", this._onKeyDown);
        window.addEventListener("keyup", this._onKeyUp);
    }

    destroy() {
        const canvas = this.canvasManager.canvas;
        canvas.removeEventListener("pointerdown", this._onPointerDown);
        window.removeEventListener("pointermove", this._onPointerMove);
        window.removeEventListener("pointerup", this._onPointerUp);
        window.removeEventListener("keydown", this._onKeyDown);
        window.removeEventListener("keyup", this._onKeyUp);
    }
}
