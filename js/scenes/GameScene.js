import { BaseScene } from "./BaseScene.js";
import { TwoNodePendulum } from "../entities/TwoNodePendulum.js";
import { MovingPlatform } from "../entities/MovingPlatform.js";
import { EscapementMechanism } from "../entities/EscapementMechanism.js";
import { GearTrain } from "../entities/GearTrain.js";
import { MainspringHazard } from "../entities/MainspringHazard.js";
import { TempoSystem } from "../systems/TempoSystem.js";
import { LEVEL_1 } from "../levels/level1.js";

/**
 * 2D Pocketwatch interior game environment.
 * Renders dark antique casing, detailed interlocking gears, a metallic platform,
 * and an oscillating brass pendulum mechanism.
 */
export class GameScene extends BaseScene {
    constructor(game) {
        super(game);
        this._elapsed = 0;

        this._gearTrain = new GearTrain();
        this._pendulum = new TwoNodePendulum({
            pivotX: 640,
            pivotY: 130,
            length1: 155,
            length2: 155,
        });
        this._escapement = new EscapementMechanism({
            pivotX: 640,
            pivotY: 130,
        });
        this._platform = new MovingPlatform({
            centerX: 640,
            y: 535,
            width: 220,
            height: 22,
            range: 180,
        });
        this._levelConfig = LEVEL_1;
        this._tempo = new TempoSystem(game.eventBus, {
            targetBpm: this._levelConfig.targetBpm,
            toleranceBpm: this._levelConfig.toleranceBpm,
        });
        this._level = this._levelConfig.level;
        this._isComplete = false;
        this._isFailed = false;
        this._completeTimer = 0;
        this._levelTime = 0;
        this._timeRemaining = 0;
        this._hazardHits = 0;
        this._hazardCooldown = 0;
        this._ringAngles = [0, 0];
        this._ringVelocities = [0, 0];
        this._hazards = [
            new MainspringHazard({ x: 545, y: 295, radius: 34, cycleSeconds: 5.5, phaseOffset: 0 }),
            new MainspringHazard({ x: 735, y: 365, radius: 34, cycleSeconds: 5.5, phaseOffset: 2.75 }),
        ];
        this._unsubInput = [];

        this._victoryModal = document.getElementById("victory-modal");
        this._victoryTitle = document.getElementById("victory-title");
        this._victoryMessage = document.getElementById("victory-message");
        this._victoryBpm = document.getElementById("victory-bpm");
        this._victoryTime = document.getElementById("victory-time");
        this._victoryScore = document.getElementById("victory-score");
        this._continueBtn = document.getElementById("btn-continue");
        this._restartBtn = document.getElementById("btn-restart");
        this._onRestartClick = () => this._loadLevel(this._levelIndex);
        this._onContinueClick = () => {
            if (this._isFailed) {
                this._loadLevel(this._levelIndex);
            } else if (this._levelIndex < LEVELS.length - 1) {
                this._loadLevel(this._levelIndex + 1);
            } else {
                this._loadLevel(0);
            }
        };
    }

    enter() {
        this._elapsed = 0;
        this._loadLevel(0);
        this._continueBtn?.addEventListener("click", this._onContinueClick);
        this._restartBtn?.addEventListener("click", this._onRestartClick);
        const { eventBus } = this.game;
        this._unsubInput = [
            eventBus.on("input:pointerdown", (p) => this._pendulum.onPointerDown(p.x, p.y)),
            eventBus.on("input:pointermove", (p) => this._pendulum.onPointerMove(p.x, p.y)),
            eventBus.on("input:pointerup", () => this._pendulum.onPointerUp()),
            eventBus.on("input:keydown", (k) => this._pendulum.onKeyDown(k.code)),
            eventBus.on("input:keyup", (k) => this._pendulum.onKeyUp(k.code)),
            eventBus.on("tempo:beat", () => {
                this._platform.onBeat();
                this._escapement.onBeat();
            }),
        ];
    }

    _loadLevel(index) {
        this._levelIndex = index;
        this._levelConfig = LEVELS[this._levelIndex];
        this._level = this._levelConfig.level;
        this._isComplete = false;
        this._isFailed = false;
        this._completeTimer = 0;
        this._levelTime = 0;
        this._timeRemaining = this._levelConfig.timeLimit || 0;
        this._hazardHits = 0;
        this._hazardCooldown = 0;
        if (this._victoryModal) this._victoryModal.hidden = true;

        this._tempo.setTargetBpm(this._levelConfig.targetBpm);
        this._tempo.toleranceBpm = this._levelConfig.toleranceBpm;
        this._tempo.reset();

        this._pendulum.weight1Ratio = this._levelConfig.initialWeight1;
        this._pendulum.weight2Ratio = this._levelConfig.initialWeight2;
        this._pendulum._targetWeight1Ratio = this._levelConfig.initialWeight1;
        this._pendulum._targetWeight2Ratio = this._levelConfig.initialWeight2;

        this.game.eventBus.emit("hud:update", {
            level: this._level,
            targetTempo: this._tempo.targetBpm,
            cadence: this._pendulum.getCurrentBpm(),
            progress: this._tempo.syncProgress,
        });
    }

