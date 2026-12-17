const cats = [
  { name: "oiia cat", img: "1.jpg", sound: "1.mp3", freq: 320, unlockCost: 0 },
  { name: "cool cat", img: "2.jpg", sound: "2.mp3", freq: 380, unlockCost: 200 },
  { name: "beluga cat", img: "3.jpg", sound: "3.mp3", freq: 440, unlockCost: 1000 },
  { name: "clapping cat", img: "4.jpg", sound: "4.mp3", freq: 520, unlockCost: 5000 },
  { name: "mittens cat", img: "5.jpg", sound: "5.mp3", freq: 600, unlockCost: 20000 }
];

const bgColors = [
  { id: "orange", name: "🍊 Классический оранжевый", hex: "#ff7b00", cost: 0 },
  { id: "purple", name: "🔮 Фиолетовый неон", hex: "#7b2cbf", cost: 300 },
  { id: "mint", name: "🌿 Мятный чилл", hex: "#2a9d8f", cost: 800 },
  { id: "night", name: "🌌 Ночной космос", hex: "#1d3557", cost: 2000 }
];

const bgIcons = [
  { id: "pattern-cat", name: "🐱 Головы котиков", cost: 0 },
  { id: "pattern-fish", name: "🐟 Вкусные рыбки", cost: 400 },
  { id: "pattern-paw", name: "🐾 Кошачьи лапки", cost: 1000 },
  { id: "pattern-chess", name: "🏁 Шахматная доска", cost: 0, secret: true }
];

let state = {
  score: 0,
  totalClicks: 0,
  clickPower: 1,
  autoCps: 0,
  costs: { click1: 10, click5: 100, auto1: 50, auto5: 250 },
  unlockedIndex: 0,
  currentCatIndex: 0,
  ownedColors: ["orange"],
  activeColor: "orange",
  ownedIcons: ["pattern-cat"],
  activeIcon: "pattern-cat"
};

const saved = localStorage.getItem("catClickerSave_v1");
if (saved) {
  try { state = { ...state, ...JSON.parse(saved) }; } catch (e) {}
}

function saveGame() {
  localStorage.setItem("catClickerSave_v1", JSON.stringify(state));
}

