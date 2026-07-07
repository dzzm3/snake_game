const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const scoreBox = document.getElementById('scoreBox');
const killsEl = document.getElementById('kills');
const killBox = document.getElementById('killBox');
const comboEl = document.getElementById('combo');
const comboBox = document.getElementById('comboBox');
const highScoreEl = document.getElementById('highScore');
const highBox = document.getElementById('highBox');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const menuBtn = document.getElementById('menuBtn');
const menuPanel = document.getElementById('menuPanel');
const killFeed = document.getElementById('killFeed');
const container = document.querySelector('.container');

// 游戏配置
const GRID_SIZE = 21;
const TILE_COUNT = canvas.width / GRID_SIZE;
const FOOD_COUNT = 5;

// 难度设置
const DIFFICULTY = {
    easy:   { aiCount: 1, speed: 150, name: '简单' },
    normal: { aiCount: 2, speed: 120, name: '普通' },
    hard:   { aiCount: 4, speed: 85,  name: '困难' },
};
let currentDifficulty = 'normal';

// 游戏状态
let snakes = [];
let foods = [];
let playerIndex = 0;
let score = 0;
let kills = 0;
let comboCount = 0;
let comboTimer = 0;
let highScore = 0;
let gameRunning = false;
let gamePaused = false;
let gameLoop = null;
let speed = 120;
let lastUpdateTime = 0;
let inputQueue = [];
let aiUpdateCounter = 0;
let shakeAmount = 0;
let winTriggered = false;
let screenFlash = 0; // 屏幕闪光效果
let flashColor = '#fff';

// 浮动文字
let floatingTexts = [];

// 粒子系统
let particles = [];
let stars = [];
const STAR_COUNT = 120;

// 拖尾光晕系统
let trails = [];
const MAX_TRAILS = 200;

// 背景矩阵雨效果
let matrixDrops = [];
const MATRIX_COLS = Math.floor(canvas.width / GRID_SIZE);

// 蛇颜色
const SNAKE_COLORS = [
    { head: '#00ff88', body: [145, 100, 55], glow: '#00ff88', trail: 'rgba(0,255,136,0.3)', name: '你' },
    { head: '#ff4466', body: [0, 90, 55], glow: '#ff4466', trail: 'rgba(255,68,102,0.3)', name: '红蛇' },
    { head: '#44aaff', body: [210, 90, 55], glow: '#44aaff', trail: 'rgba(68,170,255,0.3)', name: '蓝蛇' },
    { head: '#ffaa00', body: [38, 95, 52], glow: '#ffaa00', trail: 'rgba(255,170,0,0.3)', name: '橙蛇' },
    { head: '#cc44ff', body: [280, 80, 55], glow: '#cc44ff', trail: 'rgba(204,68,255,0.3)', name: '紫蛇' },
    { head: '#ff66cc', body: [330, 80, 58], glow: '#ff66cc', trail: 'rgba(255,102,204,0.3)', name: '粉蛇' },
];

const FOOD_TYPES = [
    { color: '#ff4466', glow: '#ff4466', points: 10, shape: 'circle' },
    { color: '#ffaa00', glow: '#ffaa00', points: 10, shape: 'diamond' },
    { color: '#44ddff', glow: '#44ddff', points: 10, shape: 'hexagon' },
    { color: '#ff66cc', glow: '#ff66cc', points: 15, shape: 'star' },
    { color: '#ffdd44', glow: '#ffdd44', points: 20, rare: true, shape: 'star' },
];

// 音效系统
let audioCtx = null;
function getAudioCtx() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    return audioCtx;
}
function playBeep(freq, duration, type = 'square', vol = 0.08) {
    try {
        const ctx = getAudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(vol, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + duration);
    } catch (e) {}
}

// === 背景音乐系统 ===
let musicEnabled = true;
let musicPlaying = false;
let musicNodes = [];
const musicBtn = document.getElementById('musicBtn');

const NOTE = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23,
    G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46,
    G5: 783.99, A5: 880.00,
    C3: 130.81, G3: 196.00,
};

const melodyPattern = [
    { note: NOTE.E4, dur: 0.4 }, { note: NOTE.G4, dur: 0.3 }, { note: NOTE.A4, dur: 0.3 },
    { note: NOTE.B4, dur: 0.4 }, { note: NOTE.A4, dur: 0.2 }, { note: NOTE.G4, dur: 0.2 },
    { note: NOTE.E4, dur: 0.3 }, { note: NOTE.D4, dur: 0.3 }, { note: NOTE.E4, dur: 0.4 },
    { note: 0, dur: 0.2 },
    { note: NOTE.A4, dur: 0.4 }, { note: NOTE.G4, dur: 0.3 }, { note: NOTE.E4, dur: 0.3 },
    { note: NOTE.D4, dur: 0.4 }, { note: NOTE.C4, dur: 0.3 }, { note: NOTE.D4, dur: 0.3 },
    { note: NOTE.E4, dur: 0.3 }, { note: NOTE.G4, dur: 0.3 }, { note: NOTE.E4, dur: 0.4 },
    { note: 0, dur: 0.2 },
    { note: NOTE.E5, dur: 0.3 }, { note: NOTE.D5, dur: 0.3 }, { note: NOTE.C5, dur: 0.3 },
    { note: NOTE.B4, dur: 0.4 }, { note: NOTE.A4, dur: 0.2 }, { note: NOTE.G4, dur: 0.2 },
    { note: NOTE.E4, dur: 0.5 }, { note: 0, dur: 0.3 },
    { note: NOTE.C5, dur: 0.3 }, { note: NOTE.B4, dur: 0.3 }, { note: NOTE.A4, dur: 0.3 },
    { note: NOTE.G4, dur: 0.4 }, { note: NOTE.E4, dur: 0.3 }, { note: NOTE.G4, dur: 0.3 },
    { note: NOTE.A4, dur: 0.5 }, { note: 0, dur: 0.3 },
];

const bassPattern = [
    { note: NOTE.C3, dur: 1.6 }, { note: NOTE.G3, dur: 1.6 },
    { note: NOTE.C3, dur: 1.6 }, { note: NOTE.G3, dur: 1.6 },
];

