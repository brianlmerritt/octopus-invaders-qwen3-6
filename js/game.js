/**
 * game.js - Main game loop, state machine, collision detection
 * States: menu, playing, paused, gameover
 * Initializes canvas, handles input, runs update/draw loop, manages game flow.
 */

(function() {
    var canvas = document.getElementById('game');
    var ctx = canvas.getContext('2d');

    function initCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        ctx.imageSmoothingEnabled = false;
    }

    var state = 'menu';
    var score = 0;
    var combo = 0;
    var comboLastKillTime = 0;
    var lastFrameTime = 0;
    var mouseX = 0, mouseY = 0;
    var isMouseDown = false;
    var isMouseActive = false;
    var damageNumbers = [];
    var screenFlashAlpha = 0;
    var enemiesKilledThisLevel = 0;
    var enemiesForNextWave = 5;

    var damageNumberPool = [];
    
    function getDamageNumber() {
        if (damageNumberPool.length > 0) return damageNumberPool.pop();
        return { x: 0, y: 0, text: '', color: '', startTime: 0 };
    }

    function returnDamageNumber(dn, index) {
        damageNumberPool.push(dn);
        var last = damageNumbers.pop();
        if (index < damageNumbers.length) damageNumbers[index] = last;
    }

    function init() {
        initCanvas();
        window.addEventListener('resize', function() {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            ctx.imageSmoothingEnabled = false;
        });

        canvas.addEventListener('mousemove', function(e) {
            mouseX = e.clientX;
            mouseY = e.clientY;
            isMouseActive = true;
            Player.setMousePos(mouseX, mouseY);
            Background.setMouse(mouseX, mouseY);
        });

        canvas.addEventListener('mousedown', function(e) {
            if (e.button === 0) {
                e.preventDefault();
                isMouseDown = true;
                Player.setMouseDown(true);
                AudioSystem.init();
                if (state === 'menu') {
                    startGame();
                } else if (state === 'gameover') {
                    startGame();
                }
            }
        });

        canvas.addEventListener('mouseup', function(e) {
            if (e.button === 0) {
                isMouseDown = false;
                Player.setMouseDown(false);
            }
        });

        canvas.addEventListener('contextmenu', function(e) {
            e.preventDefault();
        });

        window.addEventListener('keydown', function(e) {
            if (e.key === 'Escape') {
                e.preventDefault();
                if (state === 'playing') {
                    state = 'paused';
                } else if (state === 'paused') {
                    state = 'playing';
                    lastFrameTime = performance.now();
                    requestAnimationFrame(gameLoop);
                }
            }
        });

        Background.init();
        Enemies.init();
        Player.init();
        lastFrameTime = performance.now();
        requestAnimationFrame(gameLoop);
    }

    function startGame() {
        state = 'playing';
        score = 0;
        combo = 0;
        comboLastKillTime = 0;
        damageNumbers = [];
        screenFlashAlpha = 0;
        enemiesKilledThisLevel = 0;
        enemiesForNextWave = 5;
        Enemies.reset();
        Player.init();
        AudioSystem.init();
        AudioSystem.startAmbient();
        canvas.className = 'cursor-hidden';
        lastFrameTime = performance.now();
        requestAnimationFrame(gameLoop);
    }

    function endGame() {
        state = 'gameover';
        canvas.className = '';
        AudioSystem.stopUnleashDrone();
    }

    function gameLoop(timestamp) {
        var dt = Math.min((timestamp - lastFrameTime) / 1000, 0.05);
        lastFrameTime = timestamp;

        if (state === 'playing') {
            update(dt);
        }

        draw();

        if (state === 'playing' || state === 'menu' || state === 'gameover') {
            requestAnimationFrame(gameLoop);
        }
    }

    function update(dt) {
        Background.update(dt);
        Player.update(dt, isMouseActive);
        Enemies.updateEnemies(Player.getX(), Player.getY(), dt);
        ParticleSystem.update(dt * 1000);
        UI.tickScreenShake();

        // Check combo timeout
        if (combo > 0 && Date.now() - comboLastKillTime > CONFIG.GAMEPLAY.comboTimeout) {
            combo = 0;
        }

        // === Player bullets vs enemies ===
        var bullets = Player.getBullets();
        var enemies = Enemies.getEnemiesList();

        for (var bi = bullets.length - 1; bi >= 0; bi--) {
            var bullet = bullets[bi];
            var bulletRadius = bullet.size;
            var bulletHit = false;

            for (var ei = 0; ei < enemies.length; ei++) {
                var enemy = enemies[ei];
                if (!enemy.alive) continue;

                var enemyRadius = enemy.size / 2;
                var dx = bullet.x - enemy.x;
                var dy = bullet.y - enemy.y;
                var distSq = dx * dx + dy * dy;
                var minDist = bulletRadius + enemyRadius;

                if (distSq < minDist * minDist) {
                    bulletHit = true;
                    var damage = Player.hitEnemy(bullet, enemy);
                    var killed = Enemies.damageEnemy(enemy, damage);

                    var dn = getDamageNumber();
                    dn.x = enemy.x + (Math.random() - 0.5) * 20;
                    dn.y = enemy.y;
                    dn.text = '-' + damage;
                    dn.color = bullet.unleash ? '#FFFFFF' : '#FFD700';
                    dn.startTime = Date.now();
                    damageNumbers.push(dn);

                    AudioSystem.playHit();

                    if (killed) {
                        var killScore = Enemies.onEnemyKilled(enemy, true);

                        // Combo tracking
                        combo++;
                        comboLastKillTime = Date.now();

                        // Score with combo multiplier
                        var multiplier = 1 + Math.max(0, combo - 1) * 0.1;
                        if (Player.isUnleashActive()) {
                            multiplier *= CONFIG.GAMEPLAY.unleashMultiplier;
                        }
                        score += Math.floor(killScore * multiplier);
                        enemiesKilledThisLevel++;

                        // Death particles
                        ParticleSystem.spawnExplosion(enemy.x, enemy.y, enemy.size);
                        ParticleSystem.spawnInkSplatter(enemy.x, enemy.y, enemy.type, enemy.size);

                        UI.updateScreenShake(enemy.size > 50 ? 8 : 3, 150);
                        AudioSystem.playExplosion(enemy.size);

                        // Unleash chain reactions
                        if (Player.isUnleashActive()) {
                            for (var ci = 0; ci < enemies.length; ci++) {
                                var target = enemies[ci];
                                if (!target.alive || target === enemy) continue;
                                var chainDx = target.x - enemy.x;
                                var chainDy = target.y - enemy.y;
                                if (chainDx * chainDx + chainDy * chainDy < 80 * 80) {
                                    var chainKilled = Enemies.damageEnemy(target, 2);
                                    ParticleSystem.spawnHitSparks(target.x, target.y);
                                    if (chainKilled) {
                                        score += CONFIG.ENEMIES[target.type].score;
                                        Enemies.onEnemyKilled(target, true);
                                        ParticleSystem.spawnExplosion(target.x, target.y, target.size);
                                        ParticleSystem.spawnInkSplatter(target.x, target.y, target.type, target.size);
                                        enemiesKilledThisLevel++;
                                    }
                                }
                            }
                        }
                    }
                    break;
                }
            }

            if (bulletHit) {
                Player.removeBullet(bi);
            }
        }

        // === Missiles vs enemies (tier 4) ===
        var missiles = Player.getMissiles();
        for (var mi = missiles.length - 1; mi >= 0; mi--) {
            var missile = missiles[mi];
            for (var ei = enemies.length - 1; ei >= 0; ei--) {
                var enemy = enemies[ei];
                if (!enemy.alive) continue;
                var enemyRadius = enemy.size / 2;
                var dx = missile.x - enemy.x;
                var dy = missile.y - enemy.y;
                if (dx * dx + dy * dy < (missile.size + enemyRadius) * (missile.size + enemyRadius)) {
                    var damage = 3;
                    var killed = Enemies.damageEnemy(enemy, damage);
                    
                    var dn = getDamageNumber();
                    dn.x = enemy.x;
                    dn.y = enemy.y;
                    dn.text = '-' + damage;
                    dn.color = '#FF6B6B';
                    dn.startTime = Date.now();
                    damageNumbers.push(dn);
                    
                    AudioSystem.playHit();
                    ParticleSystem.spawnHitSparks(missile.x, missile.y);
                    if (killed) {
                        var ks = Enemies.onEnemyKilled(enemy, true);
                        combo++;
                        comboLastKillTime = Date.now();
                        score += Math.floor(ks * (1 + Math.max(0, combo - 1) * 0.1));
                        enemiesKilledThisLevel++;
                        ParticleSystem.spawnExplosion(enemy.x, enemy.y, enemy.size);
                        ParticleSystem.spawnInkSplatter(enemy.x, enemy.y, enemy.type, enemy.size);
                        AudioSystem.playExplosion(enemy.size);
                        UI.updateScreenShake(5, 100);
                    }
                    Player.removeMissile(mi);
                    break;
                }
            }
        }

        // === Enemy bullets vs player ===
        var enemyBullets = Enemies.getEnemyBullets();
        var hitRadius = Player.getRadius() + 10;
        for (var ebi = enemyBullets.length - 1; ebi >= 0; ebi--) {
            var eb = enemyBullets[ebi];
            var dx = eb.x - Player.getX();
            var dy = eb.y - Player.getY();
            if (dx * dx + dy * dy < hitRadius * hitRadius) {
                if (Player.takeDamage()) {
                    combo = 0;
                    screenFlashAlpha = 0.3;
                    AudioSystem.playExplosion(20);
                    if (Player.getHealth() <= 0) {
                        endGame();
                    }
                }
                Enemies.removeEnemyBullet(ebi);
            }
        }

        // === Enemy contact vs player ===
        var contactRadius = Player.getRadius() + 30;
        for (var ci = enemies.length - 1; ci >= 0; ci--) {
            var enemy = enemies[ci];
            if (!enemy.alive) continue;
            var dx = enemy.x - Player.getX();
            var dy = enemy.y - Player.getY();
            var minDist = contactRadius + enemy.size / 2;
            if (dx * dx + dy * dy < minDist * minDist) {
                if (Player.takeDamage()) {
                    combo = 0;
                    screenFlashAlpha = 0.3;
                    AudioSystem.playExplosion(30);
                    UI.updateScreenShake(10, 250);
                    if (Player.getHealth() <= 0) {
                        endGame();
                    }
                }
            }
        }

        // === Powerups vs player ===
        var powerups = Enemies.getPowerups();
        for (var pi = powerups.length - 1; pi >= 0; pi--) {
            var p = powerups[pi];
            var dx = p.x - Player.getX();
            var dy = p.y - Player.getY();
            var pickRadius = Player.getRadius() + p.size + 10;
            if (dx * dx + dy * dy < pickRadius * pickRadius) {
                Player.activateUnleash();
                AudioSystem.playPowerup();
                ParticleSystem.spawnPowerupGlow(p.x, p.y);
                Enemies.removePowerup(pi);
            }
        }

        // Ensure damageNumbers are cleaned up in update
        for (var di = damageNumbers.length - 1; di >= 0; di--) {
            var dn = damageNumbers[di];
            if (Date.now() - dn.startTime >= CONFIG.GAMEPLAY.damageNumberDuration) {
                returnDamageNumber(dn, di);
            }
        }

        // === LEVEL PROGRESSION ===
        var currentLevel = Enemies.getCurrentLevel();
        if (enemiesKilledThisLevel >= enemiesForNextWave && !Enemies.isBossActive()) {
            var newLevel = currentLevel + 1;
            Enemies.setLevel(newLevel);
            enemiesKilledThisLevel = 0;
            enemiesForNextWave = 5 + newLevel * 2;

            // Upgrade tier every 3 levels
            var newTier = Math.min(4, 1 + Math.floor(newLevel / CONFIG.GAMEPLAY.upgradeEvery));
            if (newTier > Player.getTier()) {
                Player.setUpgradeTier(newTier);
            }
        }
    }

    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = CONFIG.COLORS.bg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        if (state === 'menu') {
            Background.update(0.016);
            Background.draw(ctx);
            UI.startScreen(ctx, canvas.width, canvas.height);
            return;
        }

        var shake = UI.getScreenShake();
        ctx.save();
        ctx.translate(shake.x, shake.y);

        // Screen flash
        if (screenFlashAlpha > 0) {
            ctx.save();
            ctx.globalAlpha = screenFlashAlpha;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(-10, -10, canvas.width + 20, canvas.height + 20);
            ctx.restore();
            screenFlashAlpha *= 0.85;
            if (screenFlashAlpha < 0.01) screenFlashAlpha = 0;
        }

        Background.draw(ctx);
        ParticleSystem.draw(ctx);
        Enemies.drawEnemies(ctx);
        Enemies.drawBossWarning(ctx);

        var boss = Enemies.getBoss();
        if (boss) {
            UI.drawBossHealthBar(ctx, boss, canvas.width);
        }

        Player.draw(ctx);
        Player.drawBullets(ctx);
        UI.drawDamageNumbers(ctx, damageNumbers);

        ctx.restore();

        // HUD (no screen shake)
        var currentLevel = Enemies.getCurrentLevel();
        UI.drawHUD(ctx, canvas.width, canvas.height, score, currentLevel, combo,
            Player.getHealth(), Player.getMaxHealth(), Player.getTier());

        if (Player.isUnleashActive()) {
            UI.drawUnleashHUD(ctx, canvas.width, canvas.height, Player.getUnleashRemaining());
        }

        if (state === 'gameover') {
            ctx.save();
            ctx.globalAlpha = 0.5;
            ctx.fillStyle = '#0D1117';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.restore();
            UI.gameOverScreen(ctx, canvas.width, canvas.height,
                score, currentLevel, Enemies.getTotalKills());
        }

        if (state === 'paused') {
            UI.pausedScreen(ctx, canvas.width, canvas.height);
        }
    }

    window.addEventListener('DOMContentLoaded', init);
})();
