/**
 * background.js - 4-layer parallax scrolling background for vertical shooter
 * All layers scroll DOWNWARD (positive y). Mouse-reactive depth.
 * Layers: stars, nebula, planets, comets
 */

var Background = (function() {
    var stars = [];
    var nebula = [];
    var planets = [];
    var comets = [];
    var mouseX = 0;
    var mouseY = 0;

    function init() {
        mouseX = window.innerWidth / 2;
        mouseY = window.innerHeight / 2;
        // Stars: ~200 small dots in 3 depth layers
        for (var i = 0; i < 200; i++) {
            stars.push(createStar(i % 3));
        }
        // Nebula: transparent cloud shapes
        for (var i = 0; i < 6; i++) {
            nebula.push(createNebula());
        }
        // Planets: mix of far and near
        for (var i = 0; i < 5; i++) {
            planets.push(createPlanet(false));
        }
        for (var i = 0; i < 3; i++) {
            planets.push(createPlanet(true));
        }
        // Comets: occasional
        for (var i = 0; i < 2; i++) {
            comets.push(createComet());
        }
    }

    function createStar(depth) {
        var speed, size, color;
        if (depth === 0) { speed = 0.3; size = 1; color = CONFIG.COLORS.starFar; }
        else if (depth === 1) { speed = 0.6; size = 1.5; color = CONFIG.COLORS.starMid; }
        else { speed = 1.0; size = 2; color = CONFIG.COLORS.starNear; }
        return {
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            speed: speed,
            size: size,
            color: color,
            depth: depth
        };
    }

    function createNebula() {
        var colors = [
            'rgba(139, 92, 246, 0.03)',   // purple
            'rgba(59, 130, 246, 0.03)',   // blue
            'rgba(236, 72, 153, 0.03)',   // pink
            'rgba(16, 185, 129, 0.03)'    // green
        ];
        return {
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            size: 100 + Math.random() * 200,
            speed: 0.15 + Math.random() * 0.1,
            color: colors[Math.floor(Math.random() * colors.length)]
        };
    }

    function createPlanet(near) {
        var size, speed, opacity, hue;
        if (near) {
            size = 60 + Math.random() * 40;
            speed = 0.5 + Math.random() * 0.3;
            opacity = 0.7 + Math.random() * 0.3;
        } else {
            size = 20 + Math.random() * 20;
            speed = 0.1 + Math.random() * 0.1;
            opacity = 0.3 + Math.random() * 0.2;
        }
        hue = Math.floor(Math.random() * 360);
        return {
            x: 50 + Math.random() * (window.innerWidth - 100),
            y: Math.random() * window.innerHeight - 100,
            size: size,
            speed: speed,
            opacity: opacity,
            color: 'hsla(' + hue + ', 60%, 50%, ' + opacity + ')',
            hue: hue,
            rings: Math.random() > 0.6,
            near: near
        };
    }

    function createComet() {
        return {
            active: false,
            x: 0, y: 0,
            vx: 0, vy: 0,
            length: 0,
            timer: Math.random() * 500
        };
    }

    function resetComet(c) {
        c.active = true;
        c.x = Math.random() * window.innerWidth;
        c.y = -20;
        var angle = 0.3 + Math.random() * 0.4; // diagonal downward
        c.vx = Math.cos(angle) * (Math.random() > 0.5 ? 1 : -1);
        c.vy = 2 + Math.random() * 2;
        c.length = 30 + Math.random() * 50;
        c.timer = 0;
    }

    function update(dt) {
        // Mouse parallax offsets
        var parallaxX = (mouseX - window.innerWidth / 2) / window.innerWidth;
        for (var i = 0; i < stars.length; i++) {
            var s = stars[i];
            s.y += s.speed * (dt * 60);
            s.x += parallaxX * s.speed * 0.3;
            if (s.y > window.innerHeight + 5) {
                s.y = -5;
                s.x = Math.random() * window.innerWidth;
            }
            if (s.x < -5) s.x = window.innerWidth + 5;
            if (s.x > window.innerWidth + 5) s.x = -5;
        }
        for (var j = 0; j < nebula.length; j++) {
            var n = nebula[j];
            n.y += n.speed * (dt * 60);
            n.x += parallaxX * 0.2;
            if (n.y > window.innerHeight + n.size) {
                n.y = -n.size;
                n.x = Math.random() * window.innerWidth;
            }
        }
        for (var k = 0; k < planets.length; k++) {
            var p = planets[k];
            p.y += p.speed * (dt * 60);
            p.x += parallaxX * (p.near ? 0.4 : 0.1);
            if (p.y > window.innerHeight + p.size + 50) {
                p.y = -p.size - 50;
                p.x = 50 + Math.random() * (window.innerWidth - 100);
            }
        }
        for (var m = 0; m < comets.length; m++) {
            var c = comets[m];
            if (!c.active) {
                c.timer -= (dt * 60);
                if (c.timer <= 0) {
                    resetComet(c);
                }
            } else {
                c.x += c.vx;
                c.y += c.vy;
                if (c.y > window.innerHeight + 100 || c.x < -100 || c.x > window.innerWidth + 100) {
                    c.active = false;
                    c.timer = 200 + Math.random() * 400;
                }
            }
        }
    }

    function draw(ctx) {
        // Stars
        for (var i = 0; i < stars.length; i++) {
            var s = stars[i];
            ctx.fillStyle = s.color;
            ctx.fillRect(s.x, s.y, s.size, s.size);
        }
        // Nebula
        for (var j = 0; j < nebula.length; j++) {
            var n = nebula[j];
            ctx.fillStyle = n.color;
            ctx.beginPath();
            ctx.ellipse(n.x, n.y, n.size, n.size * 0.6, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // Planets
        for (var k = 0; k < planets.length; k++) {
            var p = planets[k];
            ctx.save();
            ctx.globalAlpha = p.opacity;
            // Planet body
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
            // Planet rings
            if (p.rings) {
                ctx.strokeStyle = p.color;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(p.x, p.y, p.size * 1.5, p.size * 0.3, 0.3, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }
        // Comets
        for (var m = 0; m < comets.length; m++) {
            var c = comets[m];
            if (c.active) {
                var angle = Math.atan2(c.vy, c.vx);
                ctx.save();
                ctx.globalAlpha = 0.7;
                ctx.strokeStyle = '#FFFFFF';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(c.x, c.y);
                ctx.lineTo(
                    c.x - Math.cos(angle) * c.length,
                    c.y - Math.sin(angle) * c.length
                );
                ctx.stroke();
                // Head
                ctx.fillStyle = '#FFFFFF';
                ctx.fillRect(c.x - 2, c.y - 2, 4, 4);
                ctx.restore();
            }
        }
    }

    function setMouse(x, y) {
        mouseX = x;
        mouseY = y;
    }

    return {
        init: init,
        update: update,
        draw: draw,
        setMouse: setMouse
    };
})();
