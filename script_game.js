document.addEventListener('DOMContentLoaded', () => {
    const board = document.getElementById('game-board');
    
    // URLパラメータからカード枚数を取得（デフォルト12枚）
    const params = new URLSearchParams(window.location.search);
    const cardCount = parseInt(params.get('cards')) || 12;

    // トランプのランクの定義 (A, 2-10, J, Q, K)
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    let symbols = [];
    
    // 必要なペア数分だけランクとスートを割り当て
    const pairsNeeded = cardCount / 2;
    for (let i = 0; i < pairsNeeded; i++) {
        const rankIndex = i % 13; // 13ランクを超えたら再びAから
        const rank = ranks[rankIndex];
        const rowOffset = i < 13 ? 0 : 2; // 13ペア目までは0-1行目、それ以降は2-3行目を使用

        const suit1 = rowOffset === 0 ? '♠' : '♦';
        const color1 = rowOffset === 0 ? 'black' : 'red';
        const suit2 = rowOffset === 0 ? '♥' : '♣';
        const color2 = rowOffset === 0 ? 'red' : 'black';

        symbols.push({ rank: rank, icon: `${suit1}${rank}`, color: color1, col: rankIndex, row: rowOffset });
        symbols.push({ rank: rank, icon: `${suit2}${rank}`, color: color2, col: rankIndex, row: rowOffset + 1 });
    }

    let flippedCards = [];
    let lockBoard = false;
    let isPaused = false;
    
    let playerScore = 0;
    let comScore = 0;
    let playerMisses = 0;
    let isPlayerTurn = true;

    // Fisher-Yates Shuffle
    function shuffle(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    function createBoard() {
        board.innerHTML = ''; // ボードをクリア
        resetBoard(); // 選択中のカードやロック状態をリセット
        playerScore = 0;
        comScore = 0;
        playerMisses = 0;
        isPlayerTurn = true;
        updateScoreDisplay();
        updateTurnDisplay();

        const shuffledSymbols = shuffle([...symbols]);
        shuffledSymbols.forEach((symbol, index) => {
            const card = document.createElement('div');
            card.classList.add('card');
            card.dataset.rank = symbol.rank;
            card.dataset.icon = symbol.icon;
            card.dataset.color = symbol.color;
            card.dataset.index = index;

            // 3D構造の作成
            const suit = symbol.icon.charAt(0);
            const xPos = (symbol.col / 12) * 100;
            const yPos = (symbol.row / 3) * 100;

            card.innerHTML = `
                <div class="card-inner">
                    <div class="card-back"></div>
                    <div class="card-front" style="background-position: ${xPos}% ${yPos}%;"></div>
                </div>`;

            board.appendChild(card);
        });
    }

    // Event Delegation
    board.addEventListener('click', (e) => {
        const clickedCard = e.target.closest('.card');

        // プレイヤーのターンでない場合や、クリック無効な状態なら何もしない
        if (!isPlayerTurn || !clickedCard || lockBoard || isPaused || 
            clickedCard.classList.contains('flipped') || clickedCard.classList.contains('matched') || 
            flippedCards.includes(clickedCard)) {
            return;
        }

        flipCard(clickedCard);
    });

    function flipCard(card) {
        card.classList.add('flipped');
        flippedCards.push(card);

        if (flippedCards.length === 2) {
            lockBoard = true;
            checkMatch();
        }
    }

    function checkMatch() {
        const [card1, card2] = flippedCards;
        // マークが違っても、数字（ランク）が同じなら正解とする
        const isMatch = card1.dataset.rank === card2.dataset.rank;

        if (isMatch) {
            if (isPlayerTurn) playerScore++;
            else comScore++;
            
            updateScoreDisplay();
            disableCards();
        } else {
            if (isPlayerTurn) playerMisses++; // プレイヤーのミスをカウント
            unflipCards();
        }
    }

    function disableCards() {
        setTimeout(() => {
            flippedCards.forEach(card => card.classList.add('matched'));
            const isGameOver = document.querySelectorAll('.card:not(.matched)').length === 0;
            resetBoard();

            if (isGameOver) {
                if (playerScore > comScore) {
                    // スコアを保存して、各難易度ごとのクリア画面へ遷移
                    localStorage.setItem('final_player_score', playerScore);
                    localStorage.setItem('final_com_score', comScore);
                    localStorage.setItem('last_card_count', cardCount);

                    setTimeout(() => {
                        if (cardCount === 12) location.href = 'first_stage_clear.html';
                        else if (cardCount === 18) location.href = 'middle_stage_clear.html';
                        else if (cardCount >= 26) location.href = 'final_stage_clear.html';
                    }, 1000); // 最後のカードがめくれるのを待ってから遷移
                } else {
                    // プレイヤーが負けた場合、ゲームオーバー画面を表示
                    if (playerScore < comScore) {
                        const gameoverOverlay = document.getElementById('gameover-overlay');
                        gameoverOverlay.style.display = 'flex';

                        const retryGameBtn = document.getElementById('retry-game-btn');
                        if (retryGameBtn) {
                            retryGameBtn.onclick = () => {
                                gameoverOverlay.style.display = 'none';
                                createBoard(); // ゲームを再開
                            };
                        }
                    } else { // 引き分けの場合
                        const drawOverlay = document.getElementById('draw-overlay');
                        if (drawOverlay) {
                            drawOverlay.style.display = 'flex';
                            const retryDrawBtn = document.getElementById('retry-draw-btn');
                            if (retryDrawBtn) {
                                retryDrawBtn.onclick = () => {
                                    drawOverlay.style.display = 'none';
                                    createBoard(); // ゲームを再開
                                };
                            }
                        }
                    }
                }
            } else if (!isPlayerTurn) {
                // COMが当てた場合はもう一度COMのターン
                setTimeout(comTurn, 800);
            }
        }, 600);
    }

    function unflipCards() {
        setTimeout(() => {
            flippedCards.forEach(card => {
                card.classList.remove('flipped');
            });
            resetBoard();
            
            // ターン交代
            isPlayerTurn = !isPlayerTurn;
            updateTurnDisplay();

            if (!isPlayerTurn) {
                setTimeout(comTurn, 800);
            }
        }, 1500); // 不一致の場合、カードを開けておく時間を1.5秒に設定
    }

    function comTurn() {
        if (isPaused) return;
        
        const availableCards = Array.from(document.querySelectorAll('.card:not(.flipped):not(.matched)'));
        if (availableCards.length < 2) return;

        // 1枚目を選択
        const card1 = availableCards.splice(Math.floor(Math.random() * availableCards.length), 1)[0];
        flipCard(card1);

        // 2枚目を選択
        setTimeout(() => {
            const card2 = availableCards[Math.floor(Math.random() * availableCards.length)];
            flipCard(card2);
        }, 1000);
    }

    function startConfetti() {
        const overlay = document.getElementById('clear-overlay');
        const colors = ['#fcf6ba', '#bf953f', '#fbf5b7', '#aa771c', '#ffffff'];
        // 上級（26枚）ならより豪華に（150個）、中級なら80個
        const count = cardCount === 26 ? 150 : 80;

        for (let i = 0; i < count; i++) {
            const piece = document.createElement('div');
            piece.className = 'confetti-piece';
            piece.style.left = Math.random() * 100 + '%';
            piece.style.width = (Math.random() * 10 + 5) + 'px';
            piece.style.height = (Math.random() * 10 + 5) + 'px';
            piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
            piece.style.animationDuration = (Math.random() * 3 + 2) + 's';
            piece.style.animationDelay = Math.random() * 2 + 's';
            overlay.appendChild(piece);
        }
    }

    function createSparkles() {
        const bg = document.getElementById('victory-bg');
        bg.innerHTML = '';
        for (let i = 0; i < 50; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'sparkle';
            const size = Math.random() * 5 + 2;
            sparkle.style.width = `${size}px`;
            sparkle.style.height = `${size}px`;
            sparkle.style.left = `${Math.random() * 100}%`;
            sparkle.style.top = `${Math.random() * 100}%`;
            sparkle.style.setProperty('--duration', `${Math.random() * 2 + 1}s`);
            sparkle.style.animationDelay = `${Math.random() * 2}s`;
            bg.appendChild(sparkle);
        }
    }

    function updateScoreDisplay() {
        document.getElementById('player-score').innerText = `YOU: ${playerScore}`;
        document.getElementById('com-score').innerText = `COM: ${comScore}`;
    }

    function updateTurnDisplay() {
        document.getElementById('player-score').classList.toggle('active', isPlayerTurn);
        document.getElementById('com-score').classList.toggle('active', !isPlayerTurn);
    }

    function resetBoard() {
        [flippedCards, lockBoard] = [[], false];
    }

    // ゲームコントロールの初期化
    function initControls() {
        const startBtn = document.getElementById('game-start-btn');
        const pauseBtn = document.getElementById('game-pause-btn');
        const helpBtn = document.getElementById('game-help-btn');
        const topHelpBtn = document.getElementById('top-help-btn');
        const clearHelpBtn = document.getElementById('clear-help-btn');
        const modal = document.getElementById('help-modal');
        const modalClose = document.querySelector('.modal-close');

        if (startBtn && board) startBtn.addEventListener('click', () => {
            createBoard();
            isPaused = false;
            if (pauseBtn) pauseBtn.innerText = '一時停止';
            board.style.opacity = '1';
            
            // クリア画面が表示されている場合は隠す
            const overlay = document.getElementById('clear-overlay');
            if (overlay) overlay.style.display = 'none';
        });

        if (pauseBtn) pauseBtn.addEventListener('click', () => {
            isPaused = !isPaused;
            pauseBtn.innerText = isPaused ? '再開' : '一時停止';
            board.style.opacity = isPaused ? '0.3' : '1';
        });

        // モーダルの外側（背景）をクリックして閉じる
        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) modal.close();
            });
        }

        // 難易度選択ラジオボタンの初期化とイベント設定
        const difficultyRadios = document.querySelectorAll('input[name="difficulty"]');
        difficultyRadios.forEach(radio => {
            // 現在の難易度(cardCount)に一致するボタンをチェック状態にする
            if (parseInt(radio.value) === cardCount) {
                radio.checked = true;
            }
            // 変更されたらURLパラメータを更新してリロード
            radio.addEventListener('change', (e) => {
                location.href = `index _game.html?cards=${e.target.value}`;
            });
        });
    }

    initControls();
    if (board) {
        createBoard();
    }
});

const startBtn = document.getElementById('start-button');
if (startBtn) {
    startBtn.addEventListener('click', () => {
        location.href = 'index _game.html';
    });
}
