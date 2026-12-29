import { CanvasManager } from "./CanvasManager.js";
import { EventBus } from "./EventBus.js";
import { InputManager } from "./InputManager.js";
import { SceneManager } from "../scenes/SceneManager.js";
import { BootScene } from "../scenes/BootScene.js";
import { GameScene } from "../scenes/GameScene.js";
import { HUDManager } from "../ui/HUDManager.js";
import { AudioManager } from "../systems/AudioManager.js";
import { ProgressManager } from "../systems/ProgressManager.js";
import { LEVEL_1 } from "../levels/level1.js";
import { LEVEL_2 } from "../levels/level2.js";

/**
 * Core game loop, subsystem coordinator, and high-level state manager.
 */
export class Game {
    /**
     * @param {Object} options
     * @param {HTMLCanvasElement} options.canvas
     * @param {number} [options.virtualWidth=1280]
     * @param {number} [options.virtualHeight=720]
     */
    constructor({ canvas, virtualWidth = 1280, virtualHeight = 720 }) {
        this.eventBus = new EventBus();
        this.canvasManager = new CanvasManager(canvas, virtualWidth, virtualHeight);
        this.input = new InputManager(this.canvasManager, this.eventBus);
        this.sceneManager = new SceneManager(this);
        this.hud = new HUDManager(this.eventBus);
        this.audio = new AudioManager(this.eventBus);
        this.progress = new ProgressManager();

        this._isRunning = false;
        this._lastTimestamp = 0;
        this._rafId = null;

        this._loop = this._loop.bind(this);
        this._registerScenes();
        this._bindMenuEvents();
    }

    _bindMenuEvents() {
        const mainMenu = document.getElementById("main-menu");
        const btnPlay = document.getElementById("btn-play");
        const btnSettings = document.getElementById("btn-settings");
        const btnQuit = document.getElementById("btn-quit");

        const levelSelectModal = document.getElementById("level-select-modal");
        const btnLevelBack = document.getElementById("btn-level-back");

        btnPlay?.addEventListener("click", () => {
            if (mainMenu) mainMenu.hidden = true;
            this._renderLevelSelect();
            if (levelSelectModal) levelSelectModal.hidden = false;
            this.eventBus.emit("menu:play");
        });
        btnLevelBack?.addEventListener("click", () => {
            if (levelSelectModal) levelSelectModal.hidden = true;
            if (mainMenu) mainMenu.hidden = false;
        });
        btnSettings?.addEventListener("click", () => {
            const settingsModal = document.getElementById("settings-modal");
            if (settingsModal) settingsModal.hidden = false;
            this.eventBus.emit("menu:settings");
        });
        btnQuit?.addEventListener("click", () => this.eventBus.emit("menu:quit"));

        // Settings toggles
        const settingsModal = document.getElementById("settings-modal");
        const btnSettingsClose = document.getElementById("btn-settings-close");
        const toggleSfx = document.getElementById("toggle-sfx");
        const toggleMusic = document.getElementById("toggle-music");

        btnSettingsClose?.addEventListener("click", () => {
            if (settingsModal) settingsModal.hidden = true;
        });

        const bindToggle = (btn, eventName) => {
            btn?.addEventListener("click", () => {
                const next = !btn.classList.contains("is-on");
                btn.classList.toggle("is-on", next);
                btn.textContent = next ? "ON" : "OFF";
                btn.setAttribute("aria-pressed", String(next));
                this.eventBus.emit(eventName, { enabled: next });
            });
        };
        bindToggle(toggleSfx, "audio:sfx");
        bindToggle(toggleMusic, "audio:music");
    }

    _renderLevelSelect() {
        const listEl = document.getElementById("level-list");
        const levelSelectModal = document.getElementById("level-select-modal");
        if (!listEl) return;

        const levels = [LEVEL_1, LEVEL_2];
        listEl.innerHTML = "";

        levels.forEach((lvl, index) => {
            const unlocked = this.progress.isUnlocked(lvl.level);
            const completed = this.progress.isCompleted(lvl.level);
            const best = this.progress.getBestScore(lvl.level);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "level-item";
            btn.disabled = !unlocked;

            const badgeText = !unlocked ? "Locked" : completed ? `Best ${best}` : "Open";
            const badgeClass = completed ? "level-badge is-done" : "level-badge";

            btn.innerHTML = `
                <div class="level-item-info">
                    <span class="level-item-title">Level ${lvl.level}: ${lvl.title}</span>
                    <span class="level-item-sub">Target ${lvl.targetBpm} BPM</span>
                </div>
                <span class="${badgeClass}">${badgeText}</span>
            `;

            if (unlocked) {
                btn.addEventListener("click", () => {
                    if (levelSelectModal) levelSelectModal.hidden = true;
                    this.hud.show();
                    this.sceneManager.switchTo("game", { levelIndex: index });
                });
            }

            listEl.appendChild(btn);
        });
    }

    _registerScenes() {
        this.sceneManager.register("boot", new BootScene(this));
        this.sceneManager.register("game", new GameScene(this));
    }

    /**
     * Start the game loop and enter the initial scene.
     */
    start() {
        if (this._isRunning) return;
        this._isRunning = true;
        this.sceneManager.switchTo("boot");
        this._lastTimestamp = performance.now();
        this._rafId = requestAnimationFrame(this._loop);
    }

    /**
     * Stop the game loop and clean up resources.
     */
    stop() {
        this._isRunning = false;
        if (this._rafId !== null) {
            cancelAnimationFrame(this._rafId);
            this._rafId = null;
        }
        this.input.destroy();
        this.canvasManager.destroy();
    }

    /**
     * Main animation frame loop with clamped delta-time.
     * @param {number} timestamp
     */
    _loop(timestamp) {
        if (!this._isRunning) return;

        const rawDt = (timestamp - this._lastTimestamp) / 1000;
        this._lastTimestamp = timestamp;
        const dt = Math.min(rawDt, 0.05);

        this.sceneManager.update(dt);

        this.canvasManager.beginFrame();
        this.sceneManager.render(this.canvasManager.ctx);

        this._rafId = requestAnimationFrame(this._loop);
    }
}