let melodyIndex = 0, bassIndex = 0;
let musicInterval = null, bassInterval = null, musicGainNode = null;

function stopMusic() {
    musicPlaying = false;
    if (musicInterval) { clearInterval(musicInterval); musicInterval = null; }
    if (bassInterval) { clearInterval(bassInterval); bassInterval = null; }
    musicNodes.forEach(n => { try { n.stop(); } catch(e) {} });
    musicNodes = [];
}

function playMusicNote(freq, duration, vol, type = 'sine', delay = 0) {
    if (!musicEnabled || !musicPlaying) return;
    try {
        const ctx = getAudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        osc.type = type;
        osc.frequency.value = freq;
        filter.type = 'lowpass';
        filter.frequency.value = 1200;
        filter.Q.value = 2;
        const t = ctx.currentTime + delay;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(vol, t + 0.02);
        gain.gain.setValueAtTime(vol, t + duration * 0.7);
        gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(musicGainNode || ctx.destination);
        osc.start(t);
        osc.stop(t + duration + 0.05);
        musicNodes.push(osc);
    } catch(e) {}
}

function playMelodyStep() {
    if (!musicPlaying || !musicEnabled) return;
    const step = melodyPattern[melodyIndex % melodyPattern.length];
    melodyIndex++;
    if (step.note > 0) {
        playMusicNote(step.note, step.dur, 0.04, 'triangle');
        playMusicNote(step.note * 2, step.dur * 0.5, 0.015, 'sine');
    }
}

function playBassStep() {
    if (!musicPlaying || !musicEnabled) return;
    const step = bassPattern[bassIndex % bassPattern.length];
    bassIndex++;
    playMusicNote(step.note, step.dur, 0.06, 'sine');
    playMusicNote(step.note * 1.5, step.dur * 0.3, 0.025, 'triangle');
}

function startMusic() {
    if (musicPlaying) return;
    stopMusic();
    musicPlaying = true;
    melodyIndex = 0; bassIndex = 0; musicNodes = [];
    const ctx = getAudioCtx();
    musicGainNode = ctx.createGain();
    musicGainNode.gain.value = 0.8;
    musicGainNode.connect(ctx.destination);
    const padOsc = ctx.createOscillator();
    const padGain = ctx.createGain();
    padOsc.type = 'sine';
    padOsc.frequency.value = 65.41;
    padGain.gain.value = 0.03;
    padOsc.connect(padGain);
    padGain.connect(musicGainNode);
    padOsc.start();
    musicNodes.push(padOsc);
    playMelodyStep();
    musicInterval = setInterval(playMelodyStep, 380);
    bassInterval = setInterval(playBassStep, 1600);
    playBassStep();
}

function toggleMusic() {
    musicEnabled = !musicEnabled;
    if (musicEnabled) {
        musicBtn.textContent = '🎵';
        musicBtn.style.opacity = '1';
        if (gameRunning && !gamePaused) startMusic();
    } else {
        musicBtn.textContent = '🔇';
        musicBtn.style.opacity = '0.5';
        stopMusic();
    }
}
musicBtn.addEventListener('click', toggleMusic);

// 初始化星空
function initStars() {
    stars = [];
    for (let i = 0; i < STAR_COUNT; i++) {
        stars.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            r: Math.random() * 1.8 + 0.3,
            twinkle: Math.random() * Math.PI * 2,
            speed: Math.random() * 0.03 + 0.005,
            hue: Math.random() < 0.2 ? (Math.random() < 0.5 ? 140 : 210) : 0,
        });
    }
}

// 初始化矩阵雨
function initMatrixDrops() {
    matrixDrops = [];
    for (let i = 0; i < MATRIX_COLS; i++) {
        matrixDrops.push({
            x: i * GRID_SIZE + GRID_SIZE / 2,
            y: Math.random() * canvas.height,
            speed: Math.random() * 0.3 + 0.1,
            length: Math.floor(Math.random() * 5 + 2),
            alpha: Math.random() * 0.03 + 0.01,
        });
    }
}

initStars();
initMatrixDrops();

highScore = localStorage.getItem('snakeBattleHighScore') || 0;
highScoreEl.textContent = highScore;

// 难度选择
document.querySelectorAll('.diff-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        currentDifficulty = btn.dataset.diff;
    });
});
document.querySelector('.diff-btn[data-diff="normal"]').classList.add('selected');

function isOccupied(x, y, excludeSnakeIdx = -1) {
    for (let s = 0; s < snakes.length; s++) {
        if (s === excludeSnakeIdx) continue;
        if (!snakes[s].alive) continue;
        if (snakes[s].body.some(seg => seg.x === x && seg.y === y)) return true;
    }
    return false;
}

function initAllSnakes() {
    snakes = [];
    const diff = DIFFICULTY[currentDifficulty];
    const totalSnakes = diff.aiCount + 1;

    const starts = [
        { body: [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }], dir: { x: 1, y: 0 } },
        { body: [{ x: 14, y: 5 }, { x: 15, y: 5 }, { x: 16, y: 5 }], dir: { x: -1, y: 0 } },
        { body: [{ x: 5, y: 14 }, { x: 4, y: 14 }, { x: 3, y: 14 }], dir: { x: 1, y: 0 } },
        { body: [{ x: 14, y: 14 }, { x: 15, y: 14 }, { x: 16, y: 14 }], dir: { x: -1, y: 0 } },
        { body: [{ x: 9, y: 3 }, { x: 10, y: 3 }, { x: 11, y: 3 }], dir: { x: -1, y: 0 } },
    ];

    for (let i = 0; i < totalSnakes; i++) {
        const colorScheme = SNAKE_COLORS[i % SNAKE_COLORS.length];
        snakes.push({
            body: starts[i].body.map(s => ({ ...s })),
            dir: { ...starts[i].dir },
            color: colorScheme,
            alive: true,
            isPlayer: i === 0,
            growCounter: 0,
            name: i === 0 ? '你' : colorScheme.name,
        });
    }
    playerIndex = 0;
}

