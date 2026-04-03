/**
 * enemies.js - Pixelated octopus enemy types and boss
 * All enemies rendered with grid-based fillRect (NOT smooth arcs) for pixel art style.
 * Types: small (ping), medium (blue), baby (cyan), boss (purple, every 5 levels)
 * Handles: wave spawning, boss tentacle attacks, enemy AI, baby splitting on death
 */

var Enemies = (function() {
    var enemies = [];
    var enemyBullets = [];
    var powerups = [];
    
    var enemyPool = [];
    var enemyBulletPool = [];
    var powerupPool = [];

    function getPowerup() {
        if (powerupPool.length > 0) return powerupPool.pop();
        return { x: 0, y: 0, size: 0, glowTimer: 0, type: '' };
    }

    function returnPowerup(p, index) {
        powerupPool.push(p);
        var last = powerups.pop();
        if (index < powerups.length) powerups[index] = last;
    }

    function getEnemy() {
        if (enemyPool.length > 0) return enemyPool.pop();
        return {
            type: '', x: 0, y: 0, size: 0, health: 0, maxHealth: 0, speed: 0,
            color: '', hitFlash: 0, shootTimer: 0, angle: 0, angleSpeed: 0,
            amplitude: 0, baseX: 0, alive: false, split: false,
            phase: 1, tentacleAngle: 0, attackTimer: 0
        };
    }

    function returnEnemy(e, index) {
        enemyPool.push(e);
        var last = enemies.pop();
        if (index < enemies.length) enemies[index] = last;
    }

    function getEnemyBullet() {
        if (enemyBulletPool.length > 0) return enemyBulletPool.pop();
        return { x: 0, y: 0, vx: 0, vy: 0, size: 0, color: '' };
    }

    function returnEnemyBullet(b, index) {
        enemyBulletPool.push(b);
        var last = enemyBullets.pop();
        if (index < enemyBullets.length) enemyBullets[index] = last;
    }
    var waveTimer = 0;
    var level = 1;
    var enemiesKilled = 0;
    var isBossActive = false;
    var bossWarningTimer = 0;
    var miniSwarmSpawned = false;
    var frameCount = 0;
    var totalKills = 0;

    // === PIXEL GRID PATTERNS ===
    // 1 = body color, 2 = highlight, 0 = empty

    // 10x10 small octopus
    var smallOctoGrid = [
        [0,0,0,1,1,1,1,0,0,0],
        [0,0,1,1,1,1,1,1,0,0],
        [0,1,1,2,1,1,2,1,1,0],
        [0,1,1,1,1,1,1,1,1,0],
        [1,1,1,1,1,1,1,1,1,1],
        [1,1,1,1,1,1,1,1,1,1],
        [0,1,0,1,0,0,1,0,1,0],
        [0,1,0,0,0,0,0,0,1,0],
        [0,0,1,0,0,0,0,1,0,0],
        [0,0,1,0,0,0,0,1,0,0]
    ];

    // 10x10 medium octopus
    var mediumOctoGrid = [
        [0,0,0,1,1,1,1,0,0,0],
        [0,0,1,1,1,1,1,1,0,0],
        [0,1,1,2,1,1,2,1,1,0],
        [0,1,1,2,1,1,2,1,1,0],
        [1,1,1,1,1,1,1,1,1,1],
        [1,1,1,1,1,1,1,1,1,1],
        [1,0,1,0,0,0,0,1,0,1],
        [0,0,0,1,0,0,1,0,0,0],
        [0,1,0,0,1,1,0,0,1,0],
        [0,1,0,0,0,0,0,0,1,0]
    ];

    // 8x8 baby octopus
    var babyOctoGrid = [
        [0,0,1,1,1,1,0,0],
        [0,1,1,2,2,1,1,0],
        [1,1,1,1,1,1,1,1],
        [1,1,1,1,1,1,1,1],
        [1,0,1,0,0,1,0,1],
        [0,1,0,0,0,0,1,0],
        [0,0,1,0,0,1,0,0],
        [0,0,1,0,0,1,0,0]
    ];

    // 14x14 boss octopus
    var bossOctoGrid = [
        [0,0,0,0,1,1,1,1,1,1,0,0,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,1,1,1,1,2,1,1,2,1,1,1,1,0],
        [0,1,1,1,1,2,1,1,2,1,1,1,1,0],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,1,0,1,0,1,0,0,1,0,1,0,1,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,1,0,0,0,0,0,0,0,0,1,0,0],
        [0,1,0,1,0,0,0,0,0,0,1,0,1,0],
        [1,0,0,0,1,0,0,0,0,1,0,0,0,1],
        [1,0,0,0,0,1,0,0,1,0,0,0,0,1]
    ];

    // Pre-rendered offscreen canvases for performance
    var renderCache = {};

    function getCachedCanvas(type, flash, animFrame) {
        var key = type + '_' + (flash ? 'flash' : 'normal') + '_' + animFrame;
        if (renderCache[key]) return renderCache[key];

        var size = getSizeForType(type);
        var baseGrid = getGridForType(type);
        var grid = baseGrid;
        
        // Apply animation frame
        if (animFrame === 1) {
            grid = animateGrid(baseGrid, 15); // force frame 15 to get shifted tentacles
        }

        var color = CONFIG.ENEMIES[type].color;
        var highlight = '#FFFFFF';

        var canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        var context = canvas.getContext('2d');
        context.imageSmoothingEnabled = false;

        var rows = grid.length;
        var cols = grid[0].length;
        var cellW = size / cols;
        var cellH = size / rows;
        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                if (grid[r][c] > 0) {
                    if (flash) {
                        context.fillStyle = '#FFFFFF';
                    } else if (grid[r][c] === 2) {
                        context.fillStyle = highlight;
                    } else {
                        context.fillStyle = color;
                    }
                    context.fillRect(
                        Math.floor(c * cellW),
                        Math.floor(r * cellH),
                        Math.ceil(cellW),
                        Math.ceil(cellH)
                    );
                }
            }
        }
        
        renderCache[key] = canvas;
        return canvas;
    }

    // Animate tentacles: toggle last rows
    function animateGrid(grid, frame) {
        var rows = grid.length;
        var result = [];
        for (var r = 0; r < rows; r++) {
            result.push(grid[r].slice());
        }
        if (frame % 30 < 15) {
            // Shift tentacles slightly
            var lastRow = rows - 1;
            var secondLast = rows - 2;
            for (var c = 0; c < grid[0].length; c++) {
                if (secondLast >= 0) {
                    result[lastRow][c] = grid[secondLast][c] > 0 ? 1 : 0;
                }
            }
        }
        return result;
    }

    function drawPixelGrid(ctx, grid, x, y, size, color, highlight, hitFlash) {
        var rows = grid.length;
        var cols = grid[0].length;
        var cellW = size / cols;
        var cellH = size / rows;
        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                if (grid[r][c] > 0) {
                    if (hitFlash) {
                        ctx.fillStyle = '#FFFFFF';
                    } else if (grid[r][c] === 2) {
                        ctx.fillStyle = highlight || '#FFFFFF';
                    } else {
                        ctx.fillStyle = color;
                    }
                    ctx.fillRect(
                        Math.floor(x + c * cellW),
                        Math.floor(y + r * cellH),
                        Math.ceil(cellW),
                        Math.ceil(cellH)
                    );
                }
            }
        }
    }

    function getGridForType(type) {
        if (type === 'small') return smallOctoGrid;
        if (type === 'medium') return mediumOctoGrid;
        if (type === 'baby') return babyOctoGrid;
        if (type === 'boss') return bossOctoGrid;
        return smallOctoGrid;
    }

    function getSizeForType(type) {
        return CONFIG.SIZES[type] || CONFIG.SIZES.small;
    }

    function spawnEnemy(type, x, y) {
        var template = CONFIG.ENEMIES[type];
        var size = getSizeForType(type);
        var health = type === 'boss' ? CONFIG.ENEMIES.boss.health + level * 25 : template.health;
        var e = getEnemy();
        e.type = type;
        e.x = x || (50 + Math.random() * (window.innerWidth - 100));
        e.y = y || -size;
        e.size = size;
        e.health = health;
        e.maxHealth = health;
        e.speed = template.speed + level * 0.1;
        e.color = template.color;
        e.hitFlash = 0;
        e.shootTimer = 0;
        e.angle = 0;
        e.angleSpeed = 0.02 + Math.random() * 0.02;
        e.amplitude = 60 + Math.random() * 40;
        e.baseX = e.x;
        e.alive = true;
        e.split = type === 'medium';
        e.phase = 1;
        e.tentacleAngle = 0;
        e.attackTimer = 0;
        enemies.push(e);
    }

    function spawnWave() {
        var count = CONFIG.GAMEPLAY.waveCount + Math.floor(level * 0.5);
        var isBossLevel = level % CONFIG.GAMEPLAY.bossEvery === 0;

        if (isBossLevel && !isBossActive && !miniSwarmSpawned) {
            // Mini swarm before boss
            miniSwarmSpawned = true;
            bossWarningTimer = 120; // 2 seconds warning
            AudioSystem.playBossAlarm();
            for (var i = 0; i < CONFIG.GAMEPLAY.miniSwarmCount; i++) {
                setTimeout(function() {
                    spawnEnemy('small', 50 + Math.random() * (window.innerWidth - 100), -36 - Math.random() * 100);
                }, i * 200);
            }
            return;
        }

        if (isBossLevel && !isBossActive && miniSwarmSpawned && bossWarningTimer <= 0) {
            // Spawn boss after warning expires and mini swarm is cleared
            spawnEnemy('boss', window.innerWidth / 2, -200);
            isBossActive = true;
            miniSwarmSpawned = false;
            return;
        }

        if (isBossLevel && !isBossActive && miniSwarmSpawned && bossWarningTimer > 0) {
            // Mini swarm still being dealt with but waiting for warning timer
            return;
        }

        for (var i = 0; i < count; i++) {
            var type = 'small';
            if (level >= 3 && Math.random() < 0.25) type = 'medium';
            var xSpacing = window.innerWidth / (count + 1);
            var x = xSpacing * (i + 1) + (Math.random() - 0.5) * 40;
            var y = -36 - i * 50 - Math.random() * 30;
            spawnEnemy(type, x, y);
        }
    }

    function updateEnemies(playerX, playerY, dt) {
        frameCount++;
        if (bossWarningTimer > 0) bossWarningTimer--;

        // Spawn logic
        waveTimer += dt * 60;
        var spawnRate = Math.max(30, CONFIG.GAMEPLAY.baseSpawnRate - level * 3);
        if (waveTimer >= spawnRate && enemies.length === 0 && !isBossActive) {
            spawnWave();
            waveTimer = 0;
        }

        for (var i = enemies.length - 1; i >= 0; i--) {
            var e = enemies[i];
            if (!e.alive) { returnEnemy(e, i); continue; }

            // Movement
            if (e.type === 'boss') {
                // Intro drop
                if (e.y < 80) {
                    e.y += e.speed * (dt * 60);
                } else {
                    // Track the player horizontally
                    var dx = playerX - e.x;
                    e.x += Math.sign(dx) * e.speed * 1.5 * (dt * 60);
                    // Keep the boss strictly on screen
                    e.x = Math.max(e.size / 2, Math.min(window.innerWidth - e.size / 2, e.x));
                }

                e.tentacleAngle += 0.03 * (dt * 60);
                e.attackTimer += dt * 60;
                
                // Fire rate increases in phase 2
                var fireRate = e.phase === 1 ? 40 : 25;

                // Boss shoots ink blobs
                if (e.attackTimer > fireRate) {
                    e.attackTimer = 0;
                    spawnBossInk(e.x, e.y + e.size / 2, playerX, playerY);

                    // Spread shots in phase 2
                    if (e.phase === 2) {
                        spawnBossInk(e.x - 30, e.y + e.size / 2, playerX - 100, playerY);
                        spawnBossInk(e.x + 30, e.y + e.size / 2, playerX + 100, playerY);
                    }
                }
                // Boss health phases
                if (e.health < e.maxHealth * 0.5 && e.phase === 1) {
                    e.phase = 2;
                    e.speed += 0.4;
                }
            } else {
                // Sine wave motion
                e.y += e.speed * (dt * 60);
                e.angle += e.angleSpeed * (dt * 60);
                e.x = e.baseX + Math.sin(e.angle) * e.amplitude;
                // Shooting logic
                if (e.type === 'medium' || e.type === 'small') {
                    e.shootTimer += dt * 60;
                    var threshold = e.type === 'medium' ? 60 : 180; // 60 frames = 1s, 180 frames = 3s
                    if (e.shootTimer > threshold) {
                        e.shootTimer = 0;
                        spawnEnemyBullet(e.x, e.y + e.size / 2, 3);
                    }
                }
            }

            e.hitFlash = Math.max(0, e.hitFlash - 1);

            // Remove if off screen bottom
            if (e.y > window.innerHeight + 200) {
                if (e.type === 'boss') isBossActive = false;
                returnEnemy(e, i);
            }
        }

        // Update enemy bullets
        for (var j = enemyBullets.length - 1; j >= 0; j--) {
            var b = enemyBullets[j];
            b.x += b.vx * (dt * 60);
            b.y += b.vy * (dt * 60);
            if (b.y > window.innerHeight + 20 || b.y < -20 ||
                b.x < -20 || b.x > window.innerWidth + 20) {
                returnEnemyBullet(b, j);
            }
        }

        // Update powerups
        for (var k = powerups.length - 1; k >= 0; k--) {
            var p = powerups[k];
            p.y += 1.5 * (dt * 60);
            p.glowTimer += 0.1 * (dt * 60);
            if (p.y > window.innerHeight + 50) {
                returnPowerup(p, k);
            }
        }
    }

    function spawnEnemyBullet(x, y, speed) {
        // Angle downward (y is positive down)
        var angle = Math.atan2(10, (Math.random() - 0.5) * 4);
        var b = getEnemyBullet();
        b.x = x;
        b.y = y;
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        b.size = 5;
        b.color = '#FF6B6B';
        enemyBullets.push(b);
    }

    function spawnBossInk(x, y, playerX, playerY) {
        var angle = Math.atan2(playerY - y, playerX - x);
        var speed = 3;
        var b = getEnemyBullet();
        b.x = x;
        b.y = y;
        b.vx = Math.cos(angle) * speed;
        b.vy = Math.sin(angle) * speed;
        b.size = 7;
        b.color = '#A855F7';
        enemyBullets.push(b);
    }

    function damageEnemy(enemy, damage) {
        enemy.health -= damage;
        enemy.hitFlash = CONFIG.GAMEPLAY.hitFlashFrames;
        if (enemy.health <= 0) {
            enemy.alive = false;
            if (enemy.type === 'boss') isBossActive = false;
            return true; // killed
        }
        return false;
    }

    function onEnemyKilled(enemy, addParticles) {
        totalKills++;
        enemiesKilled++;
        var score = CONFIG.ENEMIES[enemy.type].score;
        // Drop powerup from medium/boss
        if (enemy.type === 'medium' || enemy.type === 'boss') {
            if (Math.random() < (enemy.type === 'boss' ? 1 : 0.3)) {
                var pu = getPowerup();
                pu.x = enemy.x;
                pu.y = enemy.y;
                pu.size = 16;
                pu.glowTimer = 0;
                pu.type = 'unleash';
                powerups.push(pu);
            }
        }
        // Medium splits into 2 babies
        if (enemy.split) {
            for (var i = 0; i < 2; i++) {
                var baby = getEnemy();
                baby.type = 'baby';
                baby.x = enemy.x + (i === 0 ? -20 : 20);
                baby.y = enemy.y;
                baby.size = CONFIG.SIZES.baby;
                baby.health = CONFIG.ENEMIES.baby.health;
                baby.maxHealth = CONFIG.ENEMIES.baby.health;
                baby.speed = CONFIG.ENEMIES.baby.speed;
                baby.color = CONFIG.ENEMIES.baby.color;
                baby.hitFlash = 0;
                baby.shootTimer = 0;
                baby.angle = i * Math.PI;
                baby.angleSpeed = 0.05;
                baby.amplitude = 30;
                baby.baseX = baby.x;
                baby.alive = true;
                baby.split = false;
                enemies.push(baby);
            }
        }
        return score;
    }

    function drawEnemies(ctx) {
        for (var i = 0; i < enemies.length; i++) {
            var e = enemies[i];
            var animFrame = (frameCount % 60 < 30) ? 0 : 1;
            var isFlash = e.hitFlash > 0;
            
            var sprite = getCachedCanvas(e.type, isFlash, animFrame);
            ctx.drawImage(sprite, e.x - e.size / 2, e.y - e.size / 2);
        }

        // Enemy bullets
        for (var j = 0; j < enemyBullets.length; j++) {
            var b = enemyBullets[j];
            ctx.fillStyle = b.color;
            ctx.fillRect(b.x - b.size / 2, b.y - b.size / 2, b.size, b.size);
        }

        // Powerups
        for (var k = 0; k < powerups.length; k++) {
            var p = powerups[k];
            var glow = 0.5 + 0.5 * Math.sin(p.glowTimer);
            ctx.save();
            ctx.globalAlpha = 0.3 + glow * 0.3;
            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size + 4 + glow * 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#FFD700';
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(p.x - p.size / 4, p.y - p.size / 4, p.size / 2, p.size / 2);
        }
    }

    function drawBossWarning(ctx) {
        if (bossWarningTimer > 0) {
            var pulse = bossWarningTimer % 20 < 10 ? 1 : 0.3;
            ctx.save();
            ctx.globalAlpha = pulse;
            ctx.font = 'bold 40px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FF0000';
            ctx.fillText('WARNING - BOSS INBOUND', ctx.canvas.width / 2, ctx.canvas.height / 2 - 40);
            ctx.restore();
        }
    }

    function getBoss() {
        for (var i = 0; i < enemies.length; i++) {
            if (enemies[i].type === 'boss') return enemies[i];
        }
        return null;
    }

    function getEnemyBullets() { return enemyBullets; }
    function getPowerups() { return powerups; }
    function getEnemiesKilled() { return enemiesKilled; }
    function getTotalKills() { return totalKills; }
    function getEnemiesList() { return enemies; }
    function isBossActive() { return isBossActive; }

    function reset() {
        enemies.length = 0;
        enemyBullets.length = 0;
        powerups.length = 0;
        level = 1;
        enemiesKilled = 0;
        totalKills = 0;
        waveTimer = 0;
        isBossActive = false;
        bossWarningTimer = 0;
        miniSwarmSpawned = false;
        frameCount = 0;
    }

    function setLevel(lvl) {
        level = lvl;
        if (level % CONFIG.GAMEPLAY.bossEvery === 0) {
            miniSwarmSpawned = false;
        }
    }

    function getCurrentLevel() {
        return level;
    }

    function removeEnemyBullet(i) {
        returnEnemyBullet(enemyBullets[i], i);
    }

    function removePowerup(i) {
        returnPowerup(powerups[i], i);
    }

    return {
        init: function() { reset(); },
        spawnWave: spawnWave,
        updateEnemies: updateEnemies,
        damageEnemy: damageEnemy,
        onEnemyKilled: onEnemyKilled,
        drawEnemies: drawEnemies,
        drawBossWarning: drawBossWarning,
        getBoss: getBoss,
        getEnemyBullets: getEnemyBullets,
        removeEnemyBullet: removeEnemyBullet,
        getPowerups: getPowerups,
        removePowerup: removePowerup,
        getEnemiesKilled: getEnemiesKilled,
        getTotalKills: getTotalKills,
        getEnemiesList: getEnemiesList,
        isBossActive: function() { return isBossActive; },
        reset: reset,
        setLevel: setLevel,
        getCurrentLevel: getCurrentLevel
    };
})();
