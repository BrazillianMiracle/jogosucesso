// =================================================================
// GAME MONOLITHIC JAVASCRIPT - BANCO IMOBILIÁRIO
// Contém o Estado, UI, Lógica de Movimento e Lógica de Jogo
// =================================================================

// --- 1. ESTADO GLOBAL DO JOGO ---
const GAME_CONFIG = {
    BOARD_SIZE: 16, // Número total de casas no tabuleiro (4x4)
    GRID_DIMENSION: 4, // Dimensão do grid (4 linhas, 4 colunas)
    SQUARE_SIZE_PERCENT: 100 / 4, // 25% por casa
    TOKEN_SIZE: 30, // Tamanho em pixels do token do jogador
    ANIMATION_DURATION: 600, // ms
    START_PASS_BONUS: 400
};

const gameState = {
    money: 1500,
    position: 0,
    properties: new Set(), // Armazena as posições compradas (para simplificação)
    log: []
};

// --- 2. FUNÇÕES DE MANIPULAÇÃO DA INTERFACE (UI) ---

/**
 * Atualiza o display de dinheiro e posição.
 */
function updateUI() {
    document.getElementById('player-money').textContent = gameState.money.toFixed(0);
    document.getElementById('player-position').textContent = gameState.position;
}

/**
 * Adiciona uma mensagem ao log de transações.
 * @param {string} message - A mensagem a ser logada.
 * @param {string} type - 'credit' ou 'debit'.
 */
function logTransaction(message, type = 'info') {
    const logList = document.getElementById('transaction-log');
    const listItem = document.createElement('li');
    
    // Adiciona classe para estilização de crédito/débito
    listItem.classList.add(`log-${type}`);
    listItem.textContent = `[${gameState.position}] ${message}`;

    // Adiciona ao topo da lista
    logList.prepend(listItem); 
    
    // Mantém um log interno (opcional)
    gameState.log.unshift({ time: new Date().toLocaleTimeString(), message, type });
}

// --- 3. LÓGICA DO TABULEIRO (GAME BOARD) ---

/**
 * Mapeia a posição linear para coordenadas CSS (top/left) para o grid 4x4.
 * @param {number} position - Posição linear (0 a 15).
 * @returns {{left: string, top: string}} Coordenadas CSS em porcentagem.
 */
function getCoords(position) {
    let row = 0;
    let col = 0;
    const size = GAME_CONFIG.GRID_DIMENSION;

    // Lógica para um tabuleiro 4x4, percorrendo as bordas no sentido anti-horário
    if (position >= 0 && position <= 3) { // Linha de baixo (0 é o canto)
        row = size - 1;
        col = size - 1 - position;
    } else if (position >= 4 && position <= 6) { // Coluna esquerda
        col = 0;
        row = size - 2 - (position - 4);
    } else if (position >= 7 && position <= 9) { // Linha de cima
        row = 0;
        col = position - 7;
    } else if (position >= 10 && position <= 12) { // Coluna direita (volta)
        col = size - 1;
        row = 1 + (position - 10);
    } else { // Posições intermediárias (13, 14, 15) - Mapeadas para uma casa padrão.
        row = size - 1;
        col = size - 1; 
    }
    
    const top = `${row * GAME_CONFIG.SQUARE_SIZE_PERCENT}%`;
    const left = `${col * GAME_CONFIG.SQUARE_SIZE_PERCENT}%`;

    return { top, left };
}

/**
 * Move o token do jogador na interface.
 * @param {number} newPosition - A nova posição do jogador.
 */
function renderPlayerMove(newPosition) {
    const token = document.getElementById('player-token');
    const { top, left } = getCoords(newPosition);

    // Ajuste fino para centralizar o token no canto da "casa"
    const offset = `calc(${GAME_CONFIG.SQUARE_SIZE_PERCENT}% - ${GAME_CONFIG.TOKEN_SIZE}px)`; 

    token.style.top = `calc(${top} + ${offset})`;
    token.style.left = `calc(${left} + ${offset})`;
}

// --- 4. LÓGICA DE DADOS E MOVIMENTO (DICE & PLAYER) ---

/**
 * Simula a rolagem de dois dados.
 * @returns {number} O resultado total.
 */
