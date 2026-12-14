// ===== 遊戲頁的排行榜與語言切換（邏輯和封面 script.js 相同）=====
// 開啟視窗時會自動暫停遊戲，關閉後按「繼續」或 Esc 即可接著玩。

const rankModal = document.getElementById("rankModal");
const rankList = document.getElementById("rankList");
const langModal = document.getElementById("langModal");
const langCards = document.querySelectorAll("#langList .lang-card");

// ---------- 排行榜 ----------
// 虛構富豪（要和封面 script.js 的 NPCS 保持一致）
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
        face = `<img src="${costume.img}" alt="玩家" data-player-img>`;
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
    renderRank([], null);
    try {
        const res = await fetch(SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "getRanking", account: localStorage.getItem("account") || "" })
        });
        const result = JSON.parse(await res.text());
        if (result.success) renderRank(result.ranking, result.me);
    } catch (e) {
        console.error(e);
    }
}

// ---------- 語言切換 ----------
function renderLangCards() {
    const current = LANG.get();
    langCards.forEach(card => {
        const on = card.dataset.lang === current;
        card.classList.toggle("selected", on);
        card.querySelector("[data-tag]").textContent = on ? "使用中" : "選擇";
    });
    document.getElementById("langZyLabel").innerHTML = LANG.html("ㄅㄆㄇ", undefined, true);
    LANG.apply(langModal);
}

langCards.forEach(card => card.addEventListener("click", () => {
    LANG.set(card.dataset.lang);
    renderLangCards();
    refreshText();        // game.js：重畫客人對話、結算文字
}));

// ---------- 開關視窗（開啟時暫停遊戲）----------
function pauseForModal() { if (game && game.running && !game.paused) setPaused(true); }
function closeAll() { rankModal.hidden = true; langModal.hidden = true; }

document.getElementById("gameRankBtn").addEventListener("click", e => {
    e.currentTarget.blur(); pauseForModal(); rankModal.hidden = false; loadRanking();
});
document.getElementById("gameLangBtn").addEventListener("click", e => {
    e.currentTarget.blur(); pauseForModal(); renderLangCards(); langModal.hidden = false;
});
document.getElementById("rankClose").addEventListener("click", closeAll);
document.getElementById("langClose").addEventListener("click", closeAll);
[rankModal, langModal].forEach(m => m.addEventListener("click", e => { if (e.target === m) closeAll(); }));
document.addEventListener("keydown", e => { if (e.key === "Escape") closeAll(); });
