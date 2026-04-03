/**
 * config.js - All tuning constants for Octopus Invaders
 * Sections: Colors, Speeds, Sizes, Enemy Stats, Player Stats, Gameplay
 */

var CONFIG = {};

// === COLORS ===
CONFIG.COLORS = {
    bg: '#0D1117',
    shipBody: '#2C3E50',
    shipEdge: '#4ECDC4',
    shipEdgeTier2: '#2ECC71',
    shipEdgeTier3: '#F1C40F',
    shipEdgeTier4: '#FFFFFF',
    smallOcto: '#FF6B9D',    // neon pink
    mediumOcto: '#00D4FF',   // electric blue
    babyOcto: '#00FFFF',     // cyan
    bossOcto: '#A855F7',     // glowing purple
    bullet: '#4ECDC4',       // cyan bullets
    bulletTier2: '#2ECC71',
    bulletTier3: '#F1C40F',
    bulletTier4: '#FFFFFF',
    missile: '#FF6B6B',
    explosionCore: '#00FF41',
    inkPink: '#FF6B9D',
    inkBlue: '#00D4FF',
    inkCyan: '#00FFFF',
    inkPurple: '#A855F7',
    hitSpark: '#FFFFFF',
    unleashGlow: '#FFFFFF',
    unleashShimmer: '#FF00FF',
    starFar: '#334155',
    starMid: '#64748B',
    starNear: '#94A3B8',
    unleashCountdown: '#2ECC71'
};

// === SHIP SPEEDS ===
CONFIG.SHIP = {
    lerpFactor: 0.35,
    baseTilt: 0,
    tiltRange: 0.08,
    tiltFrames: 3
};

// === BULLET SPEEDS (per tier) ===
CONFIG.BULLETS = {
    tier1: { speed: 8,  color: '#4ECDC4', spread: 0,  count: 1,  size: 4 },
    tier2: { speed: 10, color: '#2ECC71', spread: 4,  count: 2,  size: 4 },
    tier3: { speed: 12, color: '#F1C40F', spread: 8,  count: 3,  size: 4 },
    tier4: { speed: 14, color: '#FFFFFF', spread: 12, count: 3, size: 5 }
};

CONFIG.MISSILE = {
    speed: 10,
    size: 6,
    turnRate: 0.08,
    spawnRate: 20 // every 20 frames
};

// === OCTOPUS SIZES ===
CONFIG.SIZES = {
    small: 36,
    medium: 48,
    baby: 20,
    boss: 150,
    shipRadius: 24
};

// === ENEMY STATS ===
CONFIG.ENEMIES = {
    small: { health: 1,  speed: 1.5, score: 100, color: '#FF6B9D' },
    medium: { health: 3, speed: 1.0, score: 250, color: '#00D4FF' },
    baby: { health: 1,  speed: 2.5, score: 50,  color: '#00FFFF' },
    boss: { health: 250,  speed: 0.5, score: 3500, color: '#A855F7' } // Bumped health significantly
};

// === GAMEPLAY ===
CONFIG.GAMEPLAY = {
    fireRate: 8,             // frames between shots
    waveCount: 5,            // enemies per basic wave
    bossEvery: 5,            // boss every N levels
    unleashDuration: 5000,   // milliseconds
    unleashMultiplier: 3,
    damageNumberRise: 60,    // px rise distance
    damageNumberDuration: 1000, // ms
    hitFlashFrames: 3,
    comboTimeout: 2000,      // ms to reset combo
    miniSwarmCount: 5,       // small octopi before boss
    upgradeEvery: 3,         // levels per upgrade tier
    maxLevel: 20,
    baseSpawnRate: 120       // frames between waves (decreases with level)
};

// === PARTICLES ===
CONFIG.PARTICLES = {
    engineTrail: { count: 2, size: 3, life: 20, colors: ['#FF8C00', '#FFD700', '#FF6347'] },
    bulletTrail: { size: 2, life: 8 },
    hitSpark: { count: 5, size: 2, life: 12, colors: ['#FFFFFF', '#FFFF00', '#FFD700'] },
    inkSplatter: { count: 12, size: 4, life: 40 },
    explosion: { count: 20, size: 5, life: 30 },
    unleashSparkle: { count: 1, size: 2, life: 15, colors: ['#FFFFFF', '#FF00FF', '#00FFFF', '#FFFF00'] },
    powerupGlow: { count: 3, size: 3, life: 25, colors: ['#FFD700', '#FFFFFF', '#FF00FF'] }
};

// === AUDIO ===
CONFIG.AUDIO = {
    masterVolume: 0.3,
    laserDuration: 0.1,
    explosionBaseVolume: 0.4,
    hitVolume: 0.15,
    powerupVolume: 0.25,
    ambientVolume: 0.05,
    unleasheVolume: 0.2,
    bossAlarmVolume: 0.3,
    ambientHumFreq: 55
};
