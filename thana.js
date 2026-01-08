document.addEventListener('DOMContentLoaded', async () => {
    const TILE_SIZE = 40;
    const GRID_WIDTH = 15;
    const GRID_HEIGHT = 15;
    const TURN_INCOME = 1000;

    // DOM Elements
    const gameBoard = document.getElementById('game-board');
    const unitInfo = document.getElementById('unit-info');
    const turnInfo = document.getElementById('turn-info');
    const resourceInfo = document.getElementById('resource-info');
    const endTurnButton = document.getElementById('end-turn-button');
    const buyInfantryButton = document.getElementById('buy-infantry');
    const buyTankButton = document.getElementById('buy-tank');
    const buyAirplaneButton = document.getElementById('buy-airplane');
    const launchAirplaneButton = document.getElementById('launch-airplane');
    const buildAirportButton = document.getElementById('build-airport');
    const modalTitle = document.getElementById('modal-title');
    const gameOverModal = document.getElementById('game-over-modal');
    const restartGameBtn = document.getElementById('restart-game-btn');
    const exitMissionButton = document.getElementById('exit-mission-button');
    const exitConfirmModal = document.getElementById('exit-confirm-modal');
    const confirmExitYes = document.getElementById('confirm-exit-yes');
    const confirmExitNo = document.getElementById('confirm-exit-no');

    let UNIT_TYPES = {};
    const mapLayouts = {
        'map1': "M,P,M,F,F,F,P,P,P,P,P,P,P,P,M,P,P,P,F,F,F,F,P,M,P,P,P,P,P,P,P,M,P,P,P,P,P,P,P,P,P,P,P,P,M,P,P,P,P,D,D,P,P,P,D,D,P,P,P,P,P,P,P,P,P,F,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,M,D,D,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,D,D,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,F,P,P,P,P,P,P,D,M,P,D,P,P,P,M,P,M,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,M,P,P,P,P,P,M,P,P,P,P,M,P,P,P,P,P,P,M,P,P,P,P,P,P,P,P,P,P,P,P,P,P,M,P,P,P,P,P,P,P,P,P,P,P,P,F,F,P,P,P,P,P,P,P,D,P,P,M,P,P,P,F,F,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,M,P,P,P,P,P,P,P,P,P,P,M",
        'map7': "M,M,M,M,P,P,P,P,P,P,P,M,M,M,M,M,H,P,P,P,F,F,F,F,F,P,P,P,H,M,M,P,P,P,P,P,P,P,P,P,P,P,P,P,M,M,P,F,F,P,P,M,M,M,P,P,F,F,P,M,M,P,F,P,P,P,P,P,P,P,P,P,F,P,M,M,P,P,P,P,P,P,P,P,P,P,P,P,P,P,M,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,F,F,P,P,P,P,P,P,P,F,F,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,P,M,P,P,P,P,P,P,P,P,P,P,P,P,P,M,M,P,F,P,P,P,P,P,P,P,P,F,P,M,M,P,F,F,P,P,M,M,M,P,P,F,F,P,M,M,P,P,P,P,P,P,P,P,P,P,P,P,P,M,M,H,P,P,P,F,F,F,F,F,P,P,P,H,M,M,M,M,M,P,P,P,P,P,P,P,M,M,M,M"
    };

    const gameState = {
        gameMode: 'pve',
        setupPhase: null, // Can be 'hq_placement'
        currentPlayer: 'player1',
        selectedUnit: null,
        buildMode: null, // e.g., 'airport'
        units: [],
        map: [],
        player1Resources: 3000, // More starting resources
        player2Resources: 3000,
        gameOver: false,
        nextUnitId: 0,
        highlightedTiles: { move: [], attack: [], build: [], hqPlacement: [] }
    };

    function getQueryParam(param) {
        const urlParams = new URLSearchParams(window.location.search);
        return urlParams.get(param);
    }
    
    async function init() {
        try {
            const response = await fetch('/api/units');
            if (!response.ok) throw new Error('Could not load unit data from server!');
            const data = await response.json();
            
            UNIT_TYPES = data.units.reduce((acc, unit) => {
                acc[unit.type] = {
                    ...unit,
                    hp: parseInt(unit.hp, 10),
                    attack: parseInt(unit.attack, 10),
                    move: parseInt(unit.move, 10),
                    range: parseInt(unit.range, 10),
                    cost: parseInt(unit.cost, 10),
                    bounty: parseInt(unit.bounty, 10)
                };
                return acc;
            }, {});

            gameState.gameMode = getQueryParam('mode') || 'pve';
            const mapId = getQueryParam('map') || 'random'; // Change default map to 'random'
            generateMap(mapId); 

            // --- NEW: Initialize HQ Placement Phase ---
            gameState.setupPhase = 'hq_placement';
            calculateValidHQTiles();
            endTurnButton.disabled = true; // Disable during setup
            render(); // Initial render for placement
            // Note: startTurn() is no longer called here. It's called after setup is complete.
            
            gameBoard.addEventListener('click', handleBoardClick);
            endTurnButton.addEventListener('click', endTurn);
            
            // Unit purchasing listeners
            buyInfantryButton.addEventListener('click', () => buyUnitFromSelectedStructure('infantry'));
            buyTankButton.addEventListener('click', () => buyUnitFromSelectedStructure('tank'));
            buyAirplaneButton.addEventListener('click', () => buyUnitFromSelectedStructure('airplane'));
            launchAirplaneButton.addEventListener('click', () => launchAirplaneFromSelectedAirport());

            buildAirportButton.addEventListener('click', () => enterBuildMode('airport'));
            restartGameBtn.addEventListener('click', () => window.location.reload());

            // Exit mission listeners
            exitMissionButton.addEventListener('click', () => {
                exitConfirmModal.classList.remove('hidden');
            });

            confirmExitNo.addEventListener('click', () => {
                exitConfirmModal.classList.add('hidden');
            });

            confirmExitYes.addEventListener('click', () => {
                window.location.href = 'main_menu.html';
            });

        } catch (error) {
            console.error("Failed to initialize game:", error);
            document.body.innerHTML = `<div style="color: red; text-align: center; padding: 50px;"><h1>Error</h1><p>${error.message}</p><p>Please make sure the server is running.</p></div>`;
        }
    }
    
    function createUnit(type, owner, x, y) {
        const unitData = UNIT_TYPES[type];
        if (!unitData) return null;
        const newUnit = {
            id: gameState.nextUnitId++, type, owner, x, y,
            hp: unitData.hp, maxHp: unitData.hp, attack: unitData.attack,
            move: unitData.move, range: unitData.range,
            canMove: true, canAttack: true,
        };
        if (type === 'airport') {
            newUnit.dockedUnits = [];
            newUnit.reloadCooldown = 0;
        }
        gameState.units.push(newUnit);
        return newUnit;
    }

    function buyUnitFromSelectedStructure(type) {
        const owner = gameState.currentPlayer;
        const structure = gameState.selectedUnit;

        if (!structure) {
            alert("Please select a building to produce units.");
            return;
        }

        const unitInfo = UNIT_TYPES[type];
        if (!unitInfo) {
            console.error(`Unknown unit type: ${type}`);
            return;
        }

        const canProduce = (structure.type === 'hq' && (type === 'infantry' || type === 'tank')) ||
                           (structure.type === 'airport' && type === 'airplane');

        if (!canProduce) {
            alert(`The selected ${structure.type} cannot produce ${type}s.`);
            return;
        }

        buildStructure(type, structure.x, structure.y, true);
    }

    function buildStructure(type, x, y, isUnitFromHQ = false) {
        const owner = gameState.currentPlayer;
        const structureData = UNIT_TYPES[type];
        let resources = (owner === 'player1') ? gameState.player1Resources : gameState.player2Resources;

        if (resources < structureData.cost) {
            alert("Not enough resources!");
            return false;
        }
        
        let deployTile;
        if(isUnitFromHQ) {
            deployTile = [[0,1],[0,-1],[1,0],[-1,0]]
                .map(([dx, dy]) => ({ x: x + dx, y: y + dy }))
                .find(pos => pos.x >= 0 && pos.x < GRID_WIDTH && pos.y >= 0 && pos.y < GRID_HEIGHT && !getUnitAt(pos.x, pos.y));
        } else {
            deployTile = {x, y};
        }
        
        if (deployTile) {
            if (owner === 'player1') gameState.player1Resources -= structureData.cost;
            else gameState.player2Resources -= structureData.cost;
            
            const newUnit = createUnit(type, owner, deployTile.x, deployTile.y);
            if(newUnit) { // New units/buildings can't act on the turn they are built
                newUnit.canMove = false;
                newUnit.canAttack = false;
            }
            exitBuildMode();
            return true;
        } else {
            if(isUnitFromHQ) alert("No space to deploy unit near HQ!");
            else alert("Cannot build on this tile!");
            return false;
        }
    }

    function enterBuildMode(structureType) {
        deselectUnit();
        gameState.buildMode = structureType;
        calculateValidBuildTiles();
        render();
    }

    function exitBuildMode() {
        gameState.buildMode = null;
        gameState.highlightedTiles.build = [];
        render();
    }

    function calculateValidBuildTiles() {
        gameState.highlightedTiles.build = [];
        if (!gameState.buildMode) return;

        if (gameState.buildMode === 'airport') {
            const playerHQ = gameState.units.find(u => u.owner === gameState.currentPlayer && u.type === 'hq');
            if (!playerHQ) return; // Should not happen, but good practice

            const MAX_DISTANCE = 10;

            for(let y = 0; y < GRID_HEIGHT; y++) {
                for(let x = 0; x < GRID_WIDTH; x++) {
                    const distance = Math.abs(x - playerHQ.x) + Math.abs(y - playerHQ.y);
                    if (distance <= MAX_DISTANCE && gameState.map[y][x].terrain === 'plains' && !getUnitAt(x, y)) {
                        gameState.highlightedTiles.build.push({x, y});
                    }
                }
            }
        } else { // Keep original logic for other potential build modes
            for(let y = 0; y < GRID_HEIGHT; y++) {
                for(let x = 0; x < GRID_WIDTH; x++) {
                    if (gameState.map[y][x].terrain === 'plains' && !getUnitAt(x, y)) {
                        gameState.highlightedTiles.build.push({x, y});
                    }
                }
            }
        }
    }
    
    function calculateValidHQTiles() {
        gameState.highlightedTiles.hqPlacement = [];
        for (let y = 0; y < GRID_HEIGHT; y++) {
            for (let x = 0; x < GRID_WIDTH; x++) {
                if (gameState.map[y][x].terrain === 'plains' && !getUnitAt(x, y)) {
                    gameState.highlightedTiles.hqPlacement.push({ x, y });
                }
            }
        }
    }

    function generateRandomMap(gridWidth, gridHeight, options = {}) {
        const {
            plainsProb = 0.6,
            forestProb = 0.2,
            mountainProb = 0.1,
            dirtProb = 0.1,
            hqBuffer = 2 // Ensure central area around HQs is clear
        } = options;

        const terrainTypes = [];
        for (let i = 0; i < plainsProb * 100; i++) terrainTypes.push('P');
        for (let i = 0; i < forestProb * 100; i++) terrainTypes.push('F');
        for (let i = 0; i < mountainProb * 100; i++) terrainTypes.push('M');
        for (let i = 0; i < dirtProb * 100; i++) terrainTypes.push('D');

        // Shuffle terrainTypes to ensure even distribution
        for (let i = terrainTypes.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [terrainTypes[i], terrainTypes[j]] = [terrainTypes[j], terrainTypes[i]];
        }

        let layout = [];
        for (let i = 0; i < gridWidth * gridHeight; i++) {
            layout.push(terrainTypes[Math.floor(Math.random() * terrainTypes.length)]);
        }

        // Basic playability rule: ensure a central area is mostly plains
        const centerX = Math.floor(gridWidth / 2);
        const centerY = Math.floor(gridHeight / 2);
        for (let y = centerY - hqBuffer; y <= centerY + hqBuffer; y++) {
            for (let x = centerX - hqBuffer; x <= centerX + hqBuffer; x++) {
                if (x >= 0 && x < gridWidth && y >= 0 && y < gridHeight) {
                    layout[y * gridWidth + x] = 'P'; // Force plains
                }
            }
        }

        return layout.join(',');
    }

    function generateMap(mapId = 'map1') { // Revert default mapId to map1 here, but init will override
        let layoutStr;
        if (mapId === 'random') {
            layoutStr = generateRandomMap(GRID_WIDTH, GRID_HEIGHT, {
                plainsProb: 0.6,
                forestProb: 0.2,
                mountainProb: 0.15, // Slightly more mountains
                dirtProb: 0.05
            });
            // Since it's random, we don't store it in mapLayouts permanently
        } else {
            layoutStr = mapLayouts[mapId] || mapLayouts['map1'];
        }
        
        const layout = layoutStr.split(',');
        const terrainKey = {'P':'plains','F':'forest','M':'mountain','D':'dirt','H':'hq'};
        gameState.map = [];
        for (let y=0; y<GRID_HEIGHT; y++) {
            const row = [];
            for (let x=0; x<GRID_WIDTH; x++) {
                row.push({ terrain: terrainKey[layout[y * GRID_WIDTH + x]] });
            }
            gameState.map.push(row);
        }
    }
    
    function startTurn() {
        if (gameState.gameOver) return;
        const player = gameState.currentPlayer;
        if (player === 'player1') gameState.player1Resources += TURN_INCOME;
        else if (gameState.gameMode === 'pve' || player === 'player2') gameState.player2Resources += TURN_INCOME;
        
        gameState.units.filter(u => u.owner === player).forEach(u => {
            u.canMove = true;
            u.canAttack = true;
            if (u.type === 'airport' && u.reloadCooldown > 0) {
                u.reloadCooldown--;
            }
        });
        
        endTurnButton.disabled = false;
        render();

        if (gameState.gameMode === 'pve' && player === 'player2') {
             endTurnButton.disabled = true;
             setTimeout(executeAITurn, 500);
        }
    }

    function endTurn() {
        if (gameState.gameOver) return;
        deselectUnit();
        exitBuildMode();
        gameState.currentPlayer = (gameState.currentPlayer === 'player1') ? 'player2' : 'player1';
        startTurn();
    }

    function findSafeBuildLocation(owner) {
        // Simple logic: find a plains tile that is not immediately adjacent to an enemy unit
        const opponent = owner === 'player1' ? 'player2' : 'player1';
        const opponentUnits = gameState.units.filter(u => u.owner === opponent);

        for (let y = 0; y < GRID_HEIGHT; y++) {
            for (let x = 0; x < GRID_WIDTH; x++) {
                const tile = gameState.map[y][x];
                const unitOnTile = getUnitAt(x, y);

                if (tile.terrain === 'plains' && !unitOnTile) {
                    let isSafe = true;
                    for (const enemy of opponentUnits) {
                        const distance = Math.abs(x - enemy.x) + Math.abs(y - enemy.y);
                        if (distance <= enemy.move + enemy.range) {
                            isSafe = false;
                            break;
                        }
                    }
                    if (isSafe) {
                        return { x, y };
                    }
                }
            }
        }
        return null; // No safe location found
    }
    
    function executeAITurn() {
        if (gameState.gameOver) return;
        const aiPlayer = 'player2';

        // --- 1. Production Phase ---
        const aiUnits = gameState.units.filter(u => u.owner === aiPlayer);
        const hasAirport = aiUnits.some(u => u.type === 'airport');
        const airplaneCount = aiUnits.filter(u => u.type === 'airplane').length;
        const tankCount = aiUnits.filter(u => u.type === 'tank').length;
        const hq = aiUnits.find(u => u.type === 'hq');

        // Build Airport if needed
        if (!hasAirport && gameState.player2Resources >= UNIT_TYPES['airport'].cost + UNIT_TYPES['airplane'].cost) {
            const safeSpot = findSafeBuildLocation(aiPlayer);
            if (safeSpot) {
                buildStructure('airport', safeSpot.x, safeSpot.y);
            }
        }

        // Build Units from structures
        const productionBuildings = aiUnits.filter(u => u.type === 'hq' || u.type === 'airport');
        productionBuildings.forEach(building => {
            if (building.type === 'airport' && airplaneCount < 3 && gameState.player2Resources >= UNIT_TYPES['airplane'].cost) {
                // Temporarily select the building to buy from it
                gameState.selectedUnit = building;
                buyUnitFromSelectedStructure('airplane');
                gameState.player2Resources -= UNIT_TYPES['airplane'].cost; // Manual deduction for AI
            } else if (building.type === 'hq') {
                if (tankCount < 5 && gameState.player2Resources >= UNIT_TYPES['tank'].cost) {
                    gameState.selectedUnit = building;
                    buyUnitFromSelectedStructure('tank');
                    gameState.player2Resources -= UNIT_TYPES['tank'].cost;
                } else if (gameState.player2Resources >= UNIT_TYPES['infantry'].cost) {
                    gameState.selectedUnit = building;
                    buyUnitFromSelectedStructure('infantry');
                    gameState.player2Resources -= UNIT_TYPES['infantry'].cost;
                }
            }
        });
        gameState.selectedUnit = null; // Deselect after production


        // --- 2. Combat Phase ---
        const activeAIUnits = gameState.units.filter(u => u.owner === aiPlayer && u.type !== 'hq' && u.type !== 'airport');
        const opponentUnits = gameState.units.filter(u => u.owner === 'player1');
        const playerHQ = opponentUnits.find(u => u.type === 'hq');
        
        if (opponentUnits.length === 0) {
            checkWinCondition('player1');
            return;
        }

        activeAIUnits.forEach((unit, index) => {
            setTimeout(() => {
                if (unit.hp <= 0 || gameState.gameOver) return;

                // Improved Targeting Logic
                let bestTarget = null;
                let maxScore = -Infinity;

                opponentUnits.forEach(target => {
                    if (target.hp <= 0) return;
                    
                    const distance = Math.abs(unit.x - target.x) + Math.abs(unit.y - target.y);
                    let score = 0;
                    const HQ_TARGET_BONUS = 5000;
                    const FINISH_HIM_BONUS = 2000;

                    // Base score on inverse distance
                    score += 1000 / (distance + 1);

                    // Massive bonus for targeting the HQ
                    if (target.type === 'hq') {
                        score += HQ_TARGET_BONUS;
                    }

                    // Bonus for finishing off a low-HP unit
                    if (target.hp <= unit.attack) {
                        score += FINISH_HIM_BONUS;
                    }

                    // General preference for weaker units
                    score += 1000 / (target.hp + 10);

                    if (score > maxScore) {
                        maxScore = score;
                        bestTarget = target;
                    }
                });

                // Override target to be player HQ if it's reachable in a few turns
                if (playerHQ) {
                     const distanceToHQ = Math.abs(unit.x - playerHQ.x) + Math.abs(unit.y - playerHQ.y);
                     if (distanceToHQ < unit.move * 3) {
                         bestTarget = playerHQ;
                     }
                }


                // Execute Action
                if (bestTarget) {
                    const distanceToTarget = Math.abs(unit.x - bestTarget.x) + Math.abs(unit.y - bestTarget.y);
                    if (distanceToTarget <= unit.range && unit.canAttack) {
                        attackUnit(unit, bestTarget);
                    } else if (unit.canMove) {
                        const moveTarget = findPath(unit, bestTarget);
                        if (moveTarget) {
                            moveUnit(unit, moveTarget.x, moveTarget.y, false);
                            // After moving, check if it can now attack
                            const newDistance = Math.abs(moveTarget.x - bestTarget.x) + Math.abs(moveTarget.y - bestTarget.y);
                            if (newDistance <= unit.range && unit.canAttack) {
                                attackUnit(unit, bestTarget);
                            }
                        }
                    }
                }
                render();
            }, index * 300); // Slightly faster AI turns
        });

        // End AI turn after all units have moved
        if (!gameState.gameOver) {
            setTimeout(endTurn, activeAIUnits.length * 300 + 500);
        }
    }

    function placeAI_HQ() {
        const player1HQ = gameState.units.find(u => u.owner === 'player1' && u.type === 'hq');
        
        let bestTile = null;

        if (!player1HQ) {
            console.error("AI cannot place HQ: Player 1 HQ not found. Placing randomly.");
            const randomIndex = Math.floor(Math.random() * gameState.highlightedTiles.hqPlacement.length);
            bestTile = gameState.highlightedTiles.hqPlacement[randomIndex];
        } else {
            let maxDistance = -1;
            gameState.highlightedTiles.hqPlacement.forEach(tile => {
                const distance = Math.abs(tile.x - player1HQ.x) + Math.abs(tile.y - player1HQ.y);
                if (distance > maxDistance) {
                    maxDistance = distance;
                    bestTile = tile;
                }
            });
        }
        
        createUnit('hq', 'player2', bestTile.x, bestTile.y);

        // End setup and start game
        gameState.setupPhase = null;
        gameState.highlightedTiles.hqPlacement = [];
        gameState.currentPlayer = 'player1'; // Game starts with Player 1's turn
        setTimeout(startTurn, 500); // Delay for effect
    }
    
    function handleBoardClick(event) {
        if (gameState.gameOver) return;
        const target = event.target.closest('.grid-cell');
        if (!target) return;
        const x = parseInt(target.dataset.x);
        const y = parseInt(target.dataset.y);

        // --- NEW: HQ Placement Logic ---
        if (gameState.setupPhase === 'hq_placement') {
            // In PVE mode, don't let user click for the AI
            if (gameState.gameMode === 'pve' && gameState.currentPlayer === 'player2') {
                return;
            }

            if (gameState.highlightedTiles.hqPlacement.some(t => t.x === x && t.y === y)) {
                createUnit('hq', gameState.currentPlayer, x, y);
                
                if (gameState.currentPlayer === 'player1') {
                    calculateValidHQTiles(); // Update valid tiles to prevent overlap
                    
                    if (gameState.gameMode === 'pve') {
                        // AI places its HQ automatically
                        render(); // Show Player 1's HQ
                        setTimeout(placeAI_HQ, 500); // AI places after a short delay
                    } else {
                        // Switch to Player 2 for their HQ placement in PVP
                        gameState.currentPlayer = 'player2';
                        render();
                    }
                } else { // This block is now only for PVP mode when it's player2's turn
                    // Player 2 has placed their HQ, start the game
                    gameState.setupPhase = null;
                    gameState.highlightedTiles.hqPlacement = [];
                    gameState.currentPlayer = 'player1';
                    startTurn();
                }
            }
            return; // Stop further processing during setup phase
        }
        // --- END NEW ---

        const unitOnTile = getUnitAt(x, y);

        if (gameState.buildMode) {
            if (gameState.highlightedTiles.build.some(t => t.x === x && t.y === y)) {
                buildStructure(gameState.buildMode, x, y);
            } else {
                exitBuildMode();
            }
            return;
        }

        if (gameState.gameMode === 'pve' && gameState.currentPlayer === 'player2') return;

        if (gameState.selectedUnit) {
            const opponent = (gameState.currentPlayer === 'player1') ? 'player2' : 'player1';
            if (isValidMove(x, y)) {
                moveUnit(gameState.selectedUnit, x, y);
            } else if (isValidAttack(x, y) && unitOnTile && unitOnTile.owner === opponent) {
                attackUnit(gameState.selectedUnit, unitOnTile);
            } else {
                deselectUnit();
                if (unitOnTile && unitOnTile.owner === gameState.currentPlayer) selectUnit(unitOnTile);
            }
        } else if (unitOnTile && unitOnTile.owner === gameState.currentPlayer) {
            selectUnit(unitOnTile);
        }
        render();
    }

    function attackUnit(attacker, target) {
        if (!attacker || !target || !attacker.canAttack || gameState.gameOver) return;
        target.hp -= attacker.attack;
        attacker.canAttack = false;
        attacker.canMove = false;
        
        if (target.hp <= 0) {
            const bounty = UNIT_TYPES[target.type]?.bounty || 0;
            if (bounty > 0) {
                if (attacker.owner === 'player1') gameState.player1Resources += bounty;
                else gameState.player2Resources += bounty;
            }
            if (target.type === 'hq') checkWinCondition(target.owner);
            gameState.units = gameState.units.filter(u => u.id !== target.id);
        }

        if (attacker.type === 'airplane') {
            const friendlyAirports = gameState.units.filter(u => u.owner === attacker.owner && u.type === 'airport');
            let nearestAirport = null;
            let minDistance = Infinity;

            friendlyAirports.forEach(airport => {
                const distance = Math.abs(attacker.x - airport.x) + Math.abs(attacker.y - airport.y);
                if (distance < minDistance) {
                    minDistance = distance;
                    nearestAirport = airport;
                }
            });

            if (nearestAirport) {
                nearestAirport.dockedUnits.push(attacker.type);
                nearestAirport.reloadCooldown = 2; 
                gameState.units = gameState.units.filter(u => u.id !== attacker.id);
                console.log(`Airplane ${attacker.id} returned to airport ${nearestAirport.id}. Airport is reloading.`);
            } else {
                console.error("Airplane attacked but could not find a friendly airport to return to!");
                // If no airport, the plane is lost
                gameState.units = gameState.units.filter(u => u.id !== attacker.id);
            }
        }

        if (gameState.selectedUnit && attacker.owner === gameState.currentPlayer) deselectUnit();
        render();
    }

    function checkWinCondition(defeatedPlayer) {
        if (gameState.gameOver) return;
        let winner = null;
        if (defeatedPlayer === 'player1') winner = 'Player 2';
        else if (defeatedPlayer === 'player2') winner = 'Player 1';

        if(winner) {
            gameState.gameOver = true;
            modalTitle.textContent = `${winner} WINS!`;
            gameOverModal.classList.remove('hidden');
            endTurnButton.disabled = true;
            deselectUnit();
        }
    }

    function selectUnit(unit) {
        if ((!unit.canMove && !unit.canAttack) || gameState.gameOver || gameState.buildMode) return;
        gameState.selectedUnit = unit;

        // Toggle buy buttons based on selected unit type
        if (unit.type === 'hq') {
            buyInfantryButton.classList.remove('hidden');
            buyTankButton.classList.remove('hidden');
            buyAirplaneButton.classList.add('hidden');
        } else if (unit.type === 'airport') {
            buyInfantryButton.classList.add('hidden');
            buyTankButton.classList.add('hidden');
            
            // Conditionally show Buy or Launch button for airports
            const canBuy = unit.reloadCooldown === 0 && unit.dockedUnits.length === 0;
            const canLaunch = unit.reloadCooldown === 0 && unit.dockedUnits.length > 0;

            buyAirplaneButton.classList.toggle('hidden', !canBuy);
            launchAirplaneButton.classList.toggle('hidden', !canLaunch);
        } else {
            // Hide all if it's not a production building
            buyInfantryButton.classList.add('hidden');
            buyTankButton.classList.add('hidden');
            buyAirplaneButton.classList.add('hidden');
            launchAirplaneButton.classList.add('hidden');
        }

        calculateHighlights();
    }

    function deselectUnit() {
        gameState.selectedUnit = null;
        // Hide all buy buttons
        buyInfantryButton.classList.add('hidden');
        buyTankButton.classList.add('hidden');
        buyAirplaneButton.classList.add('hidden');
        launchAirplaneButton.classList.add('hidden');
        gameState.highlightedTiles.move = [];
        gameState.highlightedTiles.attack = [];
    }
    
    function moveUnit(unit, x, y, isPlayer = true) {
        unit.x = x;
        unit.y = y;
        unit.canMove = false;
        if (isPlayer) deselectUnit();
    }

    function getUnitAt(x, y) {
        return gameState.units.find(u => u.x === x && u.y === y);
    }
    
    function isValidMove(x, y) {
        return gameState.highlightedTiles.move.some(tile => tile.x === x && tile.y === y);
    }
    function isValidAttack(x, y) {
        return gameState.highlightedTiles.attack.some(tile => tile.x === x && tile.y === y);
    }

    function findPath(unit, target) {
        const possibleMoves = [[0,1],[0,-1],[1,0],[-1,0]].map(([dx,dy]) => ({x: unit.x + dx, y: unit.y + dy}));
        let bestMove = null;
        let bestScore = -Infinity;
        for (const move of possibleMoves) {
            if (move.x < 0 || move.x >= GRID_WIDTH || move.y < 0 || move.y >= GRID_HEIGHT || getUnitAt(move.x, move.y)) continue;
            let score = - (Math.abs(move.x - target.x) + Math.abs(move.y - target.y));
            if (gameState.map[move.y][move.x].terrain === 'forest') score += 0.5;
            if (score > bestScore) {
                bestScore = score;
                bestMove = move;
            }
        }
        return bestMove;
    }

    function calculateHighlights() {
        const unit = gameState.selectedUnit;
        // Clear old highlights before recalculating, but do not call deselectUnit() which hides buttons.
        gameState.highlightedTiles.move = [];
        gameState.highlightedTiles.attack = [];

        if (!unit) return;

        const opponent = (unit.owner === 'player1') ? 'player2' : 'player1';
        if (unit.canMove) {
            let moveTiles = new Map();
            let queue = [[unit.x, unit.y, 0]];
            moveTiles.set(`${unit.x},${unit.y}`, 0);
            while(queue.length > 0) {
                let [cx, cy, cost] = queue.shift();
                if (cost >= unit.move) continue;
                [[0,1],[0,-1],[1,0],[-1,0]].forEach(([dx, dy]) => {
                    let nx = cx + dx; let ny = cy + dy;
                    
                    if (nx >= 0 && nx < GRID_WIDTH && ny >= 0 && ny < GRID_HEIGHT && !getUnitAt(nx, ny)) {
                        const targetTerrain = gameState.map[ny][nx].terrain; // Get terrain of target tile
                        let canTraverse = true;

                        // Movement restrictions based on terrain
                        if (targetTerrain === 'mountain') {
                            if (unit.type !== 'airplane') { // Only airplanes can traverse mountains
                                canTraverse = false;
                            }
                        }
                        // Add other terrain movement costs/restrictions here if needed (e.g., forest costs 2 move)

                        if (canTraverse) {
                            if ((moveTiles.get(`${nx},${ny}`) || Infinity) > cost + 1) {
                                 moveTiles.set(`${nx},${ny}`, cost + 1);
                                 queue.push([nx, ny, cost + 1]);
                            }
                        }
                    }
                });
            }
            gameState.highlightedTiles.move = Array.from(moveTiles.keys()).map(k => ({x: parseInt(k.split(',')[0]), y: parseInt(k.split(',')[1])}));
        }
        if (unit.canAttack) {
            gameState.units.forEach(targetUnit => {
                if (targetUnit.owner === opponent) {
                    if (Math.abs(unit.x - targetUnit.x) + Math.abs(unit.y - targetUnit.y) <= unit.range) {
                        gameState.highlightedTiles.attack.push({x: targetUnit.x, y: targetUnit.y});
                    }
                }
            });
        }
    }

    function render() {
        if (!gameBoard) return;
        gameBoard.innerHTML = '';
        
        const isAIsTurnInPVE = gameState.gameMode === 'pve' && gameState.currentPlayer === 'player2';

        if (gameState.setupPhase === 'hq_placement') {
            turnInfo.textContent = `Setup: ${gameState.currentPlayer.toUpperCase()}, place your HQ`;
            resourceInfo.textContent = ''; // Hide resources during setup
            endTurnButton.disabled = true;
            buyInfantryButton.disabled = true;
            buyTankButton.disabled = true;
            buyAirplaneButton.disabled = true;
            launchAirplaneButton.disabled = true;
            buildAirportButton.disabled = true;
        } else {
            const currentPlayerName = (gameState.gameMode === 'pvp' || gameState.currentPlayer === 'player1') ? gameState.currentPlayer.toUpperCase() : 'AI';
            turnInfo.textContent = `Turn: ${currentPlayerName}`;
            const currentResources = (gameState.currentPlayer === 'player1') ? gameState.player1Resources : gameState.player2Resources;
            resourceInfo.textContent = `Money: $${currentResources}`;
            endTurnButton.disabled = gameState.gameOver || isAIsTurnInPVE;
            buyInfantryButton.disabled = gameState.gameOver || isAIsTurnInPVE;
            buyTankButton.disabled = gameState.gameOver || isAIsTurnInPVE;
            buyAirplaneButton.disabled = gameState.gameOver || isAIsTurnInPVE;
            launchAirplaneButton.disabled = gameState.gameOver || isAIsTurnInPVE;
            buildAirportButton.disabled = gameState.gameOver || isAIsTurnInPVE;
        }


        gameState.map.forEach((row, y) => row.forEach((cell, x) => {
            const cellEl = document.createElement('div');
            cellEl.classList.add('grid-cell', cell.terrain);
            cellEl.dataset.x = x;
            cellEl.dataset.y = y;
            if (isValidMove(x, y)) cellEl.classList.add('valid-move');
            if (isValidAttack(x, y)) cellEl.classList.add('attack-range');
            if (gameState.highlightedTiles.build.some(t => t.x === x && t.y === y)) cellEl.classList.add('valid-build-tile');
            if (gameState.setupPhase === 'hq_placement' && gameState.highlightedTiles.hqPlacement.some(t => t.x === x && t.y === y)) {
                cellEl.classList.add('valid-hq-placement');
            }
            gameBoard.appendChild(cellEl);
        }));

        gameState.units.forEach(unit => {
            const unitEl = document.createElement('div');
            unitEl.classList.add('unit', unit.owner === 'player1' ? 'player1-unit' : 'player2-unit');
            if (unit.type === 'hq' || unit.type === 'airport') unitEl.classList.add('building');
            unitEl.classList.add(unit.type);
            
            unitEl.dataset.id = unit.id;
            const cellEl = gameBoard.querySelector(`[data-x='${unit.x}'][data-y='${unit.y}']`);

            if (gameState.selectedUnit && unit.id === gameState.selectedUnit.id) {
                unitEl.classList.add('selected');
            }
            if (!unit.canMove && !unit.canAttack) {
                unitEl.style.opacity = '0.6';
            }

            if (unit.type !== 'hq') {
                const healthBarContainer = document.createElement('div');
                healthBarContainer.className = 'health-bar-container';
                const healthBar = document.createElement('div');
                healthBar.className = 'health-bar';
                const healthPercent = (unit.hp / unit.maxHp) * 100;
                healthBar.style.width = `${healthPercent}%`;
                if (healthPercent < 30) healthBar.style.backgroundColor = '#e74c3c';
                else if (healthPercent < 60) healthBar.style.backgroundColor = '#f1c40f';
                healthBarContainer.appendChild(healthBar);
                unitEl.appendChild(healthBarContainer);
            }

            if(cellEl) cellEl.appendChild(unitEl);
        });
        
        if(gameState.selectedUnit) {
            const u = gameState.selectedUnit;
            unitInfo.innerHTML = `<p>Type: ${u.type}</p><p>HP: ${u.hp}/${u.maxHp}</p><p>Attack: ${u.attack}</p><p>Move: ${u.move}</p>`;
        } else {
            unitInfo.innerHTML = `<p>Type: None</p><p>HP: -</p><p>Attack: -</p><p>Move: -</p>`;
        }
    }
    
    
    function launchAirplaneFromSelectedAirport() {
        const airport = gameState.selectedUnit;
        if (!airport || airport.type !== 'airport' || airport.reloadCooldown > 0 || airport.dockedUnits.length === 0) {
            alert("Cannot launch from this airport now.");
            return;
        }

        const owner = gameState.currentPlayer;
        
        // Find an empty tile to deploy the airplane
        let deployTile = [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]]
            .map(([dx, dy]) => ({ x: airport.x + dx, y: airport.y + dy }))
            .find(pos => pos.x >= 0 && pos.x < GRID_WIDTH && pos.y >= 0 && pos.y < GRID_HEIGHT && !getUnitAt(pos.x, pos.y));
        
        if (deployTile) {
            const planeType = airport.dockedUnits.shift(); // Remove plane from dock
            const newPlane = createUnit(planeType, owner, deployTile.x, deployTile.y);
            if(newPlane) {
                newPlane.canMove = false; // Cannot move or attack on the turn it's launched
                newPlane.canAttack = false;
            }
            console.log(`Launched ${planeType} from airport ${airport.id}`);
            deselectUnit();
            render();
        } else {
            alert("No space to launch airplane near the airport!");
        }
    }

    init();
});
