// ===== 可調整的設定 =====
const LEVELS = {
    // base: 短鍵冰淇淋金幣；fall: 從上落到鐵棍的秒數
    // 節奏點來自 chart.js（依歌曲分析）：香草＝每兩拍一個、草莓＝每拍一個、巧克力＝每拍再加強的半拍
    vanilla:    { name: "香草",   base: 5,  fall: 2.2, lanes: 3, color: "#f6df9b" },
    strawberry: { name: "草莓",   base: 10, fall: 1.7, lanes: 4, color: "#f27b93" },
    chocolate:  { name: "巧克力", base: 15, fall: 1.25, lanes: 5, color: "#7a4528" }
};
// 一局長度：只取歌曲前 70 秒（想改長短就改這個數字，最長不超過整首歌約 194 秒）
const GAME_SECONDS = Math.min(70, Math.ceil(SONG_CHART.duration));
const MUSIC_SRC = "assets/game_music.mp3";
const CHANCE = { long: 0.15, cone: 0.10, hand: 0.10 }; // 其餘 65% 是短鍵
const LONG_MIN = 1.0, LONG_MAX = 2.5;     // 長鍵秒數範圍
const HIT_RADIUS = 52;                    // 判定範圍（像素）：物件碰到判定圈（半徑32）就算，不必壓在線上
// 把像素範圍換算成秒：落下越慢的難度，圈內停留的時間越長
const hitWindow = () => HIT_RADIUS / ((playfield.clientHeight - 80) / game.level.fall);
const RELEASE_GRACE = 0.2;                // 長鍵可提早放開的秒數
const COMBO_TARGET = 30, COMBO_BONUS = 100;  // 連擊「超過」30 次 +100
// 軌道由左到右固定是 A S D F G（編號 0~4）；各難度只開右邊的幾道
const KEYS = { KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, KeyG: 4, ArrowLeft: 2, ArrowDown: 3, ArrowRight: 4 };

const $ = id => document.getElementById(id);
const playfield = $("playfield");
const lanes = [...document.querySelectorAll(".lane")];
const held = lanes.map(() => new Set());       // 每條軌道目前按住的來源
const firstLane = level => lanes.length - level.lanes;   // 這個難度最左邊的軌道編號

// 預先載入遊戲圖片，避免第一次出現時閃一下
["scoop_vanilla", "scoop_strawberry", "scoop_chocolate", "cone", "hand"]
    .forEach(name => { new Image().src = `assets/${name}.png`; });

// 背景音樂：遊戲的時間軸就是歌曲播放的位置，所以按鍵節奏一定和音樂同步
const music = new Audio(MUSIC_SRC);
music.preload = "auto";
let game = null;
let soundOn = true;
try { soundOn = localStorage.getItem("musicOn") !== "false"; } catch (e) {}

// ===== 產生譜面：物件落在歌曲分析出的節奏點上，種類與軌道隨機 =====
function makeChart(key) {
    const level = LEVELS[key];
    // 開頭要留出冰淇淋落下的時間；結尾留一點空檔
    const times = SONG_CHART[key].filter(t => t >= level.fall + 0.6 && t < GAME_SECONDS - 1);
    const notes = [];
    let free = 0;                                    // 這個時間之前不能再放新物件
    for (let i = 0; i < times.length; i++) {
        const t = times[i];
        if (t < free) continue;

        const r = Math.random();
        let type = "short";
        if (r < CHANCE.long) type = "long";
        else if (r < CHANCE.long + CHANCE.cone) type = "cone";
        else if (r < CHANCE.long + CHANCE.cone + CHANCE.hand) type = "hand";

        let duration = 0;
        if (type === "long") {
            // 長鍵的結尾也要落在節奏點上：找 LONG_MIN ~ LONG_MAX 秒內最後一個節奏點
            let end = null;
            for (let j = i + 1; j < times.length && times[j] - t <= LONG_MAX; j++) {
                if (times[j] - t >= LONG_MIN) end = times[j];
            }
            if (end === null) type = "short";
            else duration = Math.round((end - t) * 100) / 100;
        }
        notes.push({ type, duration, time: t, lane: firstLane(level) + Math.floor(Math.random() * level.lanes), state: "waiting", el: null });
        free = type === "long" ? t + duration + 0.25 : t + 0.2;
    }
    return notes;
}

// ===== 遊戲流程 =====
const now = () => music.currentTime;   // 遊戲時間 = 歌曲播放到第幾秒

