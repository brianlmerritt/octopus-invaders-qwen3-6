/**
 * ui.js - HUD, start screen, game over screen, pause screen
 * HUD layout: score (top-left y=40), level (top-center y=40), combo (top-right y=40)
 * Health bar at bottom center. Monospace font, 20px.
 */

var UI = (function() {
    var fontSize = 20;
    var padding = 20;
    var screenShakeOffset = { x: 0, y: 0 };
    var screenShakeIntensity = 0;
    var screenShakeDecay = 0;
    var screenFlashAlpha = 0;
    var titlePulse = 0;

    function updateScreenShake(intensity, duration) {
        if (intensity > screenShakeIntensity) {
            screenShakeIntensity = intensity;
            screenShakeDecay = intensity / (duration / 16.67);
        }
    }

    function tickScreenShake() {
        if (screenShakeIntensity > 0.1) {
            screenShakeOffset.x = (Math.random() - 0.5) * screenShakeIntensity * 2;
            screenShakeOffset.y = (Math.random() - 0.5) * screenShakeIntensity * 2;
            screenShakeIntensity = Math.max(0, screenShakeIntensity - screenShakeDecay);
        } else {
            screenShakeOffset.x = 0;
            screenShakeOffset.y = 0;
            screenShakeIntensity = 0;
        }
    }

    function triggerScreenFlash() {
        screenFlashAlpha = 0.3;
    }

    function getScreenShake() {
        return screenShakeOffset;
    }

    function startScreen(ctx, width, height) {
        titlePulse += 0.05;
        var pulse = 0.7 + 0.3 * Math.sin(titlePulse);

        ctx.save();

        // Title
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.font = 'bold 56px monospace';
        ctx.globalAlpha = pulse;
        ctx.fillStyle = '#A855F7';
        ctx.shadowColor = '#A855F7';
        ctx.shadowBlur = 20;
        ctx.fillText('OCTOPUS INVADERS', width / 2, height * 0.2);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;

        // Subtitle
        ctx.font = '16px monospace';
        ctx.fillStyle = '#64748B';
        ctx.fillText('Neon Space Shooter', width / 2, height * 0.28);

        // Display all 4 octopus types as pixel art preview
        drawOctoPreview(ctx, '#FF6B9D', 100, height * 0.38, 36, 'small');
        drawOctoPreview(ctx, '#00D4FF', 220, height * 0.38, 48, 'medium');
        drawOctoPreview(ctx, '#00FFFF', 340, height * 0.38, 20, 'baby');
        drawOctoPreview(ctx, '#A855F7', 460, height * 0.38, 60, 'boss');

        // Click to start
        ctx.font = '24px monospace';
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(titlePulse * 1.5);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('[ CLICK TO START ]', width / 2, height * 0.58);
        ctx.globalAlpha = 1;

        // Controls
        ctx.font = '14px monospace';
        ctx.fillStyle = '#94A3B8';
        ctx.fillText('Mouse: Move Ship  |  Click: Fire  |  ESC: Pause', width / 2, height * 0.68);
        ctx.fillText('Kill bosses to power up Unleash Mode!', width / 2, height * 0.72);

        ctx.restore();
    }

    function drawOctoPreview(ctx, color, x, y, size, type) {
        var grid;
        if (type === 'small') {
            grid = [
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
        } else if (type === 'medium') {
            grid = [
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
        } else if (type === 'baby') {
            grid = [
                [0,0,1,1,1,1,0,0],
                [0,1,1,2,2,1,1,0],
                [1,1,1,1,1,1,1,1],
                [1,1,1,1,1,1,1,1],
                [1,0,1,0,0,1,0,1],
                [0,1,0,0,0,0,1,0],
                [0,0,1,0,0,1,0,0],
                [0,0,1,0,0,1,0,0]
            ];
        } else {
            grid = [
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
        }
        var cols = grid[0].length;
        var rows = grid.length;
        var cellW = size / cols;
        var cellH = size / rows;
        var startX = x - size / 2;
        var startY = y - size / 2;
        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < cols; c++) {
                if (grid[r][c] > 0) {
                    ctx.fillStyle = grid[r][c] === 2 ? '#FFFFFF' : color;
                    ctx.fillRect(
                        startX + c * cellW,
                        startY + r * cellH,
                        cellW + 1, cellH + 1
                    );
                }
            }
        }
        // Label
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.fillText(type.toUpperCase(), x, y + size / 2 + 14);
    }

    function gameOverScreen(ctx, width, height, finalScore, levelReached, enemiesKilled) {
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        ctx.font = 'bold 48px monospace';
        ctx.fillStyle = '#FF6B6B';
        ctx.shadowColor = '#FF6B6B';
        ctx.shadowBlur = 15;
        ctx.fillText('GAME OVER', width / 2, height * 0.22);
        ctx.shadowBlur = 0;

        ctx.font = '24px monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('Final Score: ' + finalScore, width / 2, height * 0.35);
        ctx.fillText('Level Reached: ' + levelReached, width / 2, height * 0.42);
        ctx.fillText('Enemies Killed: ' + enemiesKilled, width / 2, height * 0.49);

        ctx.font = '22px monospace';
        ctx.globalAlpha = 0.5 + 0.5 * Math.sin(Date.now() * 0.005);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('[ CLICK TO RESTART ]', width / 2, height * 0.62);

        ctx.restore();
    }

    function pausedScreen(ctx, width, height) {
        ctx.save();
        ctx.globalAlpha = 0.4;
        ctx.fillStyle = '#0D1117';
        ctx.fillRect(0, 0, width, height);
        ctx.globalAlpha = 1;
        ctx.font = 'bold 36px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('PAUSED', width / 2, height / 2);
        ctx.font = '18px monospace';
        ctx.fillText('Press ESC to continue', width / 2, height / 2 + 40);
        ctx.restore();
    }

    function drawHUD(ctx, width, height, score, level, combo, health, maxHealth, tier) {
        ctx.font = fontSize + 'px monospace';
        ctx.textBaseline = 'alphabetic';

        // Score - top left
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText('SCORE: ' + score, padding, 40);

        // Level - top center
        ctx.textAlign = 'center';
        ctx.fillStyle = '#FFD700';
        ctx.fillText('LEVEL ' + level, width / 2, 40);

        // Combo - top right
        ctx.textAlign = 'right';
        if (combo > 1) {
            ctx.fillStyle = '#FF6B9D';
            ctx.fillText('COMBO x' + combo, width - padding, 40);
        } else {
            ctx.fillStyle = '#64748B';
            ctx.fillText('COMBO', width - padding, 40);
        }

        // Upgrade tier indicator
        ctx.textAlign = 'left';
        ctx.font = '14px monospace';
        ctx.fillStyle = '#4ECDC4';
        ctx.fillText('TIER ' + tier, padding, 65);

        // Health bar - bottom center
        var barWidth = 200;
        var barHeight = 16;
        var barX = width / 2 - barWidth / 2;
        var barY = height - 30;
        var healthRatio = health / maxHealth;

        // Bar background
        ctx.fillStyle = 'rgba(30, 30, 30, 0.8)';
        ctx.fillRect(barX, barY, barWidth, barHeight);
        // Health fill
        var healthColor = healthRatio > 0.5 ? '#4ECDC4' : healthRatio > 0.25 ? '#F1C40F' : '#FF6B6B';
        ctx.fillStyle = healthColor;
        ctx.fillRect(barX, barY, barWidth * healthRatio, barHeight);
        // Bar border
        ctx.strokeStyle = '#FFFFFF33';
        ctx.lineWidth = 1;
        ctx.strokeRect(barX, barY, barWidth, barHeight);

        // Health text
        ctx.textAlign = 'center';
        ctx.font = '12px monospace';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(health + ' / ' + maxHealth, width / 2, barY - 6);
    }

    function drawDamageNumbers(ctx, damageNumbers) {
        for (var i = damageNumbers.length - 1; i >= 0; i--) {
            var dn = damageNumbers[i];
            var elapsed = Date.now() - dn.startTime;
            var progress = elapsed / CONFIG.GAMEPLAY.damageNumberDuration;
            if (progress >= 1) {
                damageNumbers.splice(i, 1);
                continue;
            }
            var alpha = 1 - progress;
            var rise = progress * CONFIG.GAMEPLAY.damageNumberRise;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = 'bold 16px monospace';
            ctx.fillStyle = dn.color || '#FFD700';
            ctx.textAlign = 'center';
            ctx.fillText(dn.text, dn.x, dn.y - rise);
            ctx.restore();
        }
    }

    function drawUnleashHUD(ctx, width, height, remaining) {
        if (remaining > 0) {
            ctx.font = 'bold 24px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#FFD700';
            var seconds = (remaining / 1000).toFixed(1);
            ctx.fillText('UNLEASH ACTIVE - ' + seconds + 's', width / 2, 70);
        }
    }

    function drawBossHealthBar(ctx, boss, width) {
        if (!boss) return;
        var barWidth = Math.min(400, width - 100);
        var barHeight = 12;
        var x = width / 2 - barWidth / 2;
        var y = 15;
        var ratio = boss.health / boss.maxHealth;

        // Label
        ctx.font = '14px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = CONFIG.COLORS.bossOcto;
        ctx.fillText('BOSS', width / 2, y - 3);

        // Background
        ctx.fillStyle = 'rgba(30, 30, 30, 0.8)';
        ctx.fillRect(x, y + 8, barWidth, barHeight);
        // Health
        var phaseColor = boss.phase === 1 ? CONFIG.COLORS.bossOcto : '#FF6B6B';
        ctx.fillStyle = phaseColor;
        ctx.fillRect(x, y + 8, barWidth * Math.max(0, ratio), barHeight);
        // Border
        ctx.strokeStyle = '#FFFFFF44';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y + 8, barWidth, barHeight);
    }

    return {
        updateScreenShake: updateScreenShake,
        triggerScreenFlash: triggerScreenFlash,
        getScreenShake: getScreenShake,
        startScreen: startScreen,
        gameOverScreen: gameOverScreen,
        pausedScreen: pausedScreen,
        drawHUD: drawHUD,
        drawDamageNumbers: drawDamageNumbers,
        drawUnleashHUD: drawUnleashHUD,
        drawBossHealthBar: drawBossHealthBar,
        tickScreenShake: tickScreenShake
    };
})();
