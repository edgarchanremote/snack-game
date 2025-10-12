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
let wallWrap = false; // Wall wrapping option

// Game State
let snake1 = {
    x: 10,
    y: 10,
    dx: 0,
    dy: 0,
    trail: [],
    tail: 5,
    color: '#4CAF50',
    headColor: '#2E7D32',
    alive: true
};

let snake2 = {
    x: 20,
    y: 20,
    dx: 0,
    dy: 0,
    trail: [],
    tail: 5,
    color: '#2196F3',
    headColor: '#1565C0',
    alive: true
};

let food = {
    x: 15,
    y: 15
};

let score1 = 0;
let score2 = 0;
let highScore = 0;
let gameRunning = false;
let gamePaused = false;
let gameLoop = null;
let restartTimeout = null;

// Score Storage
let savedScores = [];

// DOM Elements
const startBtn = document.getElementById('start-btn');
const pauseBtn = document.getElementById('pause-btn');
const saveScoreBtn = document.getElementById('save-score-btn');
const loadScoresBtn = document.getElementById('load-scores-btn');
const downloadScoresBtn = document.getElementById('download-scores-btn');
const currentScore1El = document.getElementById('current-score-1');
const currentScore2El = document.getElementById('current-score-2');
const highScoreEl = document.getElementById('high-score');
const gameStatusEl = document.getElementById('game-status');
const playerNameInput = document.getElementById('player-name');
const difficultySelect = document.getElementById('difficulty');
const wallWrapCheckbox = document.getElementById('wall-wrap');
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
    
    // Player 1 controls (Arrow keys)
    if (snake1.alive) {
        switch(e.key) {
            case 'ArrowUp':
                if (snake1.dy === 0) {
                    snake1.dx = 0;
                    snake1.dy = -1;
                }
                e.preventDefault();
                break;
            case 'ArrowDown':
                if (snake1.dy === 0) {
                    snake1.dx = 0;
                    snake1.dy = 1;
                }
                e.preventDefault();
                break;
            case 'ArrowLeft':
                if (snake1.dx === 0) {
                    snake1.dx = -1;
                    snake1.dy = 0;
                }
                e.preventDefault();
                break;
            case 'ArrowRight':
                if (snake1.dx === 0) {
                    snake1.dx = 1;
                    snake1.dy = 0;
                }
                e.preventDefault();
                break;
        }
    }
    
    // Player 2 controls (WASD)
    if (snake2.alive) {
        switch(e.key) {
            case 'w':
            case 'W':
                if (snake2.dy === 0) {
                    snake2.dx = 0;
                    snake2.dy = -1;
                }
                e.preventDefault();
                break;
            case 's':
            case 'S':
                if (snake2.dy === 0) {
                    snake2.dx = 0;
                    snake2.dy = 1;
                }
                e.preventDefault();
                break;
            case 'a':
            case 'A':
                if (snake2.dx === 0) {
                    snake2.dx = -1;
                    snake2.dy = 0;
                }
                e.preventDefault();
                break;
            case 'd':
            case 'D':
                if (snake2.dx === 0) {
                    snake2.dx = 1;
                    snake2.dy = 0;
                }
                e.preventDefault();
                break;
        }
    }
}

