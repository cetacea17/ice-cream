// ===== 封面音樂控制 =====
const bgm = document.getElementById("bgm");
const musicBtn = document.getElementById("musicBtn");

bgm.volume = 0.5; // 音量 0 ~ 1，可自行調整

// 使用者上次是否選擇關閉音樂（記住選擇）
let musicOn = true;
try {
    musicOn = localStorage.getItem("musicOn") !== "false";
} catch (e) {}

function updateButton() {
    musicBtn.textContent = musicOn ? "🔊" : "🔇";
    musicBtn.classList.toggle("off", !musicOn);
}

function tryPlay() {
    bgm.play().then(removeUnlock).catch(() => {
        // 瀏覽器禁止自動播放：等使用者第一次點擊畫面再播放
    });
}

// 一進入網頁就嘗試直接播放（audio 標籤也有 autoplay），
// 瀏覽器放行的當下就會播；若被擋住，下列時機會一直重試：
// 頁面載入完成、分頁回到前景、滑鼠移動、以及第一次點擊 / 按鍵 / 觸控
const unlockEvents = ["pointerdown", "mousedown", "click", "keydown", "touchstart", "touchend", "wheel", "mousemove", "scroll"];
function unlock() {
    if (musicOn) tryPlay();
}
function removeUnlock() {
    unlockEvents.forEach(ev => document.removeEventListener(ev, unlock));
    window.removeEventListener("focus", unlock);
    window.removeEventListener("pageshow", unlock);
    document.removeEventListener("visibilitychange", unlock);
}
unlockEvents.forEach(ev => document.addEventListener(ev, unlock, { passive: true }));
window.addEventListener("focus", unlock);
window.addEventListener("pageshow", unlock);
document.addEventListener("visibilitychange", unlock);
window.addEventListener("load", unlock);
bgm.addEventListener("canplay", unlock);

// 按鈕：開 / 關音樂
musicBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    // 音樂被瀏覽器擋住、圖示卻顯示 🔊 時，第一次點按鈕是「開始播放」，不是關閉
    if (musicOn && bgm.paused) {
        tryPlay();
        return;
    }
    musicOn = !musicOn;
    try { localStorage.setItem("musicOn", musicOn); } catch (err) {}
    if (musicOn) {
        tryPlay();
    } else {
        bgm.pause();
    }
    updateButton();
});

updateButton();
if (musicOn) tryPlay();


// ===== 排行榜 =====
const rankBtn = document.getElementById("rankBtn");
const rankModal = document.getElementById("rankModal");
const rankClose = document.getElementById("rankClose");
const rankList = document.getElementById("rankList");

// openRank / closeRank 與按鈕事件統一寫在檔案最後面（會順便載入真實排行榜）
// 點擊視窗外的深色背景也能關閉
rankModal.addEventListener("click", (e) => {
    if (e.target === rankModal) closeRank();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeRank();
});

// ===== 角色換裝區 =====
const wardrobeBtn = document.getElementById("wardrobeBtn");
const wardrobeModal = document.getElementById("wardrobeModal");
const wardrobeClose = document.getElementById("wardrobeClose");
const wardrobeList = document.getElementById("wardrobeList");
const wardrobePreview = document.getElementById("wardrobePreview");
const wardrobeName = document.getElementById("wardrobeName");

function renderWardrobe() {
    const current = getCostumeId();
    const c = COSTUMES.find(x => x.id === current);
    wardrobePreview.src = c.img;
    wardrobeName.textContent = c.name;

    wardrobeList.innerHTML = "";
    COSTUMES.forEach(item => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "costume-card" + (item.id === current ? " selected" : "");
        card.innerHTML =
            '<img src="' + item.img + '" alt="">' +
            '<span class="costume-name">' + item.name + '</span>' +
            '<span class="costume-tag">' + (item.id === current ? "穿著中" : "選擇") + '</span>';
        card.addEventListener("click", () => {
            saveCostumeId(item.id);
            applyCostume(item.id);   // 封面角色與排行榜頭像馬上換裝
            renderWardrobe();
        });
        wardrobeList.appendChild(card);
    });
    LANG.apply(wardrobeModal);   // 換裝區的文字也套用目前語言
}

function openWardrobe() { renderWardrobe(); wardrobeModal.hidden = false; }
function closeWardrobe() { wardrobeModal.hidden = true; }

wardrobeBtn.addEventListener("click", openWardrobe);
wardrobeClose.addEventListener("click", closeWardrobe);
wardrobeModal.addEventListener("click", (e) => {
    if (e.target === wardrobeModal) closeWardrobe();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeWardrobe();
});


