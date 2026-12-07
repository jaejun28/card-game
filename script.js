const cardLibrary = [
  { id: "cut", name: "장미 일섬", type: "attack", cost: 1, value: 8, art: "✦", text: "피해 8" },
  { id: "stun", name: "빈혈 검격", type: "attack", cost: 2, value: 16, art: "†", text: "피해 16" },
  { id: "guard", name: "가시 성벽", type: "guard", cost: 1, value: 9, art: "♢", text: "방어 9" },
  { id: "parry", name: "연꽃 수호", type: "guard", cost: 2, value: 16, art: "❖", text: "방어 16" },
  { id: "draw", name: "잊힌 서약", type: "skill", cost: 1, value: 2, art: "♧", text: "카드 2장 뽑기" },
  { id: "drain", name: "붉은 흡수", type: "skill", cost: 1, value: 4, art: "♜", text: "피해 4 / 체력 4 회복" },
];

const enemies = [
  { name: "DIANNA", hp: 72, maxHp: 72, attack: 9, nameKo: "달의 수호자" },
  { name: "ORNN", hp: 90, maxHp: 90, attack: 11, nameKo: "철가시 병사" },
  { name: "SETT", hp: 82, maxHp: 82, attack: 12, nameKo: "꽃잎 투사" },
];

const state = {
  playerHp: 72,
  playerMaxHp: 72,
  playerBlock: 0,
  energy: 3,
  maxEnergy: 3,
  turn: 1,
  enemyIndex: 0,
  enemy: { ...enemies[0] },
  drawPile: [],
  discardPile: [],
  hand: [],
  locked: false,
  finished: false,
};

const $ = (selector) => document.querySelector(selector);
const playerPortrait = $(".portrait-player");
const enemyPortrait = $(".portrait-enemy");

