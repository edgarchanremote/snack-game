// Game Configuration
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gridSize = 20;
const tileCount = canvas.width / gridSize;

// Difficulty settings (speed in milliseconds)
const difficultySettings = {
    easy: 150,
    medium: 100,
    hard: 60,
    expert: 35
};

let gameSpeed = 100; // Default medium speed

// Game State
let snake = {
    x: 10,
    y: 10,
    dx: 0,
    dy: 0,
    trail: [],
    tail: 5
};

let food = {
    x: 15,
    y: 15
};

let score = 0;
let highScore = 0;
let gameRunning = false;
let gamePaused = false;
let gameLoop = null;

// Score Storage
let savedScores = [];

// DOM Elements
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const saveScoreBtn = document.getElementById('save-score-btn');
const loadScoresBtn = document.getElementById('load-scores-btn');
const downloadScoresBtn = document.getElementById('download-scores-btn');
const currentScoreEl = document.getElementById('current-score');
const highScoreEl = document.getElementById('high-score');
const gameStatusEl = document.getElementById('game-status');
const playerNameInput = document.getElementById('player-name');
const difficultySelect = document.getElementById('difficulty');
const scoresModal = document.getElementById('scores-modal');
const closeModal = document.querySelector('.close');
const scoresListEl = document.getElementById('scores-list');

// Initialize
loadHighScore();
loadSavedScores();

// Event Listeners
startBtn.addEventListener('click', startGame);
pauseBtn.addEventListener('click', togglePause);
saveScoreBtn.addEventListener('click', saveScore);
loadScoresBtn.addEventListener('click', showScoresModal);
downloadScoresBtn.addEventListener('click', downloadScores);
closeModal.addEventListener('click', () => scoresModal.style.display = 'none');
window.addEventListener('click', (e) => {
    if (e.target === scoresModal) {
        scoresModal.style.display = 'none';
    }
});

// Keyboard Controls
document.addEventListener('keydown', handleKeyPress);

function handleKeyPress(e) {
    if (!gameRunning || gamePaused) return;
    
    switch(e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
            if (snake.dy === 0) {
                snake.dx = 0;
                snake.dy = -1;
            }
            break;
        case 'ArrowDown':
        case 's':
        case 'S':
            if (snake.dy === 0) {
                snake.dx = 0;
                snake.dy = 1;
            }
            break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
            if (snake.dx === 0) {
                snake.dx = -1;
                snake.dy = 0;
            }
            break;
        case 'ArrowRight':
        case 'd':
        case 'D':
            if (snake.dx === 0) {
                snake.dx = 1;
                snake.dy = 0;
            }
            break;
    }
    e.preventDefault();
}

function startGame() {
    // Reset game state
    snake = {
        x: 10,
        y: 10,
        dx: 1,  // Start moving right automatically
        dy: 0,
        trail: [],
        tail: 5
    };
    
    score = 0;
    updateScore();
    placeFood();
    
    gameRunning = true;
    gamePaused = false;
    
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    
    // Get selected difficulty
    const difficulty = difficultySelect.value;
    gameSpeed = difficultySettings[difficulty];
    
    gameStatusEl.textContent = `Game Started! 🎮 (${difficulty.toUpperCase()})`;
    gameStatusEl.style.color = '#28a745';
    
    if (gameLoop) clearInterval(gameLoop);
    gameLoop = setInterval(update, gameSpeed);
}

function togglePause() {
    gamePaused = !gamePaused;
    pauseBtn.textContent = gamePaused ? 'Resume' : 'Pause';
    gameStatusEl.textContent = gamePaused ? 'Game Paused ⏸️' : 'Game Running 🎮';
    gameStatusEl.style.color = gamePaused ? '#ffc107' : '#28a745';
}

function update() {
    if (gamePaused) return;
    
    // Move snake
    snake.x += snake.dx;
    snake.y += snake.dy;
    
    // Wall collision
    if (snake.x < 0 || snake.x >= tileCount || snake.y < 0 || snake.y >= tileCount) {
        gameOver();
        return;
    }
    
    // Add current position to trail first
    snake.trail.push({ x: snake.x, y: snake.y });
    
    // Self collision (check against body, not including head)
    for (let i = 0; i < snake.trail.length - 1; i++) {
        if (snake.trail[i].x === snake.x && snake.trail[i].y === snake.y) {
            gameOver();
            return;
        }
    }
    
    // Remove tail if not eating
    while (snake.trail.length > snake.tail) {
        snake.trail.shift();
    }
    
    // Check food collision
    if (snake.x === food.x && snake.y === food.y) {
        snake.tail++;
        score += 10;
        updateScore();
        placeFood();
        
        // Update high score
        if (score > highScore) {
            highScore = score;
            localStorage.setItem('snakeHighScore', highScore);
            highScoreEl.textContent = highScore;
        }
    }
    
    draw();
}