// 虛構富豪（cls 對應 style.css 裡的頭像裁切設定）
const NPCS = [
    { name: "喬董", money: 60000, img: "assets/喬.png", cls: "gold" },
    { name: "純董", money: 40000, img: "assets/純.png", cls: "silver" },
    { name: "簡董", money: 20000, img: "assets/簡.png", cls: "bronze" },
    { name: "王董", money: 18000 },
    { name: "李董", money: 15000 },
    { name: "張董", money: 12000 },
    { name: "陳董", money: 9000 },
    { name: "林董", money: 6000 }
];
const SHOW_TOP = 8;

function esc(s) {
    return String(s).replace(/[&<>"']/g,
        c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
const fmt = n => Number(n).toLocaleString();

function rowHtml(r, rank) {
    const noClass = rank >= 100 ? "rank-no rank-no-wide" : "rank-no";
    let cls = "normal", face;
    if (r.isMe) {
        cls = "player";
        const costume = COSTUMES.find(x => x.id === getCostumeId()) || COSTUMES[0];
        face = `<img src="${costume.img}" alt="玩家" data-player-img>`;   // 排行榜頭像跟著目前造型
    } else if (r.img) {
        cls = r.cls;
        face = `<img src="${r.img}" alt="${esc(r.name)}">`;
    } else {
        face = `<span class="avatar">${esc(r.name.charAt(0))}</span>`;
    }
    const name = r.isMe ? esc(r.name) + LANG.html("（你）") : (r.npc ? LANG.html(r.name) : esc(r.name));
    return `<li class="rank-item ${cls}">
        <span class="${noClass}">${rank}</span>${face}
        <span class="rank-name">${name}</span>
        <span class="rank-money">🪙 ${fmt(r.money)} ${LANG.html("元")}</span></li>`;
}

function renderRank(real, me) {
    const loggedIn = !!localStorage.getItem("account");
    const rows = NPCS.map(n => ({ ...n, npc: true }));
    real.forEach(p => rows.push({ name: p.nickname, money: Number(p.total), isMe: p.isMe }));
    rows.sort((a, b) => b.money - a.money);

    let html = rows.slice(0, SHOW_TOP).map((r, i) => rowHtml(r, i + 1)).join("");

    // 自己不在前幾名時，在最下面補上自己的真實名次
    const meInTop = rows.slice(0, SHOW_TOP).some(r => r.isMe);
    if (!meInTop && loggedIn) {
        const nick = localStorage.getItem("nickname") || "玩家";
        const money = me ? Number(me.total) : 0;
        const npcAbove = NPCS.filter(n => n.money > money).length;
        const rank = me ? npcAbove + me.rank : NPCS.length + real.length + 1;
        html += `<li class="rank-gap" aria-hidden="true">⋮</li>` +
                rowHtml({ name: nick, money: money, isMe: true }, rank);
    }
    rankList.innerHTML = html;
}

async function loadRanking() {
    renderRank([], null);   // 先顯示固定名單，資料回來後再更新
    try {
        const res = await fetch(SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({
                action: "getRanking",
                account: localStorage.getItem("account") || ""
            })
        });
        const result = JSON.parse(await res.text());
        if (result.success) renderRank(result.ranking, result.me);
    } catch (e) {
        console.error(e);
    }
}

function openRank() { rankModal.hidden = false; loadRanking(); }
function closeRank() { rankModal.hidden = true; }

rankBtn.addEventListener("click", openRank);
rankClose.addEventListener("click", closeRank);
// ===== 語言切換區 =====
const langBtn = document.getElementById("langBtn");
const langModal = document.getElementById("langModal");
const langClose = document.getElementById("langClose");
const langCards = document.querySelectorAll("#langList .lang-card");

function renderLangCards() {
    const current = LANG.get();
    langCards.forEach(card => {
        const on = card.dataset.lang === current;
        card.classList.toggle("selected", on);
        const tag = card.querySelector("[data-tag]");
        tag.textContent = on ? "使用中" : "選擇";
    });
    // 「ㄅㄆㄇ」這個選項永遠用注音顯示，看不懂字的人也找得到
    document.getElementById("langZyLabel").innerHTML = LANG.html("ㄅㄆㄇ", undefined, true);
    LANG.apply(langModal);
}

langCards.forEach(card => {
    card.addEventListener("click", () => {
        LANG.set(card.dataset.lang);   // 整個頁面馬上換成選到的語言
        renderLangCards();
    });
});

function openLang() { renderLangCards(); langModal.hidden = false; }
function closeLang() { langModal.hidden = true; }

langBtn.addEventListener("click", openLang);
langClose.addEventListener("click", closeLang);
langModal.addEventListener("click", (e) => {
    if (e.target === langModal) closeLang();
});
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLang();
});
