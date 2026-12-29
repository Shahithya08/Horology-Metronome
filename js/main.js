import { Game } from "./core/Game.js";

/**
 * Application entry point for Horology Metronome.
 */
function bootstrap() {
    const canvas = document.getElementById("game-canvas");
    if (!(canvas instanceof HTMLCanvasElement)) {
        throw new Error("Required #game-canvas element was not found.");
    }

    const game = new Game({
        canvas,
        virtualWidth: 1280,
        virtualHeight: 720,
    });

    game.start();
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap, { once: true });
} else {
    bootstrap();
}
