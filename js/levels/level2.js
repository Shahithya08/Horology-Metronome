/**
 * Level 2 configuration: multi-node harmonic balance with shifting tempos,
 * concentric puzzle rings, coupled gears, and active mainspring hazards.
 */
export const LEVEL_2 = {
    level: 2,
    title: "Harmonic Balance",
    targetBpm: 92,
    toleranceBpm: 6,
    initialWeight1: 0.28,
    initialWeight2: 0.34,
    puzzleRings: true,
    hazards: true,
    tempoShift: {
        bpmA: 92,
        bpmB: 108,
        interval: 12,
    },
    timeLimit: 45,
    maxHazardHits: 3,
    objective: "Synchronize platforms before the timer or hazard limit expires",
};
