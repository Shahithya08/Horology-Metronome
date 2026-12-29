/**
 * Base class for all game scenes.
 */
export class BaseScene {
    /**
     * @param {import("../core/Game.js").Game} game
     */
    constructor(game) {
        this.game = game;
    }

    /** Called once when transitioning into this scene. */
    enter() {}

    /** Called once when transitioning out of this scene. */
    exit() {}

    /**
     * Update scene logic.
     * @param {number} dt Delta time in seconds
     */
    update(dt) {}

    /**
     * Render scene to the 2D canvas context (in virtual coordinates).
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {}
}
