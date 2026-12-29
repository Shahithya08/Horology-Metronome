/**
 * Lightweight metallic brass/gold particle system for subtle horological polish.
 */
export class ParticleSystem {
    constructor(maxParticles = 60) {
        this._maxParticles = maxParticles;
        this._particles = [];
    }

    /**
     * Emit a small burst of metallic gold/emerald motes.
     * @param {number} x
     * @param {number} y
     * @param {number} [count=6]
     * @param {string} [color="#e3c178"]
     */
    emit(x, y, count = 6, color = "#e3c178") {
        for (let i = 0; i < count; i++) {
            if (this._particles.length >= this._maxParticles) {
                this._particles.shift();
            }
            const angle = Math.random() * Math.PI * 2;
            const speed = 18 + Math.random() * 42;
            this._particles.push({
                x,
                y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 10,
                life: 0.5 + Math.random() * 0.45,
                maxLife: 0.95,
                size: 1.4 + Math.random() * 2,
                color,
            });
        }
    }

    /**
     * @param {number} dt
     */
    update(dt) {
        for (let i = this._particles.length - 1; i >= 0; i--) {
            const p = this._particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vx *= 0.96;
            p.vy *= 0.96;
            p.life -= dt;
            if (p.life <= 0) {
                this._particles.splice(i, 1);
            }
        }
    }

    /**
     * @param {CanvasRenderingContext2D} ctx
     */
    render(ctx) {
        if (this._particles.length === 0) return;
        ctx.save();
        for (const p of this._particles) {
            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha * 0.75;
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }
}
