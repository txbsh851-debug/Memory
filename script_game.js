document.addEventListener('DOMContentLoaded', () => {
    const board = document.getElementById('game-board');
    
    // URLパラメータからカード枚数を取得（デフォルト12枚）
    const params = new URLSearchParams(window.location.search);
    const cardCount = parseInt(params.get('cards')) || 12;

    // トランプのランクの定義 (A, 2-10, J, Q, K)
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    let symbols = [];
    // 必要なペア数分だけランクを選び、スート（マーク）を割り当ててペアを作成
    for (let i = 0; i < cardCount / 2; i++) {
        const rank = ranks[i];
        symbols.push({ rank: rank, icon: `♠${rank}`, color: 'black' });
        symbols.push({ rank: rank, icon: `♥${rank}`, color: 'red' });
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
            // card.innerText = '☆';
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
        const rank = card.dataset.rank;
        const suit = card.dataset.icon.charAt(0);
        card.innerHTML = `
            <div class="rank-top-right">${rank}</div>
            <div class="suit-center">${suit}</div>
            <div class="rank-bottom-left">${rank}</div>`;

        if (card.dataset.color === 'red') card.classList.add('red-card');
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
                    // プレイヤー勝利ならクリア画面を表示
                    const overlay = document.getElementById('clear-overlay');
                    
                    // 難易度に応じて特別クラスを付与（既存のクラスを一度削除してから付与）
                    overlay.classList.remove('beginner-clear', 'middle-clear', 'final-clear');
                    if (cardCount === 12) overlay.classList.add('beginner-clear');
                    else if (cardCount === 18) overlay.classList.add('middle-clear');
                    else if (cardCount === 26) overlay.classList.add('final-clear');

                    const title = overlay.querySelector('.clear-title');
                    const diffLabel = cardCount === 12 ? "初級" : (cardCount === 18 ? "中級" : "上級");
                    const bonusTitle = document.getElementById('bonus-title');
                    
                    title.innerText = `${diffLabel}クリア！`;
                    document.getElementById('final-player-score').innerText = `YOU: ${playerScore}`;
                    document.getElementById('final-com-score').innerText = `COM: ${comScore}`;

                    // ミスが0ならパーフェクト称号を表示
                    if (playerMisses === 0) {
                        bonusTitle.innerText = "✨ PERFECT! ✨";
                    } else {
                        bonusTitle.innerText = "";
                    }

                    overlay.style.display = 'flex';

                    // 次のステージボタンの制御
                    const nextBtn = document.getElementById('next-level-btn');
                    if (nextBtn) {
                        if (cardCount === 12) {
                            nextBtn.innerText = "中級に挑戦";
                            nextBtn.style.display = "inline-block";
                            nextBtn.onclick = () => location.href = 'index _game.html?cards=18';
                        } else if (cardCount === 18) {
                            nextBtn.innerText = "上級に挑戦";
                            nextBtn.style.display = "inline-block";
                            nextBtn.onclick = () => location.href = 'index _game.html?cards=26';
                        } else {
                            nextBtn.style.display = "none"; // 上級クリア時は非表示
                        }
                    }

                    // 全ての難易度で勝利時は紙吹雪を表示（初級は少し控えめに、中級以上は豪華に）
                    startConfetti();
                    createSparkles();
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
                        alert(`ゲーム終了！\n引き分けです！`);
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
                card.classList.remove('red-card');
                card.innerText = ''; // カードを元の状態に戻す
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
        const clearHelpBtn = document.getElementById('clear-help-btn');
        const modal = document.getElementById('help-modal');
        const modalClose = document.querySelector('.modal-close');

        if (startBtn) startBtn.addEventListener('click', () => {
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

        if (helpBtn) helpBtn.addEventListener('click', () => {
            modal.style.display = 'block';
        });

        if (clearHelpBtn) clearHelpBtn.addEventListener('click', () => {
            modal.style.display = 'block';
        });

        modalClose.addEventListener('click', () => {
            modal.style.display = 'none';
        });

        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });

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
    createBoard();
});


        document.getElementById('start-button').addEventListener('click', () => {
            // 難易度選択はゲーム画面で行うため、そのまま遷移します
            location.href = 'index _game.html';
        });