function startGame(key) {
    const level = LEVELS[key];
    music.currentTime = 0;
    music.muted = !soundOn;                // 關掉音樂時仍然播放（靜音），才能維持節奏計時
    music.play().catch(e => console.error("音樂播放失敗", e));
    game = {
        level, notes: makeChart(key),
        coins: 0, combo: 0, maxCombo: 0, hit: 0, missed: 0, hands: 0,
        running: true, paused: false
    };
    playfield.style.setProperty("--flavor", level.color);
    playfield.dataset.flavor = key;   // CSS 依口味換冰淇淋圖片
    playfield.dataset.lanes = level.lanes;
    lanes.forEach((el, i) => { el.hidden = i < firstLane(level); });
    $("rod").style.left = "50%";
    $("menu").hidden = $("result").hidden = $("pauseScreen").hidden = true;
    $("pauseBtn").disabled = false;
    $("time").textContent = GAME_SECONDS;
    say("🧑", `${level.name}口味開賣！別讓客人拿到！`);
    updateHud();
    requestAnimationFrame(loop);
}

function loop() {
    if (!game.running || game.paused) return;
    const t = now();
    const hitY = playfield.clientHeight - 80;   // 判定線距離頂端
    const speed = hitY / game.level.fall;       // 每秒移動像素

    for (const n of game.notes) {
        if (n.state === "done") continue;
        if (n.time - t > game.level.fall + 0.2) break;

        if (n.state === "waiting" && t > n.time + hitWindow()) {
            if (n.type === "hand") n.state = "passed"; // 成功避開手
            else {
                n.state = "passed";
                failGame("糟糕，客人接到冰淇淋了！");   // 漏接冰淇淋或甜筒＝遊戲結束
                return;
            }
        }
        if (n.state === "holding" && t >= n.time + n.duration) { finishLong(n); continue; }

        if (!n.el) n.el = createNote(n);
        const bottom = n.state === "holding" ? 80 : 80 + (n.time - t) * speed;
        let height = 56;
        if (n.type === "long") {
            const left = n.state === "holding" ? n.time + n.duration - t : n.duration;
            height = 56 + left * speed;
        }
        n.el.style.height = height + "px";
        n.el.style.bottom = (bottom - 28) + "px";
        if (bottom + height < 0) remove(n);
    }

    $("time").textContent = Math.max(0, Math.ceil(GAME_SECONDS - t));   // 倒數：從 GAME_SECONDS 扣到 0
    updateHud();
    if (t >= GAME_SECONDS || music.ended) endGame();
    else requestAnimationFrame(loop);
}

function createNote(n) {
    const el = document.createElement("div");
    el.className = "note " + n.type;
    if (n.type === "hand") el.setAttribute("aria-label", "手");   // 圖片由 CSS 的 .note.hand 負責
    else {
        if (n.type === "long") el.innerHTML = `<div class="trail">${n.duration.toFixed(1)}秒</div>`;
        if (n.type === "cone") el.innerHTML = `<div class="waffle"></div>`;
        el.insertAdjacentHTML("beforeend", `<div class="scoop"></div>`);
    }
    lanes[n.lane].appendChild(el);
    return el;
}

function remove(n) {
    if (n.el) n.el.remove();
    n.el = null;
    n.state = "done";
}

// ===== 按下 / 放開 =====
function press(lane, source) {
    if (!game || !game.running || game.paused || held[lane].has(source)) return;
    if (lane < firstLane(game.level)) return;   // 這個難度沒有開的軌道
    held[lane].add(source);
    lanes[lane].classList.add("active");
    $("rod").style.left = ((lane - firstLane(game.level)) * 2 + 1) * 50 / game.level.lanes + "%";

    const t = now();
    const win = hitWindow();
    const n = game.notes.find(n => n.lane === lane && n.state === "waiting" && Math.abs(n.time - t) <= win);
    if (!n) return;

    const base = game.level.base;
    if (n.type === "hand") {
        game.coins = Math.max(0, game.coins - base);
        game.combo = 0;
        game.hands++;
        say("😠", `碰到手了！-${base} 金幣`);
        remove(n);
    } else if (n.type === "long") {
        n.state = "holding";
        say("😮", "拉長中……按住不要放！");
    } else {
        success(n, n.type === "cone" ? base * 2 : base);
    }
    updateHud();
}

function release(lane, source) {
    if (!held[lane].delete(source) || held[lane].size) return;
    lanes[lane].classList.remove("active");
    if (!game || !game.running || game.paused) return;

    const n = game.notes.find(n => n.lane === lane && n.state === "holding");
    if (!n) return;
    settleLong(n);
    updateHud();
}

// 長鍵金幣 = 秒數四捨五入 × 短鍵金幣的兩倍（香草即 秒數 × 10）
function finishLong(n) {
    success(n, Math.round(n.duration) * game.level.base * 2);
}

// 放開長鍵：快到結尾就給全額；提早放開只算到放開的時間，遊戲繼續
function settleLong(n) {
    const heldTime = now() - n.time;
    if (heldTime >= n.duration - RELEASE_GRACE) return finishLong(n);
    const reward = Math.round(Math.max(0, heldTime)) * game.level.base * 2;
    success(n, reward, "提早放開！");
}

function success(n, reward, text = "客人沒接到！") {
    game.coins += reward;
    game.combo++;
    game.hit++;
    game.maxCombo = Math.max(game.maxCombo, game.combo);
    say("😲", `${text}+${reward} 金幣`);
    remove(n);
}