    exit() {
        for (const unsub of this._unsubInput) unsub();
        this._unsubInput = [];
        this._continueBtn?.removeEventListener("click", this._onContinueClick);
        this._restartBtn?.removeEventListener("click", this._onRestartClick);
        if (this._victoryModal) this._victoryModal.hidden = true;
    }

    /**
     * @param {number} dt
     */
    update(dt) {
        this._elapsed += dt;
        this._pendulum.update(dt);
        this._escapement.update(dt, this._pendulum.angle1);
        this._tempo.update(dt, this._pendulum.getCurrentBpm());
        this._gearTrain.update(dt, this._tempo.currentBpm, this._tempo.isOnTarget);
        this._platform.update(dt, this._tempo.targetBpm, this._tempo.isOnTarget);

        if (this._levelConfig.puzzleRings) {
            this._updateCoupledRings(dt);
        }
        if (this._levelConfig.hazards && !this._isComplete && !this._isFailed) {
            if (this._hazardCooldown > 0) {
                this._hazardCooldown = Math.max(0, this._hazardCooldown - dt);
            }
            for (const hazard of this._hazards) {
                if (hazard.update(dt, this._pendulum)) {
                    this._tempo.syncProgress = Math.max(0, this._tempo.syncProgress - dt * 0.45);
                    if (this._hazardCooldown <= 0) {
                        this._hazardHits += 1;
                        this._hazardCooldown = 1.1;
                        if (this._levelConfig.maxHazardHits && this._hazardHits >= this._levelConfig.maxHazardHits) {
                            this._triggerFail("Mainspring overloaded — too many hazard hits.");
                        }
                    }
                }
            }
        }

        if (!this._isComplete && !this._isFailed) {
            this._levelTime += dt;

            // Shifting target tempo for Level 2
            if (this._levelConfig.tempoShift) {
                const { bpmA, bpmB, interval } = this._levelConfig.tempoShift;
                const phase = Math.floor(this._levelTime / interval) % 2;
                this._tempo.setTargetBpm(phase === 0 ? bpmA : bpmB);
            }

            // Countdown timer
            if (this._levelConfig.timeLimit) {
                this._timeRemaining = Math.max(0, this._timeRemaining - dt);
                if (this._timeRemaining <= 0) {
                    this._triggerFail("Time expired before synchronization.");
                }
            }
        }

        if (!this._isComplete && !this._isFailed && this._tempo.syncProgress >= 1) {
            this._isComplete = true;
            this._completeTimer = 0;
            this._showVictoryModal();
            this.game.eventBus.emit("level:complete", { level: this._level });
        }

        if (this._isComplete) {
            this._completeTimer += dt;
        }

        this.game.eventBus.emit("hud:update", {
            targetTempo: this._tempo.targetBpm,
            cadence: this._tempo.currentBpm,
            progress: this._tempo.syncProgress,
        });
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        const { virtualWidth, virtualHeight } = this.game.canvasManager;
        const cx = virtualWidth * 0.5;
        const cy = virtualHeight * 0.5;

        this._drawCaseBackground(ctx, virtualWidth, virtualHeight, cx, cy);
        if (this._levelConfig.puzzleRings) {
            this._drawPuzzleRings(ctx, cx, cy);
        }
        this._gearTrain.render(ctx);
        this._escapement.render(ctx);
        if (this._levelConfig.hazards) {
            for (const hazard of this._hazards) {
                hazard.render(ctx);
            }
        }
        this._pendulum.render(ctx);
        this._platform.render(ctx);
        this._drawGuidance(ctx, cx, virtualHeight);
    }

    _triggerFail(reason) {
        this._isFailed = true;
        if (this._victoryTitle) this._victoryTitle.textContent = "Synchronization Lost";
        if (this._victoryMessage) this._victoryMessage.textContent = reason;
        if (this._victoryBpm) this._victoryBpm.textContent = `${this._tempo.targetBpm} BPM`;
        if (this._victoryTime) this._victoryTime.textContent = `${this._levelTime.toFixed(1)}s`;
        if (this._victoryScore) this._victoryScore.textContent = "0";
        if (this._continueBtn) this._continueBtn.textContent = "Retry";
        if (this._victoryModal) this._victoryModal.hidden = false;
    }