function generateFood() {
    let newFood;
    let attempts = 0;
    do {
        newFood = { x: Math.floor(Math.random() * TILE_COUNT), y: Math.floor(Math.random() * TILE_COUNT) };
        attempts++;
    } while (isOccupied(newFood.x, newFood.y) && attempts < 200);

    const typeIndex = Math.random() < 0.08 ? 4 : Math.floor(Math.random() * 4);
    return { ...newFood, type: typeIndex, glow: 0, rotation: Math.random() * Math.PI * 2 };
}

function initAllFoods() {
    foods = [];
    for (let i = 0; i < FOOD_COUNT; i++) foods.push(generateFood());
}

function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
        const spd = Math.random() * 4 + 2;
        particles.push({
            x: x + GRID_SIZE / 2, y: y + GRID_SIZE / 2,
            vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd,
            life: 1, decay: Math.random() * 0.03 + 0.02,
            size: Math.random() * 3 + 2, color: color,
        });
    }
}

// 拖尾光晕
function addTrail(x, y, color, size) {
    trails.push({
        x: x + GRID_SIZE / 2, y: y + GRID_SIZE / 2,
        color: color, size: size, life: 1, decay: 0.04,
    });
}

// 浮动文字
function addFloatingText(x, y, text, color = '#fff') {
    floatingTexts.push({ x, y, text, color, life: 1, vy: -2 });
}

// 击杀信息流
function addKillFeed(killerName, victimName) {
    const msg = document.createElement('div');
    msg.className = 'kill-msg';
    msg.innerHTML = `<span class="killer">${killerName}</span> 消灭了 <span class="victim">${victimName}</span>`;
    killFeed.appendChild(msg);
    setTimeout(() => { if (msg.parentNode) msg.remove(); }, 3000);
}

// 屏幕震动
function triggerShake(intensity = 8) {
    shakeAmount = intensity;
}

// 屏幕闪光
function triggerFlash(color = '#fff', duration = 0.15) {
    screenFlash = duration;
    flashColor = color;
}

// AI决策
function aiDecide(snakeIdx) {
    const s = snakes[snakeIdx];
    if (!s.alive) return;
    const head = s.body[0];

    let bestFood = null, bestDist = Infinity;
    for (const f of foods) {
        const dist = Math.abs(f.x - head.x) + Math.abs(f.y - head.y);
        if (dist < bestDist) { bestDist = dist; bestFood = f; }
    }
    if (!bestFood) return;

    const dirs = [{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }];

    dirs.sort((a, b) => {
        const nxA = (head.x + a.x + TILE_COUNT) % TILE_COUNT;
        const nyA = (head.y + a.y + TILE_COUNT) % TILE_COUNT;
        const nxB = (head.x + b.x + TILE_COUNT) % TILE_COUNT;
        const nyB = (head.y + b.y + TILE_COUNT) % TILE_COUNT;
        return (Math.abs(bestFood.x - nxA) + Math.abs(bestFood.y - nyA)) -
               (Math.abs(bestFood.x - nxB) + Math.abs(bestFood.y - nyB));
    });

    const reverseDir = { x: -s.dir.x, y: -s.dir.y };
    for (const d of dirs) {
        if (d.x === reverseDir.x && d.y === reverseDir.y) continue;
        let nx = head.x + d.x, ny = head.y + d.y;
        if (nx < 0) nx = TILE_COUNT - 1;
        if (nx >= TILE_COUNT) nx = 0;
        if (ny < 0) ny = TILE_COUNT - 1;
        if (ny >= TILE_COUNT) ny = 0;
        let safe = true;
        for (let si = 0; si < snakes.length; si++) {
            if (!snakes[si].alive) continue;
            const checkBody = si === snakeIdx ? snakes[si].body.slice(0, -1) : snakes[si].body;
            if (checkBody.some(seg => seg.x === nx && seg.y === ny)) { safe = false; break; }
        }
        if (safe) { s.dir = d; return; }
    }
    const safeDirs = dirs.filter(d => !(d.x === reverseDir.x && d.y === reverseDir.y));
    if (safeDirs.length > 0) s.dir = safeDirs[Math.floor(Math.random() * safeDirs.length)];
}

function findKiller(victimHead) {
    for (let si = 0; si < snakes.length; si++) {
        if (!snakes[si].alive) continue;
        if (snakes[si].body[0].x === victimHead.x && snakes[si].body[0].y === victimHead.y) return si;
        if (snakes[si].body.some((seg, idx) => idx > 0 && seg.x === victimHead.x && seg.y === victimHead.y)) return si;
    }
    return -1;
}