function draw() {
    // Clear canvas
    ctx.fillStyle = '#f0f0f0';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Draw grid
    ctx.strokeStyle = '#e0e0e0';
    ctx.lineWidth = 1;
    for (let i = 0; i <= tileCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }
    
    // Draw snake body
    ctx.fillStyle = '#4CAF50';
    for (let i = 0; i < snake.trail.length - 1; i++) {
        const alpha = 0.6 + (i / snake.trail.length) * 0.4;
        ctx.globalAlpha = alpha;
        
        // Draw rounded body segments
        ctx.beginPath();
        ctx.roundRect(
            snake.trail[i].x * gridSize + 2,
            snake.trail[i].y * gridSize + 2,
            gridSize - 4,
            gridSize - 4,
            4
        );
        ctx.fill();
    }
    ctx.globalAlpha = 1;
    
    // Draw snake head
    if (snake.trail.length > 0) {
        const head = snake.trail[snake.trail.length - 1];
        
        // Head background
        ctx.fillStyle = '#2E7D32';
        ctx.beginPath();
        ctx.roundRect(head.x * gridSize + 1, head.y * gridSize + 1, gridSize - 2, gridSize - 2, 5);
        ctx.fill();
        
        // Draw snake eyes
        ctx.fillStyle = 'white';
        const eyeSize = 5;
        const pupilSize = 3;
        
        if (snake.dx === 1) { // Right
            // Eyes
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 14, head.y * gridSize + 7, eyeSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 14, head.y * gridSize + 13, eyeSize/2, 0, Math.PI * 2);
            ctx.fill();
            // Pupils
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 15, head.y * gridSize + 7, pupilSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 15, head.y * gridSize + 13, pupilSize/2, 0, Math.PI * 2);
            ctx.fill();
        } else if (snake.dx === -1) { // Left
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 6, head.y * gridSize + 7, eyeSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 6, head.y * gridSize + 13, eyeSize/2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 5, head.y * gridSize + 7, pupilSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 5, head.y * gridSize + 13, pupilSize/2, 0, Math.PI * 2);
            ctx.fill();
        } else if (snake.dy === -1) { // Up
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 7, head.y * gridSize + 6, eyeSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 13, head.y * gridSize + 6, eyeSize/2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 7, head.y * gridSize + 5, pupilSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 13, head.y * gridSize + 5, pupilSize/2, 0, Math.PI * 2);
            ctx.fill();
        } else if (snake.dy === 1) { // Down
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 7, head.y * gridSize + 14, eyeSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 13, head.y * gridSize + 14, eyeSize/2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 7, head.y * gridSize + 15, pupilSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 13, head.y * gridSize + 15, pupilSize/2, 0, Math.PI * 2);
            ctx.fill();
        } else {
            // Default eyes when not moving
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 7, head.y * gridSize + 8, eyeSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 13, head.y * gridSize + 8, eyeSize/2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'black';
            ctx.beginPath();
            ctx.arc(head.x * gridSize + 7, head.y * gridSize + 8, pupilSize/2, 0, Math.PI * 2);
            ctx.arc(head.x * gridSize + 13, head.y * gridSize + 8, pupilSize/2, 0, Math.PI * 2);
            ctx.fill();
        }
        
        // Draw tongue when moving
        if (snake.dx !== 0 || snake.dy !== 0) {
            ctx.strokeStyle = '#D32F2F';
            ctx.lineWidth = 2;
            ctx.beginPath();
            
            if (snake.dx === 1) {
                ctx.moveTo(head.x * gridSize + gridSize, head.y * gridSize + gridSize/2);
                ctx.lineTo(head.x * gridSize + gridSize + 6, head.y * gridSize + gridSize/2);
            } else if (snake.dx === -1) {
                ctx.moveTo(head.x * gridSize, head.y * gridSize + gridSize/2);
                ctx.lineTo(head.x * gridSize - 6, head.y * gridSize + gridSize/2);
            } else if (snake.dy === -1) {
                ctx.moveTo(head.x * gridSize + gridSize/2, head.y * gridSize);
                ctx.lineTo(head.x * gridSize + gridSize/2, head.y * gridSize - 6);
            } else if (snake.dy === 1) {
                ctx.moveTo(head.x * gridSize + gridSize/2, head.y * gridSize + gridSize);
                ctx.lineTo(head.x * gridSize + gridSize/2, head.y * gridSize + gridSize + 6);
            }
            ctx.stroke();
        }
    }
    
    // Draw food
    ctx.fillStyle = '#FF5722';
    ctx.beginPath();
    ctx.arc(
        food.x * gridSize + gridSize / 2,
        food.y * gridSize + gridSize / 2,
        gridSize / 2 - 3,
        0,
        Math.PI * 2
    );
    ctx.fill();
    
    // Draw food highlight
    ctx.fillStyle = '#FF8A65';
    ctx.beginPath();
    ctx.arc(
        food.x * gridSize + gridSize / 2 - 2,
        food.y * gridSize + gridSize / 2 - 2,
        gridSize / 4,
        0,
        Math.PI * 2
    );
    ctx.fill();
}

