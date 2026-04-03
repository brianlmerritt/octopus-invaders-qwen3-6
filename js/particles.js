/**
 * particles.js - Particle system for all visual effects
 * Manages: explosions, ink splatter, engine trails, bullet trails, hit sparks, dust, powerup sparkles
 * Each particle has x, y, vx, vy, life, maxLife, size, color
 */

var ParticleSystem = (function() {
    var particles = [];
    var pool = [];

    function getParticle() {
        if (pool.length > 0) {
            return pool.pop();
        }
        return {
            x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 0, size: 0, color: '#FFFFFF'
        };
    }

    function spawn(x, y, count, sizeRange, lifeRange, colors, speedRange) {
        for (var i = 0; i < count; i++) {
            var angle = Math.random() * Math.PI * 2;
            var speed = speedRange[0] + Math.random() * (speedRange[1] - speedRange[0]);
            var p = getParticle();
            p.x = x;
            p.y = y;
            p.vx = Math.cos(angle) * speed;
            p.vy = Math.sin(angle) * speed;
            p.life = lifeRange[0] + Math.random() * (lifeRange[1] - lifeRange[0]);
            p.maxLife = p.life;
            p.size = sizeRange[0] + Math.random() * (sizeRange[1] - sizeRange[0]);
            p.color = colors[Math.floor(Math.random() * colors.length)];
            particles.push(p);
        }
    }

    // Engine trail: spawn behind player thrusters
    function spawnEngineTrail(x, y) {
        var c = CONFIG.PARTICLES.engineTrail;
        spawn(x + (Math.random() - 0.5) * 6, y, 1, [c.size * 0.5, c.size], [5, 15], c.colors, [0.5, 1.5]);
    }

    // Bullet trail: small particles along bullet path
    function spawnBulletTrail(x, y, color) {
        spawn(x, y, 1, [1, 2], [4, 8], [color], [0.2, 0.5]);
    }

    // Hit sparks at impact point
    function spawnHitSparks(x, y) {
        var c = CONFIG.PARTICLES.hitSpark;
        spawn(x, y, c.count, [c.size * 0.5, c.size], [6, 12], c.colors, [1, 4]);
    }

    // Ink splatter on enemy death
    function spawnInkSplatter(x, y, enemyType, enemySize) {
        var colorKey = enemyType === 'small' ? '#FF6B9D' : enemyType === 'medium' ? '#00D4FF' : enemyType === 'baby' ? '#00FFFF' : '#A855F7';
        var c = CONFIG.PARTICLES.inkSplatter;
        spawn(x, y, c.count + Math.floor(enemySize / 20), [2, c.size + enemySize / 30], [20, c.life], [colorKey], [0.5, 3]);
    }

    // Explosion: green core + rainbow scatter
    function spawnExplosion(x, y, enemySize) {
        // Green core burst
        spawn(x, y, 8, [3, 8], [10, 20], ['#00FF41', '#00FF00'], [0.3, 1.5]);
        // Rainbow scatter
        var c = CONFIG.PARTICLES.explosion;
        var colors = ['#FF0000', '#FF7700', '#FFFF00', '#00FF00', '#0000FF', '#FF00FF'];
        spawn(x, y, Math.floor(c.count * enemySize / 40), [2, c.size], [15, c.life], colors, [0.5, 3]);
    }

    // Unleash sparkle around ship
    function spawnUnleashSparkle(x, y) {
        var c = CONFIG.PARTICLES.unleashSparkle;
        spawn(x, y, 1, [c.size * 0.5, c.size], [8, 15], c.colors, [0.5, 1.5]);
    }

    // Powerup glow effect
    function spawnPowerupGlow(x, y) {
        var c = CONFIG.PARTICLES.powerupGlow;
        spawn(x, y, 2, [1, 5], [10, 20], c.colors, [0.3, 1]);
    }

    function update(dt) {
        for (var i = particles.length - 1; i >= 0; i--) {
            var p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.life -= dt;
            if (p.life <= 0) {
                // Return to pool and remove from active via swap-with-last
                pool.push(p);
                var last = particles.pop();
                if (i < particles.length) {
                    particles[i] = last;
                }
            }
        }
    }

    function draw(ctx) {
        for (var i = 0; i < particles.length; i++) {
            var p = particles[i];
            var alpha = p.life / p.maxLife;
            var s = p.size * (0.5 + 0.5 * alpha);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
    }

    function clear() {
        particles.length = 0;
    }

    function getCount() {
        return particles.length;
    }

    return {
        spawnEngineTrail: spawnEngineTrail,
        spawnBulletTrail: spawnBulletTrail,
        spawnHitSparks: spawnHitSparks,
        spawnInkSplatter: spawnInkSplatter,
        spawnExplosion: spawnExplosion,
        spawnUnleashSparkle: spawnUnleashSparkle,
        spawnPowerupGlow: spawnPowerupGlow,
        update: update,
        draw: draw,
        clear: clear,
        getCount: getCount
    };
})();
