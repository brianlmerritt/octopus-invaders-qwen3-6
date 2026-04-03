/**
 * audio.js - Web Audio API procedural sound generation
 * All sounds are synthesized at runtime. No external audio files.
 * Provides: laser, explosion, hit, powerup, unleash, boss alarm, ambient hum
 */

var AudioSystem = (function() {
    var ctx = null;
    var ambientNode = null;
    var unleashNode = null;
    var masterGain = null;

    function init() {
        if (ctx) return;
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        masterGain = ctx.createGain();
        masterGain.gain.value = CONFIG.AUDIO.masterVolume;
        masterGain.connect(ctx.destination);
    }

    function resumeIfNeeded() {
        if (ctx && ctx.state === 'suspended') {
            ctx.resume();
        }
    }

    // Short laser pew
    function playLaser() {
        if (!ctx) return;
        resumeIfNeeded();
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + CONFIG.AUDIO.laserDuration);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + CONFIG.AUDIO.laserDuration);
        osc.connect(gain);
        gain.connect(masterGain);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + CONFIG.AUDIO.laserDuration);
    }

    // Explosion: noise burst + low rumble
    function playExplosion(size) {
        if (!ctx) return;
        resumeIfNeeded();
        var vol = CONFIG.AUDIO.explosionBaseVolume * Math.min(size / 50, 1.5);
        // Noise burst
        var bufferSize = ctx.sampleRate * 0.3;
        var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.15));
        }
        var src = ctx.createBufferSource();
        src.buffer = buffer;
        var noiseGain = ctx.createGain();
        noiseGain.gain.setValueAtTime(vol, ctx.currentTime);
        noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        var filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(size > 100 ? 200 : 800, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.3);
        src.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(masterGain);
        src.start(ctx.currentTime);
        // Low rumble
        var osc = ctx.createOscillator();
        var rGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(size > 100 ? 40 : 80, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(20, ctx.currentTime + 0.4);
        rGain.gain.setValueAtTime(vol * 0.5, ctx.currentTime);
        rGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.connect(rGain);
        rGain.connect(masterGain);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.4);
    }

    // Short hit noise
    function playHit() {
        if (!ctx) return;
        resumeIfNeeded();
        var bufferSize = ctx.sampleRate * 0.05;
        var buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        var data = buffer.getChannelData(0);
        for (var i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
        }
        var src = ctx.createBufferSource();
        src.buffer = buffer;
        var gain = ctx.createGain();
        gain.gain.setValueAtTime(CONFIG.AUDIO.hitVolume, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        src.connect(gain);
        gain.connect(masterGain);
        src.start(ctx.currentTime);
    }

    // Powerup collect chime (ascending tones)
    function playPowerup() {
        if (!ctx) return;
        resumeIfNeeded();
        var freqs = [523, 659, 784, 1047];
        for (var i = 0; i < freqs.length; i++) {
            (function(freq, delay) {
                var osc = ctx.createOscillator();
                var gain = ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
                gain.gain.setValueAtTime(0, ctx.currentTime + delay);
                gain.gain.linearRampToValueAtTime(CONFIG.AUDIO.powerupVolume, ctx.currentTime + delay + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + 0.15);
                osc.connect(gain);
                gain.connect(masterGain);
                osc.start(ctx.currentTime + delay);
                osc.stop(ctx.currentTime + delay + 0.15);
            })(freqs[i], i * 0.07);
        }
    }

    // Start unleash mode bass drone
    function startUnleashDrone() {
        if (!ctx) return;
        resumeIfNeeded();
        stopUnleashDrone();
        unleashNode = {};
        unleashNode.osc1 = ctx.createOscillator();
        unleashNode.osc2 = ctx.createOscillator();
        unleashNode.gain = ctx.createGain();
        unleashNode.osc1.type = 'sawtooth';
        unleashNode.osc1.frequency.setValueAtTime(55, ctx.currentTime);
        unleashNode.osc2.type = 'square';
        unleashNode.osc2.frequency.setValueAtTime(55.5, ctx.currentTime);
        unleashNode.gain.gain.setValueAtTime(CONFIG.AUDIO.unleasheVolume, ctx.currentTime);
        unleashNode.osc1.connect(unleashNode.gain);
        unleashNode.osc2.connect(unleashNode.gain);
        unleashNode.gain.connect(masterGain);
        unleashNode.osc1.start(ctx.currentTime);
        unleashNode.osc2.start(ctx.currentTime);
    }

    function stopUnleashDrone() {
        if (unleashNode) {
            try {
                unleashNode.osc1.stop(ctx.currentTime + 0.1);
                unleashNode.osc2.stop(ctx.currentTime + 0.1);
            } catch(e) {}
            unleashNode.gain.gain.setValueAtTime(0, ctx.currentTime);
            unleashNode = null;
        }
    }

    // Boss warning alarm
    function playBossAlarm() {
        if (!ctx) return;
        resumeIfNeeded();
        var count = 4;
        for (var i = 0; i < count; i++) {
            (function(i) {
                var osc = ctx.createOscillator();
                var gain = ctx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(200, ctx.currentTime + i * 0.3);
                gain.gain.setValueAtTime(CONFIG.AUDIO.bossAlarmVolume, ctx.currentTime + i * 0.3);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.3 + 0.15);
                osc.connect(gain);
                gain.connect(masterGain);
                osc.start(ctx.currentTime + i * 0.3);
                osc.stop(ctx.currentTime + i * 0.3 + 0.15);
            })(i);
        }
    }

    // Start ambient space hum (very subtle)
    function startAmbient() {
        if (!ctx) return;
        resumeIfNeeded();
        stopAmbient();
        ambientNode = {};
        ambientNode.osc = ctx.createOscillator();
        var gain = ctx.createGain();
        ambientNode.osc.type = 'sine';
        ambientNode.osc.frequency.setValueAtTime(CONFIG.AUDIO.ambientHumFreq, ctx.currentTime);
        // Add subtle second voice
        ambientNode.osc2 = ctx.createOscillator();
        ambientNode.osc2.type = 'sine';
        ambientNode.osc2.frequency.setValueAtTime(CONFIG.AUDIO.ambientHumFreq * 1.01, ctx.currentTime);
        gain.gain.value = CONFIG.AUDIO.ambientVolume;
        ambientNode.osc.connect(gain);
        ambientNode.osc2.connect(gain);
        gain.connect(masterGain);
        ambientNode.gain = gain;
        ambientNode.osc.start(ctx.currentTime);
        ambientNode.osc2.start(ctx.currentTime);
    }

    function stopAmbient() {
        if (ambientNode) {
            try {
                ambientNode.osc.stop();
                ambientNode.osc2.stop();
            } catch(e) {}
            ambientNode = null;
        }
    }

    return {
        init: init,
        playLaser: playLaser,
        playExplosion: playExplosion,
        playHit: playHit,
        playPowerup: playPowerup,
        startUnleashDrone: startUnleashDrone,
        stopUnleashDrone: stopUnleashDrone,
        playBossAlarm: playBossAlarm,
        startAmbient: startAmbient,
        stopAmbient: stopAmbient
    };
})();