    _showVictoryModal() {
        const score = Math.max(500, Math.round(1500 - this._levelTime * 18));
        if (this._victoryTitle) {
            this._victoryTitle.textContent = `Level ${this._level} Complete`;
        }
        if (this._victoryMessage) {
            this._victoryMessage.textContent = `${this._levelConfig.title} — Cadence locked at ${this._levelConfig.targetBpm} BPM.`;
        }
        if (this._victoryBpm) {
            this._victoryBpm.textContent = `${this._levelConfig.targetBpm} BPM`;
        }
        if (this._victoryTime) {
            this._victoryTime.textContent = `${this._levelTime.toFixed(1)}s`;
        }
        if (this._victoryScore) {
            this._victoryScore.textContent = score.toLocaleString();
        }
        if (this._continueBtn) {
            this._continueBtn.textContent = this._levelIndex < LEVELS.length - 1 ? "Continue" : "Replay";
        }
        if (this._victoryModal) {
            this._victoryModal.hidden = false;
        }
    }

    _updateCoupledRings(dt) {
        // Inner ring driven by pendulum cadence; outer ring coupled via inverse gear ratio
        const cadenceFactor = this._tempo.currentBpm / this._tempo.targetBpm;
        const targetVel1 = this._tempo.isOnTarget ? 0 : 0.42 * cadenceFactor;
        const targetVel2 = -targetVel1 * 0.75;

        const damp = 1 - Math.exp(-6 * dt);
        this._ringVelocities[0] += (targetVel1 - this._ringVelocities[0]) * damp;
        this._ringVelocities[1] += (targetVel2 - this._ringVelocities[1]) * damp;

        if (this._tempo.isOnTarget) {
            // Smoothly phase-lock both rings to aligned harmonic zero
            this._ringAngles[0] += (0 - this._ringAngles[0]) * damp;
            this._ringAngles[1] += (0 - this._ringAngles[1]) * damp;
        } else {
            this._ringAngles[0] = (this._ringAngles[0] + this._ringVelocities[0] * dt) % (Math.PI * 2);
            this._ringAngles[1] = (this._ringAngles[1] + this._ringVelocities[1] * dt) % (Math.PI * 2);
        }
    }

    _drawPuzzleRings(ctx, cx, cy) {
        const isLocked = this._tempo.isOnTarget;
        const ringColor = isLocked
            ? "rgba(126, 224, 168, 0.52)"
            : "rgba(197, 155, 67, 0.34)";

        const rings = [
            { radius: 248, angle: this._ringAngles[0], segments: 4 },
            { radius: 274, angle: this._ringAngles[1], segments: 6 },
        ];

        ctx.save();
        for (const ring of rings) {
            const baseAngle = ring.angle;
            const segArc = (Math.PI * 2) / ring.segments;

            ctx.strokeStyle = ringColor;
            ctx.lineWidth = isLocked ? 2.6 : 1.8;

            for (let i = 0; i < ring.segments; i++) {
                const start = baseAngle + i * segArc + 0.08;
                const end = baseAngle + (i + 1) * segArc - 0.08;
                ctx.beginPath();
                ctx.arc(cx, cy, ring.radius, start, end);
                ctx.stroke();
            }
        }
        ctx.restore();
    }