function rollDice() {
    const die1 = Math.floor(Math.random() * 6) + 1;
    const die2 = Math.floor(Math.random() * 6) + 1;
    const total = die1 + die2;
    
    document.getElementById('dice-result').textContent = `${die1} + ${die2} = ${total}`;
    
    return total;
}

/**
 * Atualiza o estado da posição do jogador.
 * @param {number} steps - O número de passos a avançar.
 */
function movePlayer(steps) {
    const oldPosition = gameState.position;
    gameState.position = (gameState.position + steps) % GAME_CONFIG.BOARD_SIZE;
    
    // Verifica se passou pelo START (posição 0)
    if (gameState.position < oldPosition && steps > 0) {
        gameState.money += GAME_CONFIG.START_PASS_BONUS;
        logTransaction(`Passou pelo START e ganhou $${GAME_CONFIG.START_PASS_BONUS}!`, 'credit');
    }
}

// --- 5. LÓGICA DE TRANSAÇÃO E EVENTOS (BANK / GAME LOGIC) ---

const PROPERTIES = {
    4: { name: "Av. Ibiraquera", cost: 300, rent: 50, type: 'property' },
    7: { name: "Cassino Royal", fee: 200, type: 'casino' },
    12: { name: "Aeroporto", cost: 400, rent: 80, type: 'property' },
    15: { name: "Imposto de Luxo", fee: 150, type: 'tax' }
};

/**
 * Processa a ação ao cair em uma casa.
 * @param {number} position - Posição atual do jogador.
 */
function processLanding(position) {
    const messageDisplay = document.getElementById('game-message');
    const house = PROPERTIES[position];
    let message = `Você pousou na posição ${position}.`;

    if (!house) {
        messageDisplay.textContent = message;
        return;
    }

    switch (house.type) {
        case 'property':
            if (gameState.properties.has(position)) {
                // Se a casa já foi comprada, paga aluguel
                gameState.money -= house.rent;
                logTransaction(`Pagou aluguel de $${house.rent} na ${house.name}.`, 'debit');
                message = `💰 Você pagou $${house.rent} de aluguel na ${house.name}.`;
            } else if (gameState.money >= house.cost) {
                // Opção de compra
                gameState.money -= house.cost;
                gameState.properties.add(position);
                logTransaction(`Comprou ${house.name} por $${house.cost}.`, 'credit');
                message = `🏢 Parabéns! Você comprou a ${house.name} por $${house.cost}!`;
            } else {
                message = `A ${house.name} custa $${house.cost}, mas você não tem fundos para comprar.`;
            }
            break;

        case 'casino':
        case 'tax':
            gameState.money -= house.fee;
            logTransaction(`${house.name}: Pagou taxa de $${house.fee}.`, 'debit');
            message = `🚨 Caiu no ${house.name}! Você perdeu $${house.fee}.`;
            break;
            
        default:
            message = `Você pousou em ${house.name}.`;
    }

    messageDisplay.textContent = message;
    updateUI();
}

// --- 6. FUNÇÃO PRINCIPAL DO JOGO (GAME LOOP) ---

function handleTurn() {
    const rollBtn = document.getElementById('roll-dice-btn');
    rollBtn.disabled = true;
    
    const steps = rollDice();
    
    // 1. Move o jogador (atualiza o estado)
    movePlayer(steps);
    
    // 2. Renderiza o movimento com animação
    renderPlayerMove(gameState.position);

    // 3. Processa a lógica do turno APÓS a animação
    setTimeout(() => {
        processLanding(gameState.position);
        
        // Verifica se o jogador faliu
        if (gameState.money < 0) {
            document.getElementById('game-message').textContent = "❌ FALIU! O jogo acabou para você!";
            rollBtn.disabled = true;
        } else {
            rollBtn.disabled = false; // Habilita o botão
        }
    }, GAME_CONFIG.ANIMATION_DURATION + 100); 
}

// --- 7. INICIALIZAÇÃO DO JOGO (SETUP) ---

document.addEventListener('DOMContentLoaded', () => {
    // Inicializa o display
    updateUI(); 
    
    // Renderiza o token na posição inicial (posição 0)
    renderPlayerMove(gameState.position); 

    // Conecta o botão à função principal
    document.getElementById('roll-dice-btn').addEventListener('click', handleTurn);
    
    document.getElementById('game-message').textContent = "Bem-vindo ao Banco Imobiliário. Role os dados para começar a enriquecer!";
});