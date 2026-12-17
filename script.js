const cats = [
  { name: "oiia cat", img: "1.jpg", sound: "1.mp3", freq: 320, unlockCost: 0 },
  { name: "cool cat", img: "2.jpg", sound: "2.mp3", freq: 380, unlockCost: 200 },
  { name: "beluga cat", img: "3.jpg", sound: "3.mp3", freq: 440, unlockCost: 1000 },
  { name: "clapping cat", img: "4.jpg", sound: "4.mp3", freq: 520, unlockCost: 5000 },
  { name: "mittens cat", img: "5.jpg", sound: "5.mp3", freq: 600, unlockCost: 20000 },
  // Новые котики:
  { name: "angry cat", img: "6.jpg", sound: "6.mp3", unlockCost: 40000 },
  { name: "banana cat", img: "7.jpg", sound: "7.mp3", unlockCost: 100000 },
  { name: "maxwell cat", img: "8.jpg", sound: "8.mp3", unlockCost: 150000 },
  { name: "silly cat", img: "9.jpg", sound: "9.mp3", unlockCost: 300000 },
  { name: "nyan cat", img: "10.gif", sound: "10.mp3", unlockCost: 500000 }
];

const bgColors = [
  { id: "orange", name: "🍊 Классический оранжевый", hex: "#ff7b00", cost: 0 },
  { id: "purple", name: "🔮 Фиолетовый неон", hex: "#7b2cbf", cost: 300 },
  { id: "mint", name: "🌿 Мятный чилл", hex: "#2a9d8f", cost: 800 },
  { id: "night", name: "🌌 Ночной космос", hex: "#1d3557", cost: 2000 },
   { id: "nyan-space", name: "🌈 Космос Nyan Cat", hex: "#003366", cost: 0, secret: true }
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
   costs: {
    click1: 10,
    auto1: 50,
    click5: 100,
    auto5: 250,
    click25: 1000,
    auto25: 2000,
    click100: 8000,
    auto100: 15000
  },
  unlockedIndex: 0,
  currentCatIndex: 0,
  ownedColors: ["orange"],
  activeColor: "orange",
  ownedIcons: ["pattern-cat"],
  activeIcon: "pattern-cat"
};

const saved = localStorage.getItem("catClickerSave_v1");
if (saved) {
  try {
    const parsed = JSON.parse(saved);
    state = { ...state, ...parsed, costs: { ...state.costs, ...(parsed.costs || {}) } };
  } catch (e) {}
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
    
    // Волна высоты звука по кругу: 0, 1, 2, 3, 4, 3, 2, 1, 0...
    const cycle = state.currentCatIndex % 8;
    const waveStep = cycle <= 4 ? cycle : 8 - cycle;
    const currentFreq = 320 + waveStep * 60;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(currentFreq, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(currentFreq * 1.4, audioCtx.currentTime + 0.08);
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
  if (current < 250) return current + 25;
  if (current < 1000) return Math.round((current * 1.25) / 50) * 50;
  if (current < 10000) return Math.round((current * 1.25) / 100) * 100;
  return Math.round((current * 1.25) / 500) * 500;
}

function buyUpgrade(type) {
  const cost = state.costs[type];
  if (state.score < cost) return;
  state.score -= cost;
  if (type === "click1") state.clickPower += 1;
  if (type === "click5") state.clickPower += 5;
  if (type === "click25") state.clickPower += 25;
  if (type === "click100") state.clickPower += 100;
  if (type === "auto1") state.autoCps += 1;
  if (type === "auto5") state.autoCps += 5;
  if (type === "auto25") state.autoCps += 25;
  if (type === "auto100") state.autoCps += 100;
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
      if (state.unlockedIndex === cats.length - 1 && !state.ownedColors.includes("nyan-space")) {
        state.ownedColors.push("nyan-space");
        state.activeColor = "nyan-space";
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
  document.body.classList.toggle("nyan-space-bg", state.activeColor === "nyan-space");
  document.getElementById("bg-pattern").className = "bg-pattern " + state.activeIcon;
}

function renderStyleShop() {
   const colorsContainer = document.getElementById("colors-list");
  colorsContainer.innerHTML = "";
  bgColors.forEach(c => {
    const unlockedByCat = !c.secret || state.unlockedIndex >= cats.length - 1;
    if (c.secret && unlockedByCat && !state.ownedColors.includes(c.id)) {
      state.ownedColors.push(c.id);
    }
    const owned = state.ownedColors.includes(c.id);
    const active = state.activeColor === c.id;
    const btn = document.createElement("button");
    btn.className = "btn" + (active ? " equipped" : "");
    btn.disabled = !unlockedByCat || (!owned && state.score < c.cost);

    let descText = active ? "✅ Выбрано" : owned ? "Открыто (выбрать)" : `Цена: ${c.cost} мур-очков`;
    if (!unlockedByCat) descText = "🔒 Открой 10-го кота (Nyan Cat)";

    btn.innerHTML = `<span class="btn-title">${c.name}</span><span class="btn-desc">${descText}</span>`;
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

  const upgMap = [
    ["click1", "btn-click-1", "cost-click1"],
    ["auto1", "btn-auto-1", "cost-auto1"],
    ["click5", "btn-click-5", "cost-click5"],
    ["auto5", "btn-auto-5", "cost-auto5"],
    ["click25", "btn-click-25", "cost-click25"],
    ["auto25", "btn-auto-25", "cost-auto25"],
    ["click100", "btn-click-100", "cost-click100"],
    ["auto100", "btn-auto-100", "cost-auto100"]
  ];

  upgMap.forEach(([key, btnId, costId]) => {
    document.getElementById(costId).textContent = `Цена: ${state.costs[key]} мур-очков`;
    document.getElementById(btnId).disabled = state.score < state.costs[key];
  });
  const btnNextCat = document.getElementById("btn-next-cat");
  const nextLabel = document.getElementById("next-cat-label");
  const progressFill = document.getElementById("progress-fill");

  if (state.unlockedIndex < cats.length - 1) {
    const nextCat = cats[state.unlockedIndex + 1];
    btnNextCat.textContent = `🐱 Открыть «${nextCat.name}» (${nextCat.unlockCost})`;
    btnNextCat.disabled = state.score < nextCat.unlockCost;
    nextLabel.textContent = `До кота «${nextCat.name}»: ${nextCat.unlockCost}`;
    progressFill.style.width = Math.min(100, (state.score / nextCat.unlockCost) * 100) + "%";
  } else {
    btnNextCat.textContent = "👑 Все коты открыты!";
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
// Прокрутка списка котов колесиком мыши
const catTabsEl = document.getElementById("cat-tabs");
catTabsEl.addEventListener("wheel", (e) => {
  e.preventDefault();
  catTabsEl.scrollLeft += e.deltaY;
});