function shuffle(cards) {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeDeck() {
  const deck = [];
  ["cut", "cut", "cut", "cut", "stun", "stun", "guard", "guard", "guard", "parry", "draw", "drain"].forEach((id) => {
    deck.push(cardLibrary.find((card) => card.id === id));
  });
  return shuffle(deck);
}

function drawCards(count) {
  for (let i = 0; i < count; i += 1) {
    if (state.drawPile.length === 0) {
      state.drawPile = shuffle([...state.discardPile]);
      state.discardPile = [];
    }
    if (state.drawPile.length === 0) break;
    const card = state.drawPile.pop();
    card._dealing = true;
    state.hand.push(card);
  }
  window.setTimeout(() => {
    const deck = $(".deck-status");
    deck.classList.remove("pulse");
    void deck.offsetWidth;
    deck.classList.add("pulse");
    window.setTimeout(() => deck.classList.remove("pulse"), 450);
  }, 0);
}

function updateUI(message) {
  $("#playerHp").style.width = `${(state.playerHp / state.playerMaxHp) * 100}%`;
  $("#enemyHp").style.width = `${(state.enemy.hp / state.enemy.maxHp) * 100}%`;
  $("#playerHpText").textContent = `${Math.max(0, state.playerHp)} / ${state.playerMaxHp}`;
  $("#enemyHpText").textContent = `${Math.max(0, state.enemy.hp)} / ${state.enemy.maxHp}`;
  $("#playerBlock").textContent = state.playerBlock;
  $("#enemyName").textContent = state.enemy.name;
  $("#roundLabel").textContent = `TURN ${state.turn}`;
  $("#turnLabel").textContent = state.finished ? "전투 종료" : state.locked ? "상대 차례" : "내 차례";
  $("#energyText").textContent = `${state.energy} / ${state.maxEnergy}`;
  $("#drawCount").textContent = state.drawPile.length;
  $("#discardCount").textContent = state.discardPile.length;
  $("#intentText").textContent = `공격 ${state.enemy.attack + ((state.turn - 1) % 3)}`;
  $("#endTurnButton").disabled = state.locked || state.finished;
  if (message) $("#message").textContent = message;
  renderHand();
}

function animate(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  window.setTimeout(() => element.classList.remove(className), 300);
}

function createCombatFx(className, portrait) {
  const frame = portrait.closest(".portrait-frame");
  const effect = document.createElement("div");
  effect.className = `combat-fx ${className}`;
  frame.appendChild(effect);
  window.setTimeout(() => effect.remove(), 650);
}

function renderHand() {
  const hand = $("#hand");
  hand.innerHTML = "";

  state.hand.forEach((card, index) => {
    const button = document.createElement("button");
    button.className = `card ${card.type}${card._dealing ? " card-deal" : ""}`;
    if (card._dealing) {
      button.style.animationDelay = `${index * 70}ms`;
      window.setTimeout(() => {
        card._dealing = false;
      }, 600 + index * 70);
    }
    button.disabled = state.locked || state.finished || card.cost > state.energy;
    button.innerHTML = `
      <span class="card-cost">${card.cost}</span>
      <span class="card-type">${card.type === "attack" ? "ATTACK" : card.type === "guard" ? "GUARD" : "SKILL"}</span>
      <span class="card-art">${card.art}</span>
      <strong class="card-name">${card.name}</strong>
      <small class="card-desc">${card.text}</small>
    `;
    button.addEventListener("click", () => playCard(index));
    hand.appendChild(button);
  });
}

function playCard(index) {
  if (state.locked || state.finished) return;

  const card = state.hand[index];
  if (!card || card.cost > state.energy) return;

  const button = $("#hand").children[index];
  if (button) button.classList.add("card-used");
  state.locked = true;

  window.setTimeout(() => {
    state.energy -= card.cost;
    state.hand.splice(index, 1);

    let message = "";
    if (card.type === "attack") {
      state.enemy.hp = Math.max(0, state.enemy.hp - card.value);
      animate(enemyPortrait, "enemy-hit");
      createCombatFx("fx-slash", enemyPortrait);
      message = `${card.name} — ${card.value} 피해`;
    } else if (card.type === "guard") {
      state.playerBlock += card.value;
      animate(playerPortrait, "player-block");
      createCombatFx("fx-block", playerPortrait);
      message = `${card.name} — 방어 ${card.value}`;
    } else if (card.id === "draw") {
      drawCards(card.value);
      message = `서약의 힘으로 카드 ${card.value}장 뽑기`;
    } else if (card.id === "drain") {
      state.enemy.hp = Math.max(0, state.enemy.hp - card.value);
      state.playerHp = Math.min(state.playerMaxHp, state.playerHp + card.value);
      animate(enemyPortrait, "enemy-hit");
      createCombatFx("fx-slash", enemyPortrait);
      createCombatFx("fx-heal", playerPortrait);
      message = `붉은 흡수 — 피해 ${card.value}, 회복 ${card.value}`;
    }

    state.discardPile.push(card);

    if (state.enemy.hp <= 0) {
      updateUI(`${state.enemy.name} 처치!`);
      window.setTimeout(winBattle, 450);
      return;
    }

    state.locked = false;
    updateUI(message);
  }, 280);
}

function endTurn() {
  if (state.locked || state.finished) return;
  state.locked = true;
  updateUI("카드를 버리고 적 차례");

  window.setTimeout(() => {
    const intent = state.enemy.attack + ((state.turn - 1) % 3);
    const blocked = Math.min(state.playerBlock, intent);
    const damage = intent - blocked;
    state.playerBlock = 0;
    state.playerHp = Math.max(0, state.playerHp - damage);
    animate(enemyPortrait, "enemy-lunge");
    if (blocked > 0) {
      animate(playerPortrait, "player-block");
      createCombatFx("fx-block", playerPortrait);
    } else {
      animate(playerPortrait, "player-hit");
    }

    if (state.playerHp <= 0) {
      updateUI(`방어를 뚫렸다 — 전투 패배`);
      window.setTimeout(loseBattle, 500);
      return;
    }

    state.discardPile.push(...state.hand);
    state.hand = [];
    state.turn += 1;
    state.energy = state.maxEnergy;
    state.locked = false;
    drawCards(5);
    updateUI(`적의 공격 ${intent} — 순수 피해 ${damage}`);
  }, 900);
}

function winBattle() {
  state.finished = true;
  updateUI(`${state.enemy.nameKo}를 쓰러뜨렸다!`);
  $("#resetButton").hidden = false;
  $("#resetButton").textContent = "다음 상대";
}

function loseBattle() {
  state.finished = true;
  updateUI("장미의 유령이 사라졌다...");
  $("#resetButton").hidden = false;
  $("#resetButton").textContent = "다시 도전";
}

function resetBattle() {
  if (state.enemy.hp <= 0) {
    state.enemyIndex = (state.enemyIndex + 1) % enemies.length;
  }
  state.enemy = { ...enemies[state.enemyIndex] };
  state.playerHp = state.playerMaxHp;
  state.playerBlock = 0;
  state.energy = state.maxEnergy;
  state.turn = 1;
  state.finished = false;
  state.locked = false;
  state.drawPile = makeDeck();
  state.discardPile = [];
  state.hand = [];
  drawCards(5);
  $("#resetButton").hidden = true;
  updateUI("새 덱과 함께 전투 시작!");
}

$("#endTurnButton").addEventListener("click", endTurn);
$("#resetButton").addEventListener("click", resetBattle);

function startGame() {
  state.drawPile = makeDeck();
  drawCards(5);
  updateUI("카드를 선택해 전투를 시작하세요");
}

startGame();