function resetGame() {
  if (confirm("Точно сбросить весь прогресс и начать заново?")) {
    localStorage.removeItem("catClickerSave_v1");
    location.reload();
  }
}

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playCatSound() {
  const cat = cats[state.currentCatIndex];
  const audio = new Audio(cat.sound);
  audio.volume = 0.6;
  audio.play().catch(() => {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(cat.freq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(cat.freq * 1.4, audioCtx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
  });
}

const catImg = document.getElementById("cat-img");
const clickArea = document.getElementById("click-area");

clickArea.addEventListener("pointerdown", (e) => {
  state.score += state.clickPower;
  state.totalClicks++;
  playCatSound();
  catImg.classList.add("clicked");
  setTimeout(() => catImg.classList.remove("clicked"), 110);
  spawnFloatingText(e.clientX, e.clientY, `+${state.clickPower}`);
  saveGame();
  updateUI();
});

function spawnFloatingText(x, y, text) {
  const el = document.createElement("div");
  el.className = "floating-num";
  el.textContent = text;
  el.style.left = (x - 15) + "px";
  el.style.top = (y - 20) + "px";
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 800);
}

function nextRoundPrice(current) {
  if (current < 50) return current + 10;
  if (current < 200) return current + 25;
  if (current < 1000) return Math.round((current * 1.35) / 50) * 50;
  return Math.round((current * 1.35) / 100) * 100;
}

function buyUpgrade(type) {
  const cost = state.costs[type];
  if (state.score < cost) return;
  state.score -= cost;
  if (type === "click1") state.clickPower += 1;
  if (type === "click5") state.clickPower += 5;
  if (type === "auto1") state.autoCps += 1;
  if (type === "auto5") state.autoCps += 5;
  state.costs[type] = nextRoundPrice(cost);
  saveGame();
  updateUI();
}

function unlockNextCat() {
  if (state.unlockedIndex < cats.length - 1) {
    const nextCost = cats[state.unlockedIndex + 1].unlockCost;
    if (state.score >= nextCost) {
      state.score -= nextCost;
      state.unlockedIndex++;
      if (state.unlockedIndex === 4 && !state.ownedIcons.includes("pattern-chess")) {
        state.ownedIcons.push("pattern-chess");
        state.activeIcon = "pattern-chess";
        applyTheme();
      }
      selectCat(state.unlockedIndex);
    }
  }
}

function selectCat(index) {
  if (index > state.unlockedIndex) return;
  state.currentCatIndex = index;
  catImg.src = cats[index].img;
  document.getElementById("cat-title").textContent = cats[index].name;
  saveGame();
  updateUI();
}

function switchShopTab(tab) {
  document.getElementById("tab-upgrades").classList.toggle("active", tab === "upgrades");
  document.getElementById("tab-style").classList.toggle("active", tab === "style");
  document.getElementById("view-upgrades").style.display = tab === "upgrades" ? "flex" : "none";
  document.getElementById("view-style").style.display = tab === "style" ? "flex" : "none";
}

function buyOrSelectColor(colorObj) {
  if (state.ownedColors.includes(colorObj.id)) {
    state.activeColor = colorObj.id;
  } else if (state.score >= colorObj.cost) {
    state.score -= colorObj.cost;
    state.ownedColors.push(colorObj.id);
    state.activeColor = colorObj.id;
  }
  applyTheme();
  saveGame();
  updateUI();
}

function buyOrSelectIcon(iconObj) {
  if (state.ownedIcons.includes(iconObj.id)) {
    state.activeIcon = iconObj.id;
  } else if (state.score >= iconObj.cost) {
    state.score -= iconObj.cost;
    state.ownedIcons.push(iconObj.id);
    state.activeIcon = iconObj.id;
  }
  applyTheme();
  saveGame();
  updateUI();
}

function applyTheme() {
  const colorObj = bgColors.find(c => c.id === state.activeColor) || bgColors[0];
  document.documentElement.style.setProperty("--bg-color", colorObj.hex);
  document.getElementById("bg-pattern").className = "bg-pattern " + state.activeIcon;
}

function renderStyleShop() {
  const colorsContainer = document.getElementById("colors-list");
  colorsContainer.innerHTML = "";
  bgColors.forEach(c => {
    const owned = state.ownedColors.includes(c.id);
    const active = state.activeColor === c.id;
    const btn = document.createElement("button");
    btn.className = "btn" + (active ? " equipped" : "");
    btn.disabled = !owned && state.score < c.cost;
    btn.innerHTML = `<span class="btn-title">${c.name}</span><span class="btn-desc">${active ? "✅ Выбрано" : owned ? "Куплено (выбрать)" : "Цена: " + c.cost + " мур-очков"}</span>`;
    btn.onclick = () => buyOrSelectColor(c);
    colorsContainer.appendChild(btn);
  });

  const iconsContainer = document.getElementById("icons-list");
  iconsContainer.innerHTML = "";
  bgIcons.forEach(ic => {
    const unlockedByCat = !ic.secret || state.unlockedIndex >= 4;
    if (ic.secret && unlockedByCat && !state.ownedIcons.includes(ic.id)) {
      state.ownedIcons.push(ic.id);
    }
    const owned = state.ownedIcons.includes(ic.id);
    const active = state.activeIcon === ic.id;
    const btn = document.createElement("button");
    btn.className = "btn" + (active ? " equipped" : "");
    btn.disabled = !unlockedByCat || (!owned && state.score < ic.cost);
    
    let descText = active ? "✅ Выбрано" : owned ? "Открыто (выбрать)" : `Цена: ${ic.cost} мур-очков`;
    if (!unlockedByCat) descText = "🔒 Открой 5-го кота (Mittens Cat)";

    btn.innerHTML = `<span class="btn-title">${ic.name}</span><span class="btn-desc">${descText}</span>`;
    btn.onclick = () => buyOrSelectIcon(ic);
    iconsContainer.appendChild(btn);
  });
}

function renderTabs() {
  const container = document.getElementById("cat-tabs");
  container.innerHTML = "";
  cats.forEach((cat, idx) => {
    const btn = document.createElement("button");
    btn.textContent = idx + 1;
    btn.className = "cat-tab" + (idx === state.currentCatIndex ? " active" : "") + (idx > state.unlockedIndex ? " locked" : "");
    btn.onclick = () => selectCat(idx);
    container.appendChild(btn);
  });
}

function updateUI() {
  document.getElementById("stat-score").textContent = Math.floor(state.score);
  document.getElementById("stat-power").textContent = state.clickPower;
  document.getElementById("stat-cps").textContent = state.autoCps;
  document.getElementById("stat-clicks").textContent = state.totalClicks;

  document.getElementById("cost-click1").textContent = `Цена: ${state.costs.click1} мур-очков`;
  document.getElementById("cost-click5").textContent = `Цена: ${state.costs.click5} мур-очков`;
  document.getElementById("cost-auto1").textContent = `Цена: ${state.costs.auto1} мур-очков`;
  document.getElementById("cost-auto5").textContent = `Цена: ${state.costs.auto5} мур-очков`;

  document.getElementById("btn-click-1").disabled = state.score < state.costs.click1;
  document.getElementById("btn-click-5").disabled = state.score < state.costs.click5;
  document.getElementById("btn-auto-1").disabled = state.score < state.costs.auto1;
  document.getElementById("btn-auto-5").disabled = state.score < state.costs.auto5;

  const btnNextCat = document.getElementById("btn-next-cat");
  const nextLabel = document.getElementById("next-cat-label");
  const progressFill = document.getElementById("progress-fill");

  if (state.unlockedIndex < cats.length - 1) {
    const nextCost = cats[state.unlockedIndex + 1].unlockCost;
    document.getElementById("cost-cat").textContent = `Цена: ${nextCost} мур-очков`;
    btnNextCat.disabled = state.score < nextCost;
    nextLabel.textContent = `До кота «${cats[state.unlockedIndex + 1].name}»: ${nextCost}`;
    progressFill.style.width = Math.min(100, (state.score / nextCost) * 100) + "%";
    document.getElementById("mob-next-cat-label").textContent = nextLabel.textContent;
    document.getElementById("mob-progress-fill").style.width = progressFill.style.width;
  } else {
    document.getElementById("cost-cat").textContent = "Все коты открыты!";
    btnNextCat.disabled = true;
    nextLabel.textContent = "Максимальный уровень котиков!";
    progressFill.style.width = "100%";
  }

  renderTabs();
  renderStyleShop();
}

setInterval(() => {
  if (state.autoCps > 0) {
state.score += state.autoCps;
saveGame();
updateUI();
}
}, 1000);
applyTheme();
selectCat(state.currentCatIndex);
function switchMobilePanel(panel) {
  const isShop = panel === "shop";
  const alreadyOpen = document.body.classList.contains(isShop ? "mob-shop-open" : "mob-stats-open");

  document.body.classList.remove("mob-shop-open", "mob-stats-open");
  document.getElementById("nav-shop").classList.remove("active");
  document.getElementById("nav-stats").classList.remove("active");

  if (!alreadyOpen) {
    document.body.classList.add(isShop ? "mob-shop-open" : "mob-stats-open");
    document.getElementById(isShop ? "nav-shop" : "nav-stats").classList.add("active");
  }
}