function updateSnake(snakeIdx) {
    const s = snakes[snakeIdx];
    if (!s.alive) return;

    // 添加拖尾（每个身体段）
    s.body.forEach(seg => {
        if (Math.random() < 0.4) {
            addTrail(seg.x * GRID_SIZE, seg.y * GRID_SIZE, s.color.trail, 3);
        }
    });

    const head = { ...s.body[0] };
    head.x += s.dir.x;
    head.y += s.dir.y;

    if (head.x < 0) head.x = TILE_COUNT - 1;
    if (head.x >= TILE_COUNT) head.x = 0;
    if (head.y < 0) head.y = TILE_COUNT - 1;
    if (head.y >= TILE_COUNT) head.y = 0;

    let collided = false;
    for (let si = 0; si < snakes.length; si++) {
        if (!snakes[si].alive) continue;
        const checkBody = si === snakeIdx ? snakes[si].body.slice(0, -1) : snakes[si].body;
        if (checkBody.some(seg => seg.x === head.x && seg.y === head.y)) { collided = true; break; }
    }

    if (collided) {
        s.alive = false;
        const killerIdx = findKiller(head);
        spawnParticles(head.x * GRID_SIZE, head.y * GRID_SIZE, s.color.glow, 25);
        playBeep(150, 0.3, 'sawtooth', 0.06);

        if (killerIdx === playerIndex) {
            kills++;
            killsEl.textContent = kills;
            killBox.classList.remove('pop');
            void killBox.offsetWidth;
            killBox.classList.add('pop');
            comboCount++;
            comboEl.textContent = comboCount;
            comboBox.classList.remove('pop');
            void comboBox.offsetWidth;
            comboBox.classList.add('pop');
            const bonusPoints = comboCount * 30;
            score += bonusPoints;
            scoreEl.textContent = score;
            // 击杀奖励：身体增长（击杀蛇身长度的40%）
            const growAmount = Math.max(2, Math.floor(s.body.length * 0.4));
            snakes[playerIndex].growCounter = (snakes[playerIndex].growCounter || 0) + growAmount;
            addFloatingText(head.x * GRID_SIZE, head.y * GRID_SIZE - 12, `+${growAmount}节`, '#00ff88');
            addFloatingText(head.x * GRID_SIZE, head.y * GRID_SIZE, `+${bonusPoints}`, '#ffdd44');
            addKillFeed('你', s.color.name);
            playBeep(600, 0.15, 'square', 0.08);
            triggerShake(6 + comboCount * 2);
            triggerFlash('#ffdd44', 0.1 + comboCount * 0.02);
            if (comboCount >= 3) {
                const comboTexts = ['', '', '', '三连杀!', '四连杀!', '五杀!', '疯狂!', '无人能挡!', '神!'];
                const txt = comboTexts[Math.min(comboCount, comboTexts.length - 1)];
                addFloatingText(canvas.width / 2, canvas.height / 2, txt, '#ffdd44');
            }
        } else if (snakeIdx === playerIndex) {
            if (killerIdx >= 0 && snakes[killerIdx]) addKillFeed(snakes[killerIdx].color.name, '你');
            comboCount = 0; comboEl.textContent = '0';
            triggerShake(14);
            triggerFlash('#ff4466', 0.25);
            playBeep(80, 0.5, 'sawtooth', 0.1);
            gameOver();
            return;
        } else {
            if (killerIdx >= 0 && snakes[killerIdx]) addKillFeed(snakes[killerIdx].color.name, s.color.name);
            playBeep(300, 0.2, 'triangle', 0.05);
        }
        return;
    }

    s.body.unshift(head);

    let ate = false;
    for (let f = 0; f < foods.length; f++) {
        if (head.x === foods[f].x && head.y === foods[f].y) {
            const ft = FOOD_TYPES[foods[f].type];
            if (s.isPlayer) {
                score += ft.points;
                scoreEl.textContent = score;
                scoreBox.classList.remove('pop');
                void scoreBox.offsetWidth;
                scoreBox.classList.add('pop');
                if (ft.rare) {
                    addFloatingText(foods[f].x * GRID_SIZE, foods[f].y * GRID_SIZE, '+20 稀有!', '#ffdd44');
                    triggerFlash('#ffdd44', 0.08);
                }
                playBeep(440, 0.1, 'square', 0.06);
            }
            spawnParticles(foods[f].x * GRID_SIZE, foods[f].y * GRID_SIZE, ft.glow, 18);
            foods[f] = generateFood();
            s.growCounter = (s.growCounter || 0) + 1;
            ate = true;
            break;
        }
    }
    if (!ate) {
        if (s.growCounter > 0) {
            s.growCounter--;
        } else {
            s.body.pop();
        }
    }
}

// === 绘制系统 ===

// 矩阵雨背景
function drawMatrixRain() {
    for (const drop of matrixDrops) {
        drop.y += drop.speed;
        if (drop.y > canvas.height) {
            drop.y = -GRID_SIZE;
            drop.length = Math.floor(Math.random() * 5 + 2);
        }
        for (let i = 0; i < drop.length; i++) {
            const dy = drop.y - i * GRID_SIZE;
            if (dy < 0 || dy > canvas.height) continue;
            const alpha = (1 - i / drop.length) * drop.alpha * 0.3;
            ctx.fillStyle = `rgba(0, 255, 136, ${alpha})`;
            ctx.font = '9px monospace';
            ctx.textAlign = 'center';
            const chars = '01アイウエオカキクケコ';
            ctx.fillText(chars[Math.floor(Math.random() * chars.length)], drop.x, dy);
        }
    }
}

// 星空
function drawStars() {
    stars.forEach(star => {
        star.twinkle += star.speed;
        const alpha = (Math.sin(star.twinkle) + 1) * 0.35 + 0.1;
        const hueStr = star.hue > 0 ? `hsl(${star.hue}, 100%, 80%, ${alpha})` : `rgba(255, 255, 255, ${alpha})`;
        ctx.fillStyle = hueStr;
        ctx.shadowColor = hueStr;
        ctx.shadowBlur = star.r * 4;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
    });
}

// 拖尾光晕
function drawTrails() {
    for (let i = trails.length - 1; i >= 0; i--) {
        const t = trails[i];
        t.life -= t.decay;
        if (t.life <= 0) { trails.splice(i, 1); continue; }
        const r = parseInt(t.color.slice(5, 8), 10) || 0;
        const g = parseInt(t.color.slice(9, 12), 10) || 255;
        const b = parseInt(t.color.slice(13, 16), 10) || 136;
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${t.life * 0.25})`;
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, ${t.life * 0.5})`;
        ctx.shadowBlur = t.size * 3;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.size * t.life, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.shadowBlur = 0;
}

// 粒子
function drawParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy;
        p.life -= p.decay;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        const alpha = p.life;
        if (p.color.startsWith('#')) {
            const r = parseInt(p.color.slice(1, 3), 16);
            const g = parseInt(p.color.slice(3, 5), 16);
            const b = parseInt(p.color.slice(5, 7), 16);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        }
        ctx.shadowColor = ctx.fillStyle;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.shadowBlur = 0;
}

// 浮动文字
function drawFloatingTexts() {
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const t = floatingTexts[i];
        t.y += t.vy;
        t.life -= 0.015;
        if (t.life <= 0) { floatingTexts.splice(i, 1); continue; }
        if (t.color.startsWith('#')) {
            const r = parseInt(t.color.slice(1, 3), 16);
            const g = parseInt(t.color.slice(3, 5), 16);
            const b = parseInt(t.color.slice(5, 7), 16);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${t.life})`;
        }
        const fontSize = 16 + (1 - t.life) * 12;
        ctx.font = `bold ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
        ctx.textAlign = 'center';
        ctx.shadowColor = t.color;
        ctx.shadowBlur = 12;
        ctx.fillText(t.text, t.x, t.y);
        ctx.shadowBlur = 0;
        ctx.textAlign = 'start';
    }
}