let lastSay = null;
function say(face, text) {
    lastSay = { face, text };
    renderSay();
}
function renderSay() {
    $("customer").textContent = lastSay.face;
    $("message").innerHTML = LANG.html(lastSay.text);   // 依目前語言顯示（注音模式只顯示注音）
}

// 切換語言後，重畫遊戲中動態產生的文字
function refreshText() {
    if (lastSay) renderSay();
    if (game && !$("result").hidden) renderResult();
}

function updateHud() {
    $("coins").textContent = game.coins;
    $("combo").textContent = game.combo;
}

async function saveScore() {
    const g = game;
    const account = localStorage.getItem("account");
    const token = localStorage.getItem("token");
    if (!account || !token) {
        g.saveMsg = "你還沒登入，成績不會記到排行榜";
        renderResult();
        return;
    }
    g.saveMsg = "成績儲存中...";
    renderResult();
    try {
        const res = await fetch(SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "updateScore", account, token, coins: g.coins })
        });
        const r = JSON.parse(await res.text());
        g.saveMsg = r.success ? "成績已儲存！" : (r.message || "成績儲存失敗");
        if (r.success && window.checkChampion) window.checkChampion(g);   // 登上第一名就播結局動畫
    } catch (e) {
        console.error(e);
        g.saveMsg = "成績儲存失敗";
    }
    if (game === g) renderResult();   // 玩家若已開始下一局就不要覆蓋畫面
}

// 結算畫面：每次都重新組字，這樣切換語言時也能馬上更新
function renderResult() {
    const g = game, H = s => LANG.html(s);
    $("resultTitle").innerHTML = H(g.failed ? "客人玩得不盡興，轉身就走！" : "今天賺得盆滿缽滿啊！");
    $("resultText").innerHTML =
        H("口味：" + g.level.name) + "<br>" +
        H("成功：" + g.hit + "　漏接：" + g.missed + "　碰到手：" + g.hands) + "<br>" +
        H("最高連擊：" + g.maxCombo) + "<br>" +
        H("連擊獎勵：+" + g.bonus) + "<br>" +
        "<b>" + H("最後金幣：" + g.coins) + "</b>" +
        (g.saveMsg ? "<br>" + H(g.saveMsg) : "");
}

// 漏接冰淇淋／甜筒：記一次漏接並立刻結束遊戲
function failGame(msg) {
    if (!game || !game.running) return;
    game.missed++;
    game.combo = 0;
    game.failed = true;
    say("😋", msg);
    endGame();
}

function endGame() {
    game.running = false;
    game.bonus = game.maxCombo > COMBO_TARGET ? COMBO_BONUS : 0;
    game.coins += game.bonus;
    game.saveMsg = "";
    updateHud();
    clearBoard();
    $("pauseBtn").disabled = true;
    renderResult();
    $("result").hidden = false;
    music.pause();
    saveScore();
}

function clearBoard() {
    document.querySelectorAll(".note").forEach(el => el.remove());
    held.forEach(s => s.clear());
    lanes.forEach(l => l.classList.remove("active"));
}

function setPaused(paused) {
    if (!game || !game.running || game.paused === paused) return;
    game.paused = paused;
    $("pauseScreen").hidden = !paused;
    if (paused) music.pause();
    else music.play().then(() => {
        // 暫停前按住的長鍵，繼續時需仍按著，否則視為放開
        const dropped = game.notes.filter(n => n.state === "holding" && !held[n.lane].size);
        dropped.forEach(settleLong);
        updateHud();
        requestAnimationFrame(loop);
    });
}

// ===== 事件 =====
$("time").textContent = GAME_SECONDS;   // 還沒開始時顯示完整時間
document.querySelectorAll("[data-level]").forEach(b =>
    b.addEventListener("click", () => { b.blur(); startGame(b.dataset.level); }));
$("againBtn").addEventListener("click", () => {
    $("result").hidden = true;
    $("menu").hidden = false;
    $("coins").textContent = $("combo").textContent = 0;
    $("time").textContent = GAME_SECONDS;
});
$("pauseBtn").addEventListener("click", () => { $("pauseBtn").blur(); setPaused(!game.paused); });
$("resumeBtn").addEventListener("click", () => setPaused(false));

document.addEventListener("keydown", e => {
    if (e.code === "Escape" && game) setPaused(!game.paused);
    if (e.code in KEYS) { e.preventDefault(); if (!e.repeat) press(KEYS[e.code], e.code); }
});
document.addEventListener("keyup", e => { if (e.code in KEYS) release(KEYS[e.code], e.code); });

lanes.forEach((el, i) => {
    el.addEventListener("pointerdown", e => {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        press(i, "p" + e.pointerId);
    });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(type =>
        el.addEventListener(type, e => release(i, "p" + e.pointerId)));
});

// 切換分頁或視窗時自動暫停
window.addEventListener("blur", () => { setPaused(true); held.forEach(s => s.clear()); lanes.forEach(l => l.classList.remove("active")); });
