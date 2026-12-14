// ===== 第一名結局動畫 =====
// 成績存好後如果登上排行榜第一名，就自動播放。
// 想直接預覽：開啟 game.html?ending=1
(function () {
    // 每一段的秒數（想放慢或加快就改這裡）
    const DURATION = [7, 6, 8, 5, 7];

    // 不同角色回歸時的稱呼（改這裡的話，lang.js 的注音名單也要一起改）
    const BOSS = { classic: "勳董", glasses: "蘇董", girl: "鈴董" };

    // ---------- 像素小人 ----------
    function person(shirt, hair, extra = "") {
        return `<svg viewBox="0 0 16 26" shape-rendering="crispEdges" aria-hidden="true">
            <rect x="4" y="2" width="8" height="3" fill="${hair}"/>
            <rect x="3" y="4" width="10" height="5" fill="${hair}"/>
            <rect x="5" y="5" width="6" height="6" fill="#f3bd8c"/>
            <rect x="6" y="7" width="1" height="1" fill="#2a160c"/><rect x="9" y="7" width="1" height="1" fill="#2a160c"/>
            <rect x="7" y="9" width="2" height="1" fill="#a2402a"/>
            <rect x="4" y="11" width="8" height="8" fill="${shirt}"/>
            <rect x="5" y="19" width="2" height="6" fill="#3a2a22"/><rect x="9" y="19" width="2" height="6" fill="#3a2a22"/>
            ${extra}</svg>`;
    }
    const ARMS_UP = c => `<rect x="2" y="7" width="2" height="6" fill="${c}"/><rect x="12" y="7" width="2" height="6" fill="${c}"/>
        <rect x="2" y="5" width="2" height="2" fill="#f3bd8c"/><rect x="12" y="5" width="2" height="2" fill="#f3bd8c"/>`;
    const COLORS = ["#d9534f", "#3f7fbf", "#5a9e5a", "#e0a030", "#8a5aa8", "#e0728f"];
    const HAIRS = ["#2a160c", "#5a3520", "#1d1d1d", "#8a5a30"];

    function crowd(count) {
        let html = "";
        for (let i = 0; i < count; i++) {
            const c = COLORS[i % COLORS.length];
            html += `<span class="ed-fan" style="animation-delay:${(i % 5) * -0.13}s">${person(c, HAIRS[i % HAIRS.length], ARMS_UP(c))}</span>`;
        }
        return html;
    }

    function confetti() {
        let html = "";
        for (let i = 0; i < 40; i++) {
            html += `<i class="ed-confetti" style="left:${(i * 37) % 100}%;background:${COLORS[i % COLORS.length]};animation-delay:${-(i % 13) * 0.3}s"></i>`;
        }
        return html;
    }

    // ---------- 記者會（第一段與電視裡共用） ----------
    // 有傳 hero（主角圖片）時，主角站在董事旁邊接受道歉
    function conference(boss, hero) {
        return `<div class="ed-conf${hero ? " ed-with-hero" : ""}">
            <div class="ed-banner">恭賀${boss}回歸</div>
            <div class="ed-director ed-chun"><img src="assets/純.png" alt="純董"></div>
            <div class="ed-director ed-qiao"><img src="assets/喬.png" alt="喬董"></div>
            <div class="ed-director ed-jian"><img src="assets/簡.png" alt="簡董"></div>
            <div class="ed-table">
                <span class="ed-plate">純董</span><span class="ed-plate">喬董</span><span class="ed-plate">簡董</span>
            </div>
            <div class="ed-mics">🎙️ 🎙️ 🎙️ 🎙️ 🎙️</div>
            ${hero ? `<img class="ed-guest" src="${hero}" alt="${boss}">` : ""}
            <div class="ed-flash"></div>
        </div>`;
    }

    function scenes(hero, boss) {
        const camera = `<rect x="11" y="11" width="5" height="4" fill="#222"/><rect x="13" y="12" width="2" height="2" fill="#8fd3ff"/>`;
        const mic = `<rect x="12" y="13" width="3" height="2" fill="#f3bd8c"/><rect x="13" y="9" width="2" height="4" fill="#333"/><rect x="12" y="7" width="4" height="3" fill="#777"/>`;
        return [
            // 1. 董事公開道歉
            `${conference(boss)}<div class="ed-caption">對不起！當初是我們冤枉了${boss}！</div>`,

            // 2. 街上迎接
            `<div class="ed-street">
                <div class="ed-road"></div>
                <div class="ed-sign ed-sign-left">歡迎回來</div>
                <div class="ed-sign ed-sign-right">${boss}最棒</div>
                <div class="ed-crowd ed-crowd-left">${crowd(6)}</div>
                <div class="ed-crowd ed-crowd-right">${crowd(6)}</div>
                <img class="ed-hero ed-walk" src="${hero}" alt="${boss}">
                ${confetti()}
            </div><div class="ed-caption">街上擠滿了迎接${boss}回歸的人群！</div>`,

            // 3. 記者採訪
            `<div class="ed-street">
                <div class="ed-road"></div>
                <div class="ed-crowd ed-crowd-back">${crowd(14)}</div>
                <img class="ed-hero ed-center" src="${hero}" alt="${boss}">
                <span class="ed-reporter ed-rep-left">${person("#4a5568", "#2a160c", mic)}</span>
                <span class="ed-reporter ed-rep-right">${person("#2f4858", "#5a3520", camera)}</span>
                <div class="ed-bubble ed-ask">${boss}，回歸的心情如何？</div>
                <div class="ed-bubble ed-answer">謝謝大家！我終於奪回屬於我的一切了！</div>
                <div class="ed-flash"></div>
            </div>`,

            // 4. 切到電視畫面　5. 鏡頭拉遠，觀眾在家看電視
            tv("ed-close", boss, hero),
            tv("ed-room", boss, hero)
        ];
    }

    function tv(mode, boss, hero) {
        return `<div class="ed-home ${mode}">
            <div class="ed-tv">
                <div class="ed-screen">
                    <div class="ed-broadcast">${conference(boss, hero)}</div>
                    <div class="ed-live">● LIVE</div>
                    <div class="ed-ticker">快訊：三位董事公開道歉，${boss}風光回歸</div>
                </div>
            </div>
            <div class="ed-stand"></div>
            <div class="ed-viewer">
                <svg viewBox="0 0 32 24" shape-rendering="crispEdges" aria-label="在家看電視的觀眾背影">
                    <rect x="11" y="1" width="10" height="2" fill="#2a160c"/>
                    <rect x="9" y="3" width="14" height="9" fill="#2a160c"/>
                    <rect x="8" y="7" width="1" height="3" fill="#f3bd8c"/><rect x="23" y="7" width="1" height="3" fill="#f3bd8c"/>
                    <rect x="11" y="12" width="10" height="1" fill="#2a160c"/>
                    <rect x="14" y="13" width="4" height="2" fill="#f3bd8c"/>
                    <rect x="7" y="15" width="18" height="2" fill="#3f6f8f"/>
                    <rect x="5" y="17" width="22" height="7" fill="#3f6f8f"/>
                </svg>
                <div class="ed-sofa"></div>
            </div>
        </div>`;
    }

    // ---------- 播放控制 ----------
    let root = null, timer = 0, song = null;

    function close() {
        if (!root) return;
        clearTimeout(timer);
        if (song) song.pause();
        root.remove();
        root = song = null;
    }

    function play() {
        close();
        document.querySelectorAll(".rank-modal").forEach(m => { m.hidden = true; });
        const costume = COSTUMES.find(c => c.id === getCostumeId()) || COSTUMES[0];
        // 結局用的西裝造型：assets/return_角色代號.png
        const list = scenes(`assets/return_${costume.id}.png`, BOSS[costume.id] || BOSS.classic);

        root = document.createElement("div");
        root.className = "ed-overlay";
        root.setAttribute("role", "dialog");
        root.setAttribute("aria-label", "第一名結局動畫");
        root.innerHTML = `<div class="ed-title">🏆 你是第一名！ 🏆</div>
            <div class="ed-frame"><div class="ed-stage"></div></div>
            <div class="ed-buttons">
                <button type="button" class="ed-next">下一段 ▶</button>
                <button type="button" class="ed-close-btn">跳過動畫</button>
            </div>`;
        document.body.appendChild(root);
        LANG.apply(root);

        const stage = root.querySelector(".ed-stage");
        const frame = root.querySelector(".ed-frame");
        new ResizeObserver(() => { stage.style.transform = `scale(${frame.clientWidth / 720})`; }).observe(frame);
        const next = root.querySelector(".ed-next");
        const skip = root.querySelector(".ed-close-btn");
        let index = -1;

        function show() {
            clearTimeout(timer);
            index++;
            stage.innerHTML = list[index];
            LANG.apply(stage);
            if (index < list.length - 1) timer = setTimeout(show, DURATION[index] * 1000);
            else {
                next.hidden = true;
                skip.textContent = "返回遊戲";   // 覆蓋原本的文字
                LANG.apply(skip);
            }
        }
        next.addEventListener("click", show);
        skip.addEventListener("click", close);
        show();

        let soundOn = true;
        try { soundOn = localStorage.getItem("musicOn") !== "false"; } catch (e) {}
        if (soundOn) {
            song = new Audio("assets/cover_music.m4a");
            song.loop = true;
            song.play().catch(() => {});
        }
    }

    document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

    // ---------- 判斷是否剛登上第一名 ----------
    window.checkChampion = async function (g) {
        const account = localStorage.getItem("account");
        if (!account) return;
        try {
            const res = await fetch(SCRIPT_URL, {
                method: "POST",
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify({ action: "getRanking", account })
            });
            const result = JSON.parse(await res.text());
            if (!result.success) return;

            const mine = result.ranking.find(p => p.isMe);
            const me = result.me;
            if (!me && !mine) return;
            const total = Number(me ? me.total : mine.total);
            const behindPlayer = me ? me.rank > 1 : result.ranking.some(p => !p.isMe && Number(p.total) > total);
            const first = !behindPlayer && total > Math.max(...NPCS.map(n => n.money));

            const key = "champion:" + account;
            if (!first) { localStorage.removeItem(key); return; }   // 掉下第一名後，重新拿回會再播一次
            if (localStorage.getItem(key)) return;                  // 一直是第一名就不重複播
            if (game !== g) return;                                 // 已經開始下一局就先不打斷
            localStorage.setItem(key, "1");
            play();
        } catch (e) {
            console.error(e);
        }
    };

    if (new URLSearchParams(location.search).has("ending")) play();
})();