function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
}

// 食物绘制 - 多种形状 + 旋转
function drawAllFoods() {
    const now = Date.now();
    for (const food of foods) {
        const ft = FOOD_TYPES[food.type];
        const pulse = Math.sin(now / 180 + food.glow) * 0.2 + 0.8;
        food.glow += 0.05;
        food.rotation = (food.rotation || 0) + 0.02;
        const cx = food.x * GRID_SIZE + GRID_SIZE / 2;
        const cy = food.y * GRID_SIZE + GRID_SIZE / 2;

        // 外层光晕（更大更亮）
        const outerGrad = ctx.createRadialGradient(cx, cy, GRID_SIZE * 0.05, cx, cy, GRID_SIZE * 0.9);
        outerGrad.addColorStop(0, ft.glow);
        outerGrad.addColorStop(0.4, 'rgba(0,0,0,0)');
        ctx.fillStyle = outerGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, GRID_SIZE * 0.9, 0, Math.PI * 2);
        ctx.fill();

        // 食物主体 - 根据形状绘制
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(food.rotation);
        const size = GRID_SIZE * 0.35 * pulse;

        ctx.fillStyle = ft.color;
        ctx.shadowColor = ft.glow;
        ctx.shadowBlur = 20;

        switch (ft.shape) {
            case 'diamond':
                ctx.beginPath();
                ctx.moveTo(0, -size);
                ctx.lineTo(size * 0.6, 0);
                ctx.lineTo(0, size);
                ctx.lineTo(-size * 0.6, 0);
                ctx.closePath();
                ctx.fill();
                break;
            case 'hexagon':
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const a = (Math.PI / 3) * i - Math.PI / 6;
                    const px = Math.cos(a) * size, py = Math.sin(a) * size;
                    if (i === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                break;
            case 'star':
                ctx.beginPath();
                for (let i = 0; i < 5; i++) {
                    const a = (Math.PI * 2 / 5) * i - Math.PI / 2;
                    const outerX = Math.cos(a) * size, outerY = Math.sin(a) * size;
                    const innerA = a + Math.PI / 5;
                    const innerX = Math.cos(innerA) * size * 0.4, innerY = Math.sin(innerA) * size * 0.4;
                    if (i === 0) ctx.moveTo(outerX, outerY);
                    else ctx.lineTo(outerX, outerY);
                    ctx.lineTo(innerX, innerY);
                }
                ctx.closePath();
                ctx.fill();
                break;
            default: // circle
                ctx.beginPath();
                ctx.arc(0, 0, size, 0, Math.PI * 2);
                ctx.fill();
        }

        ctx.shadowBlur = 0;
        ctx.restore();

        // 高光点
        ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
        ctx.beginPath();
        ctx.arc(cx - size * 0.25, cy - size * 0.25, size * 0.28, 0, Math.PI * 2);
        ctx.fill();

        // 稀有食物额外光环
        if (FOOD_TYPES[food.type].rare) {
            const ringCount = 2;
            for (let r = 0; r < ringCount; r++) {
                const ringR = size + 6 + r * 5;
                const ringAlpha = 0.3 - r * 0.1;
                ctx.strokeStyle = `rgba(255, 221, 68, ${ringAlpha})`;
                ctx.lineWidth = 1.5;
                ctx.shadowColor = ft.glow;
                ctx.shadowBlur = 12;
                ctx.setLineDash([4, 4]);
                ctx.lineDashOffset = -now / (40 + r * 10);
                ctx.beginPath();
                ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.shadowBlur = 0;
        }
        ctx.shadowBlur = 0;
    }
}

// 蛇身绘制 - 全新霓虹风格
function drawOneSnake(s) {
    if (!s.alive) return;
    const body = s.body;
    const dir = s.dir;
    const cs = s.color;
    const len = body.length;
    const now = Date.now();

    // 先画身体之间的连接光带
    if (len > 1) {
        ctx.strokeStyle = cs.trail.replace('0.3', '0.4');
        ctx.lineWidth = GRID_SIZE - 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = cs.glow;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        const first = body[0];
        ctx.moveTo(first.x * GRID_SIZE + GRID_SIZE / 2, first.y * GRID_SIZE + GRID_SIZE / 2);
        for (let i = 1; i < len; i++) {
            const seg = body[i];
            ctx.lineTo(seg.x * GRID_SIZE + GRID_SIZE / 2, seg.y * GRID_SIZE + GRID_SIZE / 2);
        }
        ctx.stroke();
        ctx.shadowBlur = 0;
    }

    // 再画每个节段
    body.forEach((segment, index) => {
        const x = segment.x * GRID_SIZE;
        const y = segment.y * GRID_SIZE;
        const pad = 1.5;
        const size = GRID_SIZE - pad * 2;

        if (index === 0) {
            // === 蛇头 ===
            // 脉冲光环
            const ringPulse = Math.sin(now / 200 + index) * 0.25 + 0.75;
            const ringGrad = ctx.createRadialGradient(
                x + GRID_SIZE / 2, y + GRID_SIZE / 2, size * 0.1,
                x + GRID_SIZE / 2, y + GRID_SIZE / 2, size * 1.0
            );
            ringGrad.addColorStop(0, cs.glow);
            ringGrad.addColorStop(0.5, 'rgba(0,0,0,0)');
            ctx.fillStyle = ringGrad;
            ctx.globalAlpha = ringPulse * 0.6;
            ctx.beginPath();
            ctx.arc(x + GRID_SIZE / 2, y + GRID_SIZE / 2, size * 1.0, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;

            // 头部主体渐变
            const headGrad = ctx.createLinearGradient(x, y, x + GRID_SIZE, y + GRID_SIZE);
            headGrad.addColorStop(0, cs.head);
            headGrad.addColorStop(0.6, cs.head);
            headGrad.addColorStop(1, '#fff');
            ctx.fillStyle = headGrad;
            ctx.shadowColor = cs.glow;
            ctx.shadowBlur = s.isPlayer ? 18 : 8;
            roundRect(x + pad, y + pad, size, size, 7);
            ctx.fill();
            ctx.shadowBlur = 0;

            // 内发光
            const innerGrad = ctx.createRadialGradient(
                x + GRID_SIZE / 2, y + GRID_SIZE / 2, size * 0.05,
                x + GRID_SIZE / 2, y + GRID_SIZE / 2, size * 0.5
            );
            innerGrad.addColorStop(0, 'rgba(255,255,255,0.3)');
            innerGrad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = innerGrad;
            roundRect(x + pad, y + pad, size, size, 7);
            ctx.fill();

            // 眼睛
            const eyeR = 3.2, eyePupilR = 1.7, eox = 6, eoy = 6;
            let ex1, ey1, ex2, ey2;
            if (dir.x === 1) {
                ex1 = x + GRID_SIZE - eox; ey1 = y + eoy;
                ex2 = x + GRID_SIZE - eox; ey2 = y + GRID_SIZE - eoy;
            } else if (dir.x === -1) {
                ex1 = x + eox; ey1 = y + eoy;
                ex2 = x + eox; ey2 = y + GRID_SIZE - eoy;
            } else if (dir.y === -1) {
                ex1 = x + eoy; ey1 = y + eox;
                ex2 = x + GRID_SIZE - eoy; ey2 = y + eox;
            } else {
                ex1 = x + eoy; ey1 = y + GRID_SIZE - eox;
                ex2 = x + GRID_SIZE - eoy; ey2 = y + GRID_SIZE - eox;
            }
            // 眼白
            ctx.fillStyle = '#fff';
            ctx.shadowColor = '#fff'; ctx.shadowBlur = 4;
            ctx.beginPath(); ctx.arc(ex1, ey1, eyeR, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(ex2, ey2, eyeR, 0, Math.PI * 2); ctx.fill();
            ctx.shadowBlur = 0;
            // 瞳孔
            ctx.fillStyle = '#0a0a0f';
            ctx.beginPath(); ctx.arc(ex1, ey1, eyePupilR, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(ex2, ey2, eyePupilR, 0, Math.PI * 2); ctx.fill();

            // AI名字标签
            if (!s.isPlayer) {
                ctx.fillStyle = 'rgba(0,0,0,0.7)';
                const tw = ctx.measureText(s.name).width + 6;
                roundRect(x + GRID_SIZE / 2 - tw / 2, y - 15, tw, 14, 5);
                ctx.fill();
                ctx.strokeStyle = cs.glow; ctx.lineWidth = 1;
                roundRect(x + GRID_SIZE / 2 - tw / 2, y - 15, tw, 14, 5);
                ctx.stroke();
                ctx.fillStyle = cs.glow;
                ctx.font = 'bold 9px "PingFang SC", "Microsoft YaHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(s.name, x + GRID_SIZE / 2, y - 4);
                ctx.textAlign = 'start';
            }

            // 玩家标记
            if (s.isPlayer) {
                // 双层脉冲光环
                const ringP1 = Math.sin(now / 250) * 0.3 + 0.7;
                const ringP2 = Math.sin(now / 300 + Math.PI) * 0.3 + 0.7;
                ctx.strokeStyle = `rgba(255, 255, 255, ${ringP1})`;
                ctx.lineWidth = 3;
                ctx.shadowColor = '#fff';
                ctx.shadowBlur = 12;
                roundRect(x - 3, y - 3, GRID_SIZE + 6, GRID_SIZE + 6, 10);
                ctx.stroke();
                ctx.strokeStyle = `rgba(0, 255, 136, ${ringP2})`;
                ctx.lineWidth = 1.5;
                ctx.shadowColor = '#00ff88';
                ctx.shadowBlur = 8;
                roundRect(x - 5, y - 5, GRID_SIZE + 10, GRID_SIZE + 10, 12);
                ctx.stroke();
                ctx.shadowBlur = 0;

                // 名字标签
                const tagY = y - 7, tagW = 28;
                ctx.fillStyle = 'rgba(0,0,0,0.85)';
                roundRect(x + GRID_SIZE / 2 - tagW / 2, tagY - 13, tagW, 18, 7);
                ctx.fill();
                ctx.strokeStyle = '#00ff88'; ctx.lineWidth = 1.5;
                roundRect(x + GRID_SIZE / 2 - tagW / 2, tagY - 13, tagW, 18, 7);
                ctx.stroke();
                ctx.fillStyle = '#00ff88';
                ctx.font = 'bold 13px "PingFang SC", "Microsoft YaHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText('你', x + GRID_SIZE / 2, tagY + 1);
                ctx.textAlign = 'start';
            }
        } else {
            // === 身体 ===
            const t = index / len;
            const [h, sat, light] = cs.body;
            const alpha = 1 - t * 0.5;

            // 主色块
            ctx.fillStyle = `hsla(${h}, ${sat}%, ${light - t * 25}%, ${alpha})`;
            ctx.shadowColor = cs.glow;
            ctx.shadowBlur = 5;
            roundRect(x + pad, y + pad, size, size, 5);
            ctx.fill();

            // 中心高光带
            if (index % 2 === 0) {
                ctx.fillStyle = `rgba(255, 255, 255, ${0.08 - t * 0.05})`;
                ctx.shadowBlur = 0;
                roundRect(x + pad + 2, y + pad + 2, size - 4, size - 4, 3);
                ctx.fill();
            }

            // 边缘发光线
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.1 - t * 0.08})`;
            ctx.lineWidth = 0.5;
            roundRect(x + pad, y + pad, size, size, 5);
            ctx.stroke();
        }
        ctx.shadowBlur = 0;
    });
}

// 网格（带扫描线效果）
function drawGrid() {
    const now = Date.now();
    // 水平扫描线
    const scanY = (now / 30) % canvas.height;
    const scanGrad = ctx.createLinearGradient(0, scanY - 40, 0, scanY + 40);
    scanGrad.addColorStop(0, 'rgba(0, 255, 136, 0)');
    scanGrad.addColorStop(0.5, 'rgba(0, 255, 136, 0.04)');
    scanGrad.addColorStop(1, 'rgba(0, 255, 136, 0)');
    ctx.fillStyle = scanGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 基础网格
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= TILE_COUNT; i++) {
        ctx.beginPath(); ctx.moveTo(i * GRID_SIZE, 0); ctx.lineTo(i * GRID_SIZE, canvas.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * GRID_SIZE); ctx.lineTo(canvas.width, i * GRID_SIZE); ctx.stroke();
    }
}

// 边框呼吸光晕
function drawBorderGlow() {
    const now = Date.now();
    // 外层光晕
    const outerGlow = Math.sin(now / 2000) * 0.15 + 0.3;
    ctx.strokeStyle = `rgba(0, 255, 136, ${outerGlow})`;
    ctx.lineWidth = 2;
    ctx.shadowColor = `rgba(0, 255, 136, ${outerGlow * 0.6})`;
    ctx.shadowBlur = 20;
    roundRect(1, 1, canvas.width - 2, canvas.height - 2, 0);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 内层角标装饰
    const cornerSize = 20;
    const cornerAlpha = Math.sin(now / 1500) * 0.15 + 0.35;
    ctx.strokeStyle = `rgba(0, 255, 136, ${cornerAlpha})`;
    ctx.lineWidth = 2;
    [
        [3, 3, 1, 1], [canvas.width - 3, 3, -1, 1],
        [3, canvas.height - 3, 1, -1], [canvas.width - 3, canvas.height - 3, -1, -1]
    ].forEach(([cx, cy, dx, dy]) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy + cornerSize * dy);
        ctx.lineTo(cx, cy);
        ctx.lineTo(cx + cornerSize * dx, cy);
        ctx.stroke();
    });
}

// 屏幕闪光覆盖
function drawScreenFlash() {
    if (screenFlash <= 0) return;
    const alpha = screenFlash * 0.5;
    ctx.fillStyle = flashColor.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
    if (flashColor.startsWith('#')) {
        const r = parseInt(flashColor.slice(1, 3), 16);
        const g = parseInt(flashColor.slice(3, 5), 16);
        const b = parseInt(flashColor.slice(5, 7), 16);
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    screenFlash -= 0.02;
}

// 剩余对手数
function aliveAICount() {
    let count = 0;
    for (let i = 0; i < snakes.length; i++) {
        if (!snakes[i].isPlayer && snakes[i].alive) count++;
    }
    return count;
}

// 主绘制
function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 背景渐变
    const bgGrad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 0, canvas.width / 2, canvas.height / 2, canvas.width * 0.8);
    bgGrad.addColorStop(0, '#0f0f24');
    bgGrad.addColorStop(1, '#060610');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawMatrixRain();
    drawStars();
    drawGrid();
    drawTrails();
    drawAllFoods();

    // 先AI后玩家
    for (let i = 0; i < snakes.length; i++) {
        if (!snakes[i].isPlayer) drawOneSnake(snakes[i]);
    }
    if (snakes[playerIndex]) drawOneSnake(snakes[playerIndex]);

    drawParticles();
    drawFloatingTexts();
    drawScreenFlash();
    drawBorderGlow();

    // 剩余对手数
    if (gameRunning && !gamePaused) {
        const remaining = aliveAICount();
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        ctx.font = '11px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(`剩余对手: ${remaining}`, canvas.width - 12, canvas.height - 8);
        ctx.textAlign = 'start';
    }

    if (gamePaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#fff';
        ctx.shadowColor = '#00ff88';
        ctx.shadowBlur = 15;
        ctx.font = '600 30px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('已暂停', canvas.width / 2, canvas.height / 2);
        ctx.shadowBlur = 0;
        ctx.textAlign = 'start';
    }
}

function allAIdead() {
    for (let i = 0; i < snakes.length; i++) {
        if (!snakes[i].isPlayer && snakes[i].alive) return false;
    }
    return true;
}

function showWin() {
    winTriggered = true;
    gameRunning = false;
    cancelAnimationFrame(gameLoop);
    gameLoop = null;
    stopMusic();

    score += 100;
    scoreEl.textContent = score;
    triggerFlash('#ffdd44', 0.2);
    addFloatingText(canvas.width / 2, canvas.height / 2 - 30, '胜利!', '#ffdd44');
    addFloatingText(canvas.width / 2, canvas.height / 2 + 10, '+100 奖励分', '#00ff88');
    playBeep(523, 0.15, 'square', 0.08);
    setTimeout(() => playBeep(659, 0.15, 'square', 0.08), 150);
    setTimeout(() => playBeep(784, 0.25, 'square', 0.1), 300);

    if (score > highScore) {
        highScore = score;
        highScoreEl.textContent = highScore;
        localStorage.setItem('snakeBattleHighScore', highScore);
    }

    startBtn.textContent = '再来一局';
    pauseBtn.disabled = true;
    pauseBtn.textContent = '暂停';

    // 胜利粒子爆发
    for (let i = 0; i < 5; i++) {
        setTimeout(() => {
            const rx = Math.random() * canvas.width;
            const ry = Math.random() * canvas.height;
            spawnParticles(rx, ry, '#ffdd44', 10);
        }, i * 80);
    }

    setTimeout(() => {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ffdd44';
        ctx.shadowColor = '#ffdd44';
        ctx.shadowBlur = 30;
        ctx.font = '700 38px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('🏆 胜利!', canvas.width / 2, canvas.height / 2 - 25);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff';
        ctx.font = '500 16px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(`击杀: ${kills}  连杀: ${comboCount}  得分: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
        ctx.textAlign = 'start';
    }, 100);
}

function update() {
    if (!gameRunning || gamePaused) return;

    if (comboCount > 0) {
        comboTimer++;
        if (comboTimer > 100) { comboCount = 0; comboEl.textContent = '0'; comboTimer = 0; }
    }

    if (shakeAmount > 0) {
        const sx = (Math.random() - 0.5) * shakeAmount * 2;
        const sy = (Math.random() - 0.5) * shakeAmount * 2;
        container.style.transform = `translate(${sx}px, ${sy}px)`;
        shakeAmount *= 0.85;
        if (shakeAmount < 0.3) { shakeAmount = 0; container.style.transform = ''; }
    }

    // 更新玩家
    const player = snakes[playerIndex];
    if (player && player.alive) {
        player.dir = { ...nextDirection };
        updateSnake(playerIndex);
    }

    // AI决策
    aiUpdateCounter++;
    if (aiUpdateCounter % 2 === 0) {
        for (let i = 0; i < snakes.length; i++) {
            if (!snakes[i].isPlayer && snakes[i].alive) aiDecide(i);
        }
    }

    for (let i = 0; i < snakes.length; i++) {
        if (!snakes[i].isPlayer && snakes[i].alive) updateSnake(i);
    }

    if (!snakes[playerIndex].alive) { gameOver(); return; }

    if (allAIdead() && !winTriggered) { showWin(); return; }

    if (score > 0 && score % 60 === 0 && speed > 40) speed -= 2;
}

function gameStep(timestamp) {
    if (!gameRunning) return;
    gameLoop = requestAnimationFrame(gameStep);
    draw();
    if (gamePaused) return;

    if (inputQueue.length > 0) {
        nextDirection = inputQueue[inputQueue.length - 1];
        inputQueue = [];
    }

    if (!lastUpdateTime) lastUpdateTime = timestamp;
    const elapsed = timestamp - lastUpdateTime;
    if (elapsed >= speed) {
        lastUpdateTime = timestamp - (elapsed % speed);
        update();
    }
}

function startGame() {
    winTriggered = false;
    const diff = DIFFICULTY[currentDifficulty];
    initAllSnakes();
    initAllFoods();
    score = 0; kills = 0; comboCount = 0; comboTimer = 0;
    scoreEl.textContent = '0'; killsEl.textContent = '0'; comboEl.textContent = '0';
    speed = diff.speed;
    gameRunning = true;
    gamePaused = false;
    lastUpdateTime = 0;
    inputQueue = [];
    particles = [];
    floatingTexts = [];
    trails = [];
    aiUpdateCounter = 0;
    nextDirection = { x: 1, y: 0 };
    shakeAmount = 0;
    screenFlash = 0;
    container.style.transform = '';
    killFeed.innerHTML = '';

    if (gameLoop) cancelAnimationFrame(gameLoop);
    gameLoop = requestAnimationFrame(gameStep);

    menuPanel.style.display = 'none';
    startBtn.textContent = '重新开始';
    pauseBtn.disabled = false;
    pauseBtn.textContent = '暂停';
    menuBtn.style.display = 'inline-block';

    if (musicEnabled) startMusic();
    draw();
}

function backToMenu() {
    gameRunning = false;
    gamePaused = false;
    if (gameLoop) cancelAnimationFrame(gameLoop);
    gameLoop = null;
    winTriggered = false;
    particles = [];
    floatingTexts = [];
    trails = [];
    screenFlash = 0;
    killFeed.innerHTML = '';
    container.style.transform = '';
    scoreEl.textContent = '0'; killsEl.textContent = '0'; comboEl.textContent = '0';
    startBtn.textContent = '开始游戏';
    pauseBtn.disabled = true;
    pauseBtn.textContent = '暂停';
    menuPanel.style.display = 'block';
    menuBtn.style.display = 'none';
    stopMusic();
    draw();
}

function togglePause() {
    if (!gameRunning) return;
    gamePaused = !gamePaused;
    pauseBtn.textContent = gamePaused ? '继续' : '暂停';
    if (gamePaused) { stopMusic(); }
    else { if (musicEnabled) startMusic(); }
    draw();
}

function gameOver() {
    gameRunning = false;
    cancelAnimationFrame(gameLoop);
    gameLoop = null;
    stopMusic();
    comboCount = 0; comboEl.textContent = '0';
    if (score > highScore) {
        highScore = score;
        highScoreEl.textContent = highScore;
        highBox.classList.remove('pop');
        void highBox.offsetWidth;
        highBox.classList.add('pop');
        localStorage.setItem('snakeBattleHighScore', highScore);
    }
    startBtn.textContent = '再来一局';
    pauseBtn.disabled = true;
    pauseBtn.textContent = '暂停';

    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ff4466';
    ctx.shadowColor = '#ff4466';
    ctx.shadowBlur = 25;
    ctx.font = '700 36px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('游戏结束', canvas.width / 2, canvas.height / 2 - 30);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff';
    ctx.font = '500 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`得分: ${score}  击杀: ${kills}`, canvas.width / 2, canvas.height / 2 + 10);
    ctx.textAlign = 'start';
}

// 键盘
document.addEventListener('keydown', (e) => {
    if (!gameRunning || gamePaused) return;
    const player = snakes[playerIndex];
    if (!player || !player.alive) return;
    switch (e.key) {
        case 'ArrowUp': case 'w': case 'W':
            e.preventDefault();
            if (player.dir.y !== 1) inputQueue.push({ x: 0, y: -1 });
            break;
        case 'ArrowDown': case 's': case 'S':
            e.preventDefault();
            if (player.dir.y !== -1) inputQueue.push({ x: 0, y: 1 });
            break;
        case 'ArrowLeft': case 'a': case 'A':
            e.preventDefault();
            if (player.dir.x !== 1) inputQueue.push({ x: -1, y: 0 });
            break;
        case 'ArrowRight': case 'd': case 'D':
            e.preventDefault();
            if (player.dir.x !== -1) inputQueue.push({ x: 1, y: 0 });
            break;
        case ' ':
            e.preventDefault();
            togglePause();
            break;
    }
});

document.querySelectorAll('.dir-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (!gameRunning || gamePaused) return;
        const player = snakes[playerIndex];
        if (!player || !player.alive) return;
        const dir = btn.dataset.dir;
        switch (dir) {
            case 'up': if (player.dir.y !== 1) inputQueue.push({ x: 0, y: -1 }); break;
            case 'down': if (player.dir.y !== -1) inputQueue.push({ x: 0, y: 1 }); break;
            case 'left': if (player.dir.x !== 1) inputQueue.push({ x: -1, y: 0 }); break;
            case 'right': if (player.dir.x !== -1) inputQueue.push({ x: 1, y: 0 }); break;
        }
    });
});

startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
menuBtn.addEventListener('click', backToMenu);

menuBtn.style.display = 'none';
draw();