function startGame() {
    // Clear any pending restart timeout
    if (restartTimeout) {
        clearTimeout(restartTimeout);
        restartTimeout = null;
    }
    
    // Reset game state for both snakes
    snake1 = {
        x: 10,
        y: 10,
        dx: 1,  // Start moving right automatically
        dy: 0,
        trail: [],
        tail: 5,
        color: '#4CAF50',
        headColor: '#2E7D32',
        alive: true
    };
    
    snake2 = {
        x: 20,
        y: 20,
        dx: -1,  // Start moving left automatically
        dy: 0,
        trail: [],
        tail: 5,
        color: '#2196F3',
        headColor: '#1565C0',
        alive: true
    };
    
    score1 = 0;
    score2 = 0;
    updateScore();
    placeFood();
    
    gameRunning = true;
    gamePaused = false;
    
    startBtn.disabled = true;
    pauseBtn.disabled = false;
    
    // Get selected difficulty
    const difficulty = difficultySelect.value;
    gameSpeed = difficultySettings[difficulty];
    
    // Get wall wrap setting
    wallWrap = wallWrapCheckbox.checked;
    
    const wrapStatus = wallWrap ? ' + WALL WRAP' : '';
    gameStatusEl.textContent = `Game Started! 🎮 (${difficulty.toUpperCase()}${wrapStatus})`;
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
    
    // Move snake 1
    if (snake1.alive) {
        snake1.x += snake1.dx;
        snake1.y += snake1.dy;
        
        // Wall collision or wrapping
        if (wallWrap) {
            // Wrap around walls
            if (snake1.x < 0) snake1.x = tileCount - 1;
            if (snake1.x >= tileCount) snake1.x = 0;
            if (snake1.y < 0) snake1.y = tileCount - 1;
            if (snake1.y >= tileCount) snake1.y = 0;
        } else {
            // Die on wall collision
            if (snake1.x < 0 || snake1.x >= tileCount || snake1.y < 0 || snake1.y >= tileCount) {
                snake1.alive = false;
            }
        }
        
        // Add current position to trail first
        snake1.trail.push({ x: snake1.x, y: snake1.y });
        
        // Self collision (check against body, not including head)
        if (snake1.alive) {
            for (let i = 0; i < snake1.trail.length - 1; i++) {
                if (snake1.trail[i].x === snake1.x && snake1.trail[i].y === snake1.y) {
                    snake1.alive = false;
                    break;
                }
            }
        }
        
        // Collision with snake 2
        if (snake1.alive && snake2.alive) {
            for (let segment of snake2.trail) {
                if (segment.x === snake1.x && segment.y === snake1.y) {
                    snake1.alive = false;
                    break;
                }
            }
        }
        
        // Remove tail if not eating
        while (snake1.trail.length > snake1.tail) {
            snake1.trail.shift();
        }
        
        // Check food collision
        if (snake1.alive && snake1.x === food.x && snake1.y === food.y) {
            snake1.tail++;
            score1 += 10;
            updateScore();
            placeFood();
            
            // Update high score
            const totalScore = score1 + score2;
            if (totalScore > highScore) {
                highScore = totalScore;
                localStorage.setItem('snakeHighScore', highScore);
                highScoreEl.textContent = highScore;
            }
        }
    }
    
    // Move snake 2
    if (snake2.alive) {
        snake2.x += snake2.dx;
        snake2.y += snake2.dy;
        
        // Wall collision or wrapping
        if (wallWrap) {
            // Wrap around walls
            if (snake2.x < 0) snake2.x = tileCount - 1;
            if (snake2.x >= tileCount) snake2.x = 0;
            if (snake2.y < 0) snake2.y = tileCount - 1;
            if (snake2.y >= tileCount) snake2.y = 0;
        } else {
            // Die on wall collision
            if (snake2.x < 0 || snake2.x >= tileCount || snake2.y < 0 || snake2.y >= tileCount) {
                snake2.alive = false;
            }
        }
        
        // Add current position to trail first
        snake2.trail.push({ x: snake2.x, y: snake2.y });
        
        // Self collision (check against body, not including head)
        if (snake2.alive) {
            for (let i = 0; i < snake2.trail.length - 1; i++) {
                if (snake2.trail[i].x === snake2.x && snake2.trail[i].y === snake2.y) {
                    snake2.alive = false;
                    break;
                }
            }
        }
        
        // Collision with snake 1
        if (snake2.alive && snake1.alive) {
            for (let segment of snake1.trail) {
                if (segment.x === snake2.x && segment.y === snake2.y) {
                    snake2.alive = false;
                    break;
                }
            }
        }
        
        // Remove tail if not eating
        while (snake2.trail.length > snake2.tail) {
            snake2.trail.shift();
        }
        
        // Check food collision
        if (snake2.alive && snake2.x === food.x && snake2.y === food.y) {
            snake2.tail++;
            score2 += 10;
            updateScore();
            placeFood();
            
            // Update high score
            const totalScore = score1 + score2;
            if (totalScore > highScore) {
                highScore = totalScore;
                localStorage.setItem('snakeHighScore', highScore);
                highScoreEl.textContent = highScore;
            }
        }
    }
    
    // Check if either snake is dead
    if (!snake1.alive || !snake2.alive) {
        gameOver();
        return;
    }
    
    draw();
}

