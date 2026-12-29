const STORAGE_KEY = "horology_metronome_progress";

/**
 * Persists level unlocks, completion status, and best scores in localStorage.
 */
export class ProgressManager {
    constructor() {
        this._data = this._load();
    }

    _load() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                return {
                    unlockedLevel: Math.max(1, Number(parsed.unlockedLevel) || 1),
                    completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels : [],
                    bestScores: parsed.bestScores && typeof parsed.bestScores === "object" ? parsed.bestScores : {},
                };
            }
        } catch {
            // Fallback if localStorage is unavailable
        }
        return { unlockedLevel: 1, completedLevels: [], bestScores: {} };
    }

    _save() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(this._data));
        } catch {
            // Ignore storage quota/privacy errors
        }
    }

    /**
     * @param {number} level
     * @returns {boolean}
     */
    isUnlocked(level) {
        return level <= this._data.unlockedLevel;
    }

    /**
     * @param {number} level
     * @returns {boolean}
     */
    isCompleted(level) {
        return this._data.completedLevels.includes(level);
    }

    /**
     * @param {number} level
     * @returns {number}
     */
    getBestScore(level) {
        return this._data.bestScores[level] || 0;
    }

    /**
     * @param {number} level
     * @param {number} score
     */
    markCompleted(level, score) {
        if (!this._data.completedLevels.includes(level)) {
            this._data.completedLevels.push(level);
        }
        if (level >= this._data.unlockedLevel) {
            this._data.unlockedLevel = level + 1;
        }
        const prevBest = this._data.bestScores[level] || 0;
        if (score > prevBest) {
            this._data.bestScores[level] = score;
        }
        this._save();
    }
}
