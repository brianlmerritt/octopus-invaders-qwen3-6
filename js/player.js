/**
 * player.js - Ship rendering, mouse tracking (lerp), weapons, upgrade tiers
 * Ship follows mouse with lerp factor 0.35, spawns engine trails, has health & upgrade system.
 * Tiers: 1 (single cannon) -> 2 (dual) -> 3 (triple spread) -> 4 (homing + spread)
 */

var Player = (function() {
    var ship = {
        x: 0,
        y: 0,
        width: 40,
        height: 48,
        radius: CONFIG.SIZES.shipRadius,
        lerpFactor: CONFIG.SHIP.lerpFactor,
        tilt: 0,
        targetTilt: 0,
        health: 5,
        maxHealth: 5,
        damageCooldown: 0,
        invincible: false
    };

    var mouseX, mouseY;
    var mouseDown = false;
    var fireTimer = 0;
    var upgradeTier = 1;
    var bullets = [];
    var missiles = [];
    var bulletPool = [];
    var missilePool = [];
    var missileTimer = 0;

    function getBullet() {
        if (bulletPool.length > 0) return bulletPool.pop();
        return { x: 0, y: 0, vx: 0, vy: 0, size: 0, color: '', damage: 1, unleash: false };
    }

    function returnBullet(b, index) {
        bulletPool.push(b);
        var last = bullets.pop();
        if (index < bullets.length) bullets[index] = last;
    }

    function getMissile() {
        if (missilePool.length > 0) return missilePool.pop();
        return { x: 0, y: 0, vx: 0, vy: 0, angle: 0, size: 0, life: 0, color: '' };
    }

    function returnMissile(m, index) {
        missilePool.push(m);
        var last = missiles.pop();
        if (index < missiles.length) missiles[index] = last;
    }

    // Unleash mode
    var unleashActive = false;
    var unleashEndTime = 0;

    // Ship pixel grid (approx 9x10 angular stealth fighter)
    var shipGrid = [
        [0,0,0,0,1,0,0,0,0],
        [0,0,0,1,1,1,0,0,0],
        [0,0,1,1,2,1,1,0,0],
        [0,1,1,2,2,2,1,1,0],
        [0,1,1,1,1,1,1,1,0],
        [1,1,1,1,1,1,1,1,1],
        [1,1,0,1,1,1,0,1,1],
        [1,0,0,1,0,1,0,0,1],
        [0,0,0,1,0,1,0,0,0],
        [0,0,0,1,0,1,0,0,0]
    ];

    // Offscreen render cache
    var renderCache = {};

    function getCachedShip(tier, isFlashing) {
        var key = tier + '_' + (isFlashing ? 'flash' : 'normal');
        if (renderCache[key]) return renderCache[key];

        var canvas = document.createElement('canvas');
        canvas.width = ship.width;
        canvas.height = ship.height;
        var context = canvas.getContext('2d');
        context.imageSmoothingEnabled = false;

        var scale = ship.width / shipGrid[0].length;
        var edgeColor = getEdgeColor(tier);

        for (var r = 0; r < shipGrid.length; r++) {
            for (var c = 0; c < shipGrid[r].length; c++) {
                if (shipGrid[r][c] > 0) {
                    var px = Math.floor(c * scale);
                    var py = Math.floor(r * scale);
                    if (isFlashing) {
                        context.fillStyle = '#FFFFFF';
                    } else if (shipGrid[r][c] === 2) {
                        context.fillStyle = edgeColor;
                    } else {
                        context.fillStyle = CONFIG.COLORS.shipBody;
                    }
                    context.fillRect(px, py, Math.ceil(scale + 1), Math.ceil(scale + 1));
                }
            }
        }
        
        renderCache[key] = canvas;
        return canvas;
    }

    function init() {
        ship.x = window.innerWidth / 2;
        ship.y = window.innerHeight * 0.8;
        ship.health = 5;
        ship.maxHealth = 5;
        ship.damageCooldown = 0;
        mouseX = ship.x;
        mouseY = ship.y;
        upgradeTier = 1;
        bullets = [];
        missiles = [];
        unleashActive = false;
        fireTimer = 0;
        missileTimer = 0;
    }

    function getEdgeColor(tier) {
        if (tier === 1) return CONFIG.COLORS.shipEdge;
        if (tier === 2) return CONFIG.COLORS.shipEdgeTier2;
        if (tier === 3) return CONFIG.COLORS.shipEdgeTier3;
        return CONFIG.COLORS.shipEdgeTier4;
    }

    function getBulletConfig(tier) {
        if (tier === 1) return CONFIG.BULLETS.tier1;
        if (tier === 2) return CONFIG.BULLETS.tier2;
        if (tier === 3) return CONFIG.BULLETS.tier3;
        return CONFIG.BULLETS.tier4;
    }

    function update(dt, mouseActive) {
        if (mouseActive) {
            // Lerp toward mouse
            ship.x += (mouseX - ship.x) * ship.lerpFactor;
            ship.y += (mouseY - ship.y) * ship.lerpFactor;
            // Calculate tilt from horizontal movement
            var dx = mouseX - ship.x;
            ship.targetTilt = Math.max(-1, Math.min(1, dx / 200)) * CONFIG.SHIP.tiltRange;
            ship.tilt += (ship.targetTilt - ship.tilt) * 0.2;
        }

        // Clamp to screen
        ship.x = Math.max(ship.width / 2, Math.min(window.innerWidth - ship.width / 2, ship.x));
        ship.y = Math.max(ship.height / 2, Math.min(window.innerHeight - ship.height / 2, ship.y));

        // Damage cooldown
        ship.damageCooldown = Math.max(0, ship.damageCooldown - 1);

        // Engine trails: spawn every frame
        var thrusterOffset = ship.height * 0.35;
        ParticleSystem.spawnEngineTrail(ship.x - 6, ship.y + thrusterOffset);
        ParticleSystem.spawnEngineTrail(ship.x + 6, ship.y + thrusterOffset);

        // Unleash sparkle
        if (unleashActive) {
            if (Math.random() < 0.3) {
                ParticleSystem.spawnUnleashSparkle(ship.x + (Math.random() - 0.5) * 50, ship.y + (Math.random() - 0.5) * 50);
            }
        }

        // Check unleash expiry
        if (unleashActive && Date.now() >= unleashEndTime) {
            unleashActive = false;
            AudioSystem.stopUnleashDrone();
        }

        // Firing
        fireTimer = Math.max(0, fireTimer - 1);
        if (mouseDown && fireTimer <= 0) {
            fire();
            fireTimer = CONFIG.GAMEPLAY.fireRate;
        }

        // Missile spawning (tier 4)
        if (upgradeTier >= 4) {
            missileTimer = Math.max(0, missileTimer - 1);
            if (mouseDown && missileTimer <= 0) {
                spawnMissile();
                missileTimer = CONFIG.MISSILE.spawnRate;
            }
        }

        // Update bullets
        for (var i = bullets.length - 1; i >= 0; i--) {
            var b = bullets[i];
            b.x += b.vx * (dt * 60);
            b.y += b.vy * (dt * 60);
            if (b.y < -20 || b.x < -20 || b.x > window.innerWidth + 20) {
                returnBullet(b, i);
            }
        }

        // Update missiles
        for (var j = missiles.length - 1; j >= 0; j--) {
            var m = missiles[j];
            // Find nearest enemy
            var bestEnemy = null;
            var bestDist = Infinity;
            var allEnemies = Enemies.getEnemiesList();
            for (var k = 0; k < allEnemies.length; k++) {
                var ex = allEnemies[k].x - m.x;
                var ey = allEnemies[k].y - m.y;
                var d = ex * ex + ey * ey;
                if (d < bestDist) {
                    bestDist = d;
                    bestEnemy = allEnemies[k];
                }
            }
            if (bestEnemy) {
                var targetAngle = Math.atan2(bestEnemy.y - m.y, bestEnemy.x - m.x);
                var diff = targetAngle - m.angle;
                while (diff > Math.PI) diff -= Math.PI * 2;
                while (diff < -Math.PI) diff += Math.PI * 2;
                m.angle += Math.sign(diff) * Math.min(Math.abs(diff), CONFIG.MISSILE.turnRate * (dt * 60));
            }
            m.vx = Math.cos(m.angle) * CONFIG.MISSILE.speed;
            m.vy = Math.sin(m.angle) * CONFIG.MISSILE.speed;
            m.x += m.vx * (dt * 60);
            m.y += m.vy * (dt * 60);
            m.life -= dt * 60;
            if (m.life <= 0 || m.y < -30 || m.x < -30 || m.x > window.innerWidth + 30) {
                returnMissile(m, j);
            }
        }
    }

    function fire() {
        var bc = getBulletConfig(upgradeTier);
        var baseSpeed = bc.speed;
        var color = unleashActive ? '#FFFFFF' : bc.color;
        var bulletSize = bc.size;

        if (unleashActive) {
            // Massive spread beams
            var spread = bc.spread * 0.15;
            for (var i = 0; i < Math.max(bc.count * 2, 5); i++) {
                var angle = -Math.PI / 2 + (i - 2) * spread;
                var b = getBullet();
                b.x = ship.x;
                b.y = ship.y - ship.height / 2;
                b.vx = Math.cos(angle) * baseSpeed * 1.2;
                b.vy = Math.sin(angle) * baseSpeed * 1.2;
                b.size = bulletSize * 1.5;
                b.color = color;
                b.damage = 2;
                b.unleash = true;
                bullets.push(b);
            }
        } else {
            var spread = bc.spread * 0.15;
            for (var i = 0; i < bc.count; i++) {
                var angle = -Math.PI / 2;
                if (bc.count > 1) {
                    angle += ((i / (bc.count - 1)) - 0.5) * spread * 2;
                }
                var offsetX = 0;
                if (bc.count === 2) {
                    offsetX = (i === 0 ? -8 : 8);
                } else if (bc.count === 3) {
                    offsetX = (i === 0 ? -10 : i === 2 ? 10 : 0);
                }
                var b = getBullet();
                b.x = ship.x + offsetX;
                b.y = ship.y - ship.height / 2;
                b.vx = Math.cos(angle) * baseSpeed;
                b.vy = Math.sin(angle) * baseSpeed;
                b.size = bulletSize;
                b.color = color;
                b.damage = 1;
                b.unleash = false;
                bullets.push(b);
            }
        }
        AudioSystem.playLaser();
    }

    function spawnMissile() {
        var m1 = getMissile();
        m1.x = ship.x - 12; m1.y = ship.y; m1.vx = 0; m1.vy = -2;
        m1.angle = -Math.PI / 2; m1.size = CONFIG.MISSILE.size;
        m1.life = 180; m1.color = CONFIG.COLORS.missile;
        missiles.push(m1);

        var m2 = getMissile();
        m2.x = ship.x + 12; m2.y = ship.y; m2.vx = 0; m2.vy = -2;
        m2.angle = -Math.PI / 2; m2.size = CONFIG.MISSILE.size;
        m2.life = 180; m2.color = CONFIG.COLORS.missile;
        missiles.push(m2);
    }

    function draw(ctx) {
        var edgeColor = getEdgeColor(upgradeTier);

        // Unleash glow effect
        if (unleashActive) {
            ctx.save();
            ctx.globalAlpha = 0.15 + 0.1 * Math.sin(Date.now() * 0.01);
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(ship.x, ship.y, ship.width * 1.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Countdown ring
            var remaining = (unleashEndTime - Date.now()) / CONFIG.GAMEPLAY.unleashDuration;
            ctx.save();
            ctx.strokeStyle = CONFIG.COLORS.unleashCountdown;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(ship.x, ship.y, ship.width * 1.2, 0, Math.PI * 2);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(ship.x, ship.y, ship.width * 1.2,
                -Math.PI / 2,
                -Math.PI / 2 + remaining * Math.PI * 2);
            ctx.strokeStyle = '#FF4444';
            ctx.lineWidth = 6;
            ctx.stroke();
            ctx.restore();

            // Chromatic aberration hint (rainbow edge shimmer for tier 4)
            if (upgradeTier >= 4) {
                ctx.save();
                for (var c = 0; c < 3; c++) {
                    ctx.globalAlpha = 0.1;
                    ctx.fillStyle = ['#FF0000', '#00FF00', '#0000FF'][c];
                    var offX = Math.cos(Date.now() * 0.01 + c * 2) * 3;
                    ctx.fillRect(ship.x - 15 + offX, ship.y - 20, 30, 40);
                }
                ctx.restore();
            }
        }

        // Draw ship body using pixel grid with tilt
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.tilt);

        var scale = ship.width / (shipGrid[0].length);
        var totalH = shipGrid.length * scale;

        // Glow behind ship
        ctx.save();
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = edgeColor;
        ctx.beginPath();
        ctx.arc(0, 0, ship.width * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        var isFlashing = ship.damageCooldown > 0 && ship.damageCooldown % 4 < 2;
        var shipSprite = getCachedShip(upgradeTier, isFlashing);
        
        // Draw the cached sprite, offset by half width/height to center it on 0,0
        ctx.drawImage(shipSprite, -ship.width / 2, -ship.height / 2);
        
        ctx.restore();

        // Invincibility flash
        if (ship.damageCooldown > 0 && Math.floor(ship.damageCooldown / 3) % 2 === 0) {
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(ship.x, ship.y, ship.radius + 5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function drawBullets(ctx) {
        for (var i = 0; i < bullets.length; i++) {
            var b = bullets[i];
            // Glow
            ctx.save();
            ctx.globalAlpha = 0.3;
            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.size * 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            // Core
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
            // Spawn trail particle
            ParticleSystem.spawnBulletTrail(b.x, b.y, b.color);
        }

        // Draw missiles
        for (var j = 0; j < missiles.length; j++) {
            var m = missiles[j];
            ctx.fillStyle = m.color;
            ctx.fillRect(m.x - m.size / 2, m.y - m.size / 2, m.size, m.size);
        }
    }

    function hitEnemy(bullet, enemy) {
        // Spawn hit sparks
        ParticleSystem.spawnHitSparks(bullet.x, bullet.y);
        return bullet.damage || 1;
    }

    function takeDamage() {
        if (ship.damageCooldown > 0) return false;
        ship.health--;
        ship.damageCooldown = 60; // 1 second at 60fps
        return true;
    }

    function getHealth() { return ship.health; }
    function getMaxHealth() { return ship.maxHealth; }
    function isUnleashActive() { return unleashActive; }
    function getTier() { return upgradeTier; }
    function getX() { return ship.x; }
    function getY() { return ship.y; }
    function getRadius() { return ship.radius; }
    function getBullets() { return bullets; }
    function getMissiles() { return missiles; }
    function activateUnleash() {
        unleashActive = true;
        unleashEndTime = Date.now() + CONFIG.GAMEPLAY.unleashDuration;
        AudioSystem.startUnleashDrone();
    }

    function removeBullet(i) {
        returnBullet(bullets[i], i);
    }

    function removeMissile(i) {
        returnMissile(missiles[i], i);
    }
        unleashActive = true;
        unleashEndTime = Date.now() + CONFIG.GAMEPLAY.unleashDuration;
        AudioSystem.startUnleashDrone();
    }
    function setMousePos(x, y) { mouseX = x; mouseY = y; }
    function setMouseDown(val) { mouseDown = val; }
    function setHealth(h) { ship.health = h; }
    function setMaxHealth(h) { ship.maxHealth = h; }
    function setUpgradeTier(tier) { upgradeTier = Math.min(tier, 4); }
    function getUnleashRemaining() {
        if (!unleashActive) return 0;
        return Math.max(0, unleashEndTime - Date.now());
    }
    function reset() {
        upgradeTier = 1;
        ship.health = 5;
        ship.maxHealth = 5;
        ship.damageCooldown = 0;
        bullets = [];
        missiles = [];
        unleashActive = false;
        fireTimer = 0;
        missileTimer = 0;
    }

    return {
        init: init,
        update: update,
        draw: draw,
        drawBullets: drawBullets,
        hitEnemy: hitEnemy,
        takeDamage: takeDamage,
        getHealth: getHealth,
        getMaxHealth: getMaxHealth,
        isUnleashActive: isUnleashActive,
        getTier: getTier,
        getX: getX,
        getY: getY,
        getRadius: getRadius,
        getBullets: getBullets,
        getMissiles: getMissiles,
        removeBullet: removeBullet,
        removeMissile: removeMissile,
        activateUnleash: activateUnleash,
        setMousePos: setMousePos,
        setMouseDown: setMouseDown,
        setHealth: setHealth,
        setMaxHealth: setMaxHealth,
        setUpgradeTier: setUpgradeTier,
        getUnleashRemaining: getUnleashRemaining,
        reset: reset
    };
})();
