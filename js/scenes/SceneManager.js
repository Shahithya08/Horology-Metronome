/**
 * Manages registered scenes and active scene transitions.
 */
export class SceneManager {
    /**
     * @param {import("../core/Game.js").Game} game
     */
    constructor(game) {
        this.game = game;
        /** @type {Map<string, import("./BaseScene.js").BaseScene>} */
        this._scenes = new Map();
        /** @type {import("./BaseScene.js").BaseScene | null} */
        this._activeScene = null;
        this._activeName = null;
    }

    /**
     * Register a scene by name.
     * @param {string} name
     * @param {import("./BaseScene.js").BaseScene} scene
     */
    register(name, scene) {
        this._scenes.set(name, scene);
    }

    /**
     * Transition to a registered scene.
     * @param {string} name
     * @param {*} [params]
     */
    switchTo(name, params) {
        const nextScene = this._scenes.get(name);
        if (!nextScene) {
            throw new Error(`Scene "${name}" is not registered.`);
        }

        if (this._activeScene) {
            this._activeScene.exit();
        }

        this._activeScene = nextScene;
        this._activeName = name;
        this._activeScene.enter(params);
        this.game.eventBus.emit("scene:changed", { name });
    }

    /**
     * @param {number} dt
     */
    update(dt) {
        if (this._activeScene) {
            this._activeScene.update(dt);
        }
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        if (this._activeScene) {
            this._activeScene.render(ctx);
        }
    }
}