function drawSnake(snake) {
    if (!snake.alive || snake.trail.length === 0) return;
    
    // Draw snake body
    ctx.fillStyle = snake.color;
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
    const head = snake.trail[snake.trail.length - 1];
    
    // Head background
    ctx.fillStyle = snake.headColor;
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
    
    // Draw both snakes
    drawSnake(snake1);
    drawSnake(snake2);
    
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
        
        // Check collision with snake 1
        for (let segment of snake1.trail) {
            if (segment.x === food.x && segment.y === food.y) {
                validPosition = false;
                break;
            }
        }
        
        // Check collision with snake 2
        if (validPosition) {
            for (let segment of snake2.trail) {
                if (segment.x === food.x && segment.y === food.y) {
                    validPosition = false;
                    break;
                }
            }
        }
    }
}

function gameOver() {
    gameRunning = false;
    clearInterval(gameLoop);
    
    pauseBtn.disabled = true;
    pauseBtn.textContent = 'Pause';
    
    let winner = '';
    if (snake1.alive && !snake2.alive) {
        winner = ' - Player 1 (Green) Wins! 🎉';
    } else if (snake2.alive && !snake1.alive) {
        winner = ' - Player 2 (Blue) Wins! 🎉';
    } else {
        winner = ' - It\'s a Tie! 🤝';
    }
    
    // Start countdown for auto-restart
    let countdown = 5;
    gameStatusEl.textContent = `Game Over!${winner} Final Scores: P1: ${score1}, P2: ${score2} 💀 | Restarting in ${countdown}s...`;
    gameStatusEl.style.color = '#dc3545';
    
    const countdownInterval = setInterval(() => {
        countdown--;
        if (countdown > 0) {
            gameStatusEl.textContent = `Game Over!${winner} Final Scores: P1: ${score1}, P2: ${score2} 💀 | Restarting in ${countdown}s...`;
        } else {
            clearInterval(countdownInterval);
        }
    }, 1000);
    
    // Auto-restart after 5 seconds
    restartTimeout = setTimeout(() => {
        startGame();
    }, 5000);
}

function updateScore() {
    currentScore1El.textContent = score1;
    currentScore2El.textContent = score2;
}

function loadHighScore() {
    const saved = localStorage.getItem('snakeHighScore');
    if (saved) {
        highScore = parseInt(saved);
        highScoreEl.textContent = highScore;
    }
}

function saveScore() {
    const playerName = playerNameInput.value.trim() || 'Players';
    const difficulty = difficultySelect.value;
    const timestamp = new Date().toLocaleString();
    
    const scoreEntry = {
        player: playerName,
        score: score1 + score2,
        score1: score1,
        score2: score2,
        difficulty: difficulty,
        date: timestamp
    };
    
    savedScores.push(scoreEntry);
    localStorage.setItem('snakeSavedScores', JSON.stringify(savedScores));
    
    gameStatusEl.textContent = `Score saved! ✅`;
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
            const scoreDetails = entry.score1 !== undefined ? 
                `<div class="score">${entry.score} <span style="font-size: 0.8em; color: #666;">(P1: ${entry.score1}, P2: ${entry.score2})</span></div>` :
                `<div class="score">${entry.score}</div>`;
            scoreDiv.innerHTML = `
                <div>
                    <div class="player">#${index + 1} ${entry.player} ${difficultyBadge}</div>
                    <div class="date">${entry.date}</div>
                </div>
                ${scoreDetails}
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
            content += `Total Score: ${entry.score}\n`;
            if (entry.score1 !== undefined) {
                content += `Player 1 Score: ${entry.score1}\n`;
                content += `Player 2 Score: ${entry.score2}\n`;
            }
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