    _drawGuidance(ctx, cx, virtualHeight) {
        ctx.save();
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const y = virtualHeight - 54;
        if (this._isComplete) {
            // Expanding golden clockwork victory rings
            const pulse = (this._completeTimer * 0.65) % 1;
            const ringR = 80 + pulse * 260;
            ctx.strokeStyle = `rgba(227, 193, 120, ${(1 - pulse) * 0.45})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, virtualHeight * 0.5, ringR, 0, Math.PI * 2);
            ctx.stroke();
        } else if (this._tempo.isOnTarget) {
            ctx.fillStyle = "#7ee0a8";
            ctx.font = '500 16px system-ui, -apple-system, "Segoe UI", sans-serif';
            ctx.fillText("Cadence Synchronized — Hold steady to charge the escapement", cx, y);
        } else {
            const diff = this._tempo.currentBpm - this._tempo.targetBpm;
            const hint = diff > 0
                ? "Too fast — slide weights down (D / Right) to slow cadence"
                : "Too slow — slide weights up (A / Left) to speed up cadence";
            ctx.fillStyle = "rgba(244, 239, 230, 0.78)";
            ctx.font = '15px system-ui, -apple-system, "Segoe UI", sans-serif';
            const status = this._levelConfig.timeLimit
                ? `  •  Time: ${this._timeRemaining.toFixed(0)}s  |  Hits: ${this._hazardHits}/${this._levelConfig.maxHazardHits}`
                : "";
            ctx.fillText(`${hint}${status}`, cx, y);
        }

        ctx.restore();
    }

    _drawCaseBackground(ctx, width, height, cx, cy) {
        ctx.save();

        // Dark antique interior plate
        const bgGrad = ctx.createRadialGradient(cx, cy, 60, cx, cy, 620);
        bgGrad.addColorStop(0, "#1c2029");
        bgGrad.addColorStop(0.65, "#13161d");
        bgGrad.addColorStop(1, "#0b0d11");
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Outer pocketwatch brass bezel
        ctx.strokeStyle = "rgba(197, 155, 67, 0.35)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 335, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = "rgba(227, 193, 120, 0.16)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 318, 0, Math.PI * 2);
        ctx.stroke();

        // Subtle chapter ticks
        for (let i = 0; i < 60; i++) {
            const angle = (i / 60) * Math.PI * 2;
            const isMajor = i % 5 === 0;
            const r1 = isMajor ? 305 : 311;
            const r2 = 318;
            ctx.strokeStyle = isMajor
                ? "rgba(227, 193, 120, 0.35)"
                : "rgba(197, 155, 67, 0.14)";
            ctx.lineWidth = isMajor ? 2 : 1;
            ctx.beginPath();
            ctx.moveTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
            ctx.lineTo(cx + Math.cos(angle) * r2, cy + Math.sin(angle) * r2);
            ctx.stroke();
        }

        ctx.restore();
    }

    _drawDetailedGear(ctx, x, y, radius, teeth, rotation, alpha, hasJewel) {
        const outerR = radius;
        const innerR = radius * 0.87;
        const rimR = radius * 0.72;
        const hubR = radius * 0.24;
        const step = (Math.PI * 2) / teeth;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rotation);

        ctx.strokeStyle = `rgba(227, 193, 120, ${alpha})`;
        ctx.fillStyle = `rgba(197, 155, 67, ${alpha * 0.16})`;
        ctx.lineWidth = 1.6;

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
        ctx.fill();
        ctx.stroke();

        // Inner rim & spokes
        ctx.beginPath();
        ctx.arc(0, 0, rimR, 0, Math.PI * 2);
        ctx.stroke();

        for (let s = 0; s < 5; s++) {
            const sa = (s * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.moveTo(Math.cos(sa) * hubR, Math.sin(sa) * hubR);
            ctx.lineTo(Math.cos(sa) * rimR, Math.sin(sa) * rimR);
            ctx.stroke();
        }

        // Hub & optional ruby jewel bearing
        ctx.beginPath();
        ctx.arc(0, 0, hubR, 0, Math.PI * 2);
        ctx.stroke();

        if (hasJewel) {
            ctx.fillStyle = `rgba(168, 48, 62, ${Math.min(0.65, alpha * 2.2)})`;
            ctx.beginPath();
            ctx.arc(0, 0, hubR * 0.45, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }

    _drawPendulum(ctx, pivotX, pivotY, length) {
        const swingAngle = Math.sin(this._elapsed * 2.1) * 0.24;
        const bobX = pivotX + Math.sin(swingAngle) * length;
        const bobY = pivotY + Math.cos(swingAngle) * length;

        ctx.save();

        // Pivot bridge & jewel
        ctx.fillStyle = "#232833";
        ctx.strokeStyle = "rgba(227, 193, 120, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pivotX, pivotY, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pendulum rod
        ctx.strokeStyle = "rgba(227, 193, 120, 0.72)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        // Brass pendulum bob
        const bobGrad = ctx.createRadialGradient(bobX - 6, bobY - 6, 4, bobX, bobY, 26);
        bobGrad.addColorStop(0, "#f0d592");
        bobGrad.addColorStop(0.6, "#c59b43");
        bobGrad.addColorStop(1, "#7d5d1e");

        ctx.fillStyle = bobGrad;
        ctx.strokeStyle = "rgba(244, 239, 230, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(bobX, bobY, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();
    }

    _drawMetallicPlatform(ctx, x, y, width, height) {
        ctx.save();

        // Brushed gunmetal body
        const platGrad = ctx.createLinearGradient(x, y, x, y + height);
        platGrad.addColorStop(0, "#3a414f");
        platGrad.addColorStop(0.5, "#252a34");
        platGrad.addColorStop(1, "#181b22");

        ctx.fillStyle = platGrad;
        ctx.strokeStyle = "rgba(197, 155, 67, 0.5)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x, y, width, height, 6);
        ctx.fill();
        ctx.stroke();

        // Brass end-cap rivets
        const rivetY = y + height * 0.5;
        for (const rx of [x + 14, x + width - 14]) {
            ctx.fillStyle = "#c59b43";
            ctx.beginPath();
            ctx.arc(rx, rivetY, 3.5, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.restore();
    }
}
