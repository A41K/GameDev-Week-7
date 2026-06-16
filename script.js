const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

canvas.width = 400;
canvas.height = 600;

(function loadRetroFont() {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
    document.head.appendChild(link);
})();

const RETRO_FONT = '"Press Start 2P", monospace';

canvas.style.background = '#000';
canvas.style.border = '4px solid #39ff14';
canvas.style.boxShadow = '0 0 20px #39ff14, inset 0 0 15px rgba(57,255,20,0.4)';

const PLAYER_PIXEL = 4;
const PLAYER_BITMAP = [
    '00011000',
    '00111100',
    '01111110',
    '11111111',
    '11111111',
    '10000001'
];

const ENEMY_PIXEL = 3;
const ENEMY_BITMAP = [
    '00100100',
    '00011000',
    '01111110',
    '11011011',
    '11111111',
    '01011010',
    '10100101',
    '00100100'
];

const player = {
    x: canvas.width / 2 - (PLAYER_BITMAP[0].length * PLAYER_PIXEL) / 2,
    y: canvas.height - 70,
    width: PLAYER_BITMAP[0].length * PLAYER_PIXEL,
    height: PLAYER_BITMAP.length * PLAYER_PIXEL,
    dx: 0,
    speed: 5
};

const bullets = [];
const enemies = [];
let score = 0;
let lives = 3;
let gameOver = false;

const BULLET_SPEED = 7;
const BULLET_COOLDOWN = 300; 
let lastShotTime = 0;

const ENEMY_SPAWN_INTERVAL = 1800; 
const MAX_ENEMIES = 6;             

const COLOR_PLAYER = '#39ff14';
const COLOR_ENEMY = '#ff2bd6';  
const COLOR_BULLET = '#f6ff00'; 
const COLOR_TEXT = '#39ff14';

function drawBitmap(bitmap, x, y, pixelSize, color) {
    ctx.fillStyle = color;
    for (let row = 0; row < bitmap.length; row++) {
        for (let col = 0; col < bitmap[row].length; col++) {
            if (bitmap[row][col] === '1') {
                ctx.fillRect(x + col * pixelSize, y + row * pixelSize, pixelSize, pixelSize);
            }
        }
    }
}

function drawPlayer() {
    ctx.save();
    ctx.shadowColor = COLOR_PLAYER;
    ctx.shadowBlur = 10;
    drawBitmap(PLAYER_BITMAP, player.x, player.y, PLAYER_PIXEL, COLOR_PLAYER);
    ctx.restore();
}

function drawBullets() {
    ctx.save();
    ctx.shadowColor = COLOR_BULLET;
    ctx.shadowBlur = 8;
    ctx.fillStyle = COLOR_BULLET;
    bullets.forEach(bullet => {
        ctx.fillRect(bullet.x, bullet.y, bullet.width, bullet.height);
    });
    ctx.restore();
}

function drawEnemies() {
    ctx.save();
    ctx.shadowColor = COLOR_ENEMY;
    ctx.shadowBlur = 8;
    enemies.forEach(enemy => {
        drawBitmap(ENEMY_BITMAP, enemy.x, enemy.y, ENEMY_PIXEL, COLOR_ENEMY);
    });
    ctx.restore();
}

function drawScore() {
    ctx.save();
    ctx.shadowColor = COLOR_TEXT;
    ctx.shadowBlur = 6;
    ctx.fillStyle = COLOR_TEXT;
    ctx.font = '12px ' + RETRO_FONT;
    ctx.textAlign = 'left';
    ctx.fillText('SCORE ' + score, 10, 24);
    ctx.fillText('LIVES ' + lives, canvas.width - 110, 24);
    ctx.restore();
}