function placeFood() {
    let validPosition = false;
    while (!validPosition) {
        food.x = Math.floor(Math.random() * tileCount);
        food.y = Math.floor(Math.random() * tileCount);
        
        validPosition = true;
        for (let segment of snake.trail) {
            if (segment.x === food.x && segment.y === food.y) {
                validPosition = false;
                break;
            }
        }
    }
}

function gameOver() {
    gameRunning = false;
    clearInterval(gameLoop);
    
    startBtn.disabled = false;
    pauseBtn.disabled = true;
    pauseBtn.textContent = 'Pause';
    
    gameStatusEl.textContent = `Game Over! Final Score: ${score} 💀`;
    gameStatusEl.style.color = '#dc3545';
}

function updateScore() {
    currentScoreEl.textContent = score;
}

function loadHighScore() {
    const saved = localStorage.getItem('snakeHighScore');
    if (saved) {
        highScore = parseInt(saved);
        highScoreEl.textContent = highScore;
    }
}

function saveScore() {
    const playerName = playerNameInput.value.trim() || 'Player1';
    const difficulty = difficultySelect.value;
    const timestamp = new Date().toLocaleString();
    
    const scoreEntry = {
        player: playerName,
        score: score,
        difficulty: difficulty,
        date: timestamp
    };
    
    savedScores.push(scoreEntry);
    localStorage.setItem('snakeSavedScores', JSON.stringify(savedScores));
    
    gameStatusEl.textContent = `Score saved for ${playerName}! ✅`;
    gameStatusEl.style.color = '#28a745';
    
    setTimeout(() => {
        if (!gameRunning) {
            gameStatusEl.textContent = '';
        }
    }, 3000);
}

function loadSavedScores() {
    const saved = localStorage.getItem('snakeSavedScores');
    if (saved) {
        savedScores = JSON.parse(saved);
    }
}

function showScoresModal() {
    scoresListEl.innerHTML = '';
    
    if (savedScores.length === 0) {
        scoresListEl.innerHTML = '<p style="text-align: center; color: #999;">No saved scores yet!</p>';
    } else {
        // Sort by score descending
        const sortedScores = [...savedScores].sort((a, b) => b.score - a.score);
        
        sortedScores.forEach((entry, index) => {
            const scoreDiv = document.createElement('div');
            scoreDiv.className = 'score-entry';
            const difficultyBadge = entry.difficulty ? `<span class="difficulty-badge ${entry.difficulty}">${entry.difficulty}</span>` : '';
            scoreDiv.innerHTML = `
                <div>
                    <div class="player">#${index + 1} ${entry.player} ${difficultyBadge}</div>
                    <div class="date">${entry.date}</div>
                </div>
                <div class="score">${entry.score}</div>
            `;
            scoresListEl.appendChild(scoreDiv);
        });
    }
    
    scoresModal.style.display = 'block';
}

function downloadScores() {
    let content = 'SNAKE GAME (貪食蛇) - SAVED SCORES\n';
    content += '='.repeat(50) + '\n\n';
    
    if (savedScores.length === 0) {
        content += 'No saved scores yet!\n';
    } else {
        const sortedScores = [...savedScores].sort((a, b) => b.score - a.score);
        
        sortedScores.forEach((entry, index) => {
            content += `#${index + 1} - ${entry.player}\n`;
            content += `Score: ${entry.score}\n`;
            if (entry.difficulty) {
                content += `Difficulty: ${entry.difficulty.toUpperCase()}\n`;
            }
            content += `Date: ${entry.date}\n`;
            content += '-'.repeat(50) + '\n\n';
        });
    }
    
    content += '\nHigh Score: ' + highScore + '\n';
    content += 'Total Games Saved: ' + savedScores.length + '\n';
    
    // Create download
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'snake_game_scores.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    gameStatusEl.textContent = 'Scores downloaded! 📥';
    gameStatusEl.style.color = '#17a2b8';
    
    setTimeout(() => {
        gameStatusEl.textContent = '';
    }, 3000);
}

// Initial draw
draw();