function drawGameOver() {
    ctx.save();
    ctx.shadowColor = COLOR_ENEMY;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLOR_ENEMY;
    ctx.font = '20px ' + RETRO_FONT;
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2);

    ctx.shadowColor = COLOR_TEXT;
    ctx.fillStyle = COLOR_TEXT;
    ctx.font = '12px ' + RETRO_FONT;
    ctx.fillText('SCORE ' + score, canvas.width / 2, canvas.height / 2 + 35);
    ctx.fillText('PRESS R', canvas.width / 2, canvas.height / 2 + 60);
    ctx.textAlign = 'left';
    ctx.restore();
}

function drawScanlines() {
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    for (let y = 0; y < canvas.height; y += 4) {
        ctx.fillRect(0, y, canvas.width, 2);
    }
    ctx.restore();
}

function updatePlayer() {
    player.x += player.dx;
    if (player.x < 0) player.x = 0;
    if (player.x + player.width > canvas.width) player.x = canvas.width - player.width;
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= BULLET_SPEED;
        if (bullets[i].y + bullets[i].height < 0) {
            bullets.splice(i, 1);
        }
    }
}

function updateEnemies() {
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        enemy.y += enemy.dy;

        if (
            enemy.x < player.x + player.width &&
            enemy.x + enemy.width > player.x &&
            enemy.y < player.y + player.height &&
            enemy.y + enemy.height > player.y
        ) {
            enemies.splice(i, 1);
            loseLife();
            continue;
        }

        if (enemy.y > canvas.height) {
            enemies.splice(i, 1);
        }
    }
}

function checkBulletEnemyCollisions() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            if (
                bullet.x < enemy.x + enemy.width &&
                bullet.x + bullet.width > enemy.x &&
                bullet.y < enemy.y + enemy.height &&
                bullet.y + bullet.height > enemy.y
            ) {
                bullets.splice(i, 1);
                enemies.splice(j, 1);
                score++;
                break;
            }
        }
    }
}

function loseLife() {
    lives--;
    if (lives <= 0) {
        gameOver = true;
    }
}

function createEnemy() {
    const width = ENEMY_BITMAP[0].length * ENEMY_PIXEL;
    const height = ENEMY_BITMAP.length * ENEMY_PIXEL;
    const enemy = {
        x: Math.random() * (canvas.width - width),
        y: -height,
        width: width,
        height: height,
        dy: Math.random() * 1 + 0.4 
    };
    enemies.push(enemy);
}

function trySpawnEnemy() {
    if (enemies.length < MAX_ENEMIES) {
        createEnemy();
    }
}

function shoot() {
    const now = Date.now();
    if (now - lastShotTime < BULLET_COOLDOWN) return;
    lastShotTime = now;
    bullets.push({
        x: player.x + player.width / 2 - 2,
        y: player.y,
        width: 4,
        height: 10
    });
}

function resetGame() {
    bullets.length = 0;
    enemies.length = 0;
    score = 0;
    lives = 3;
    gameOver = false;
    player.x = canvas.width / 2 - player.width / 2;
    player.dx = 0;
}

function gameLoop() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!gameOver) {
        updatePlayer();
        updateBullets();
        updateEnemies();
        checkBulletEnemyCollisions();
    }

    drawPlayer();
    drawBullets();
    drawEnemies();
    drawScore();

    if (gameOver) {
        drawGameOver();
    }

    drawScanlines();

    requestAnimationFrame(gameLoop);
}

document.addEventListener('keydown', (e) => {
    if (gameOver) {
        if (e.key === 'r' || e.key === 'R') resetGame();
        return;
    }

    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') player.dx = -player.speed;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') player.dx = player.speed;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') shoot();
});

document.addEventListener('keyup', (e) => {
    if (
        e.key === 'ArrowLeft' || e.key === 'ArrowRight' ||
        e.key === 'a' || e.key === 'A' || e.key === 'd' || e.key === 'D'
    ) {
        player.dx = 0;
    }
});

setInterval(() => {
    if (!gameOver) trySpawnEnemy();
}, ENEMY_SPAWN_INTERVAL);

gameLoop();