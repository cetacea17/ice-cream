function esc(s) {
    return String(s).replace(/[&<>"']/g,
        c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// Read：讀取所有玩家
async function loadPlayers() {
    const msg = document.getElementById("message");
    const adminPassword = prompt("請輸入管理者密碼");
    if (!adminPassword) return;
    msg.textContent = "讀取中...";
    try {
        const res = await fetch(SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "getPlayers", adminPassword })
        });
        const result = JSON.parse(await res.text());
        msg.textContent = result.message || "";
        if (!result.success) return;
        document.getElementById("playerList").innerHTML = result.players.map(p =>
            `<tr><td>${esc(p.playerId)}</td><td>${esc(p.account)}</td><td>${esc(p.nickname)}</td>
             <td>${esc(new Date(p.registerTime).toLocaleString("zh-TW"))}</td>
             <td>${esc(p.totalCoins)}</td></tr>`).join("");
    } catch (e) {
        msg.textContent = "連線失敗，請稍後再試";
        console.error(e);
    }
}

// Delete：刪除玩家帳號
async function deletePlayer() {
    const account = document.getElementById("deleteAccount").value.trim();
    const adminPassword = document.getElementById("adminPassword").value;
    const message = document.getElementById("deleteMessage");

    if (!account || !adminPassword) {
        message.textContent = "請輸入玩家帳號和管理者密碼";
        return;
    }
    if (!confirm("確定要刪除玩家「" + account + "」嗎？")) return;

    message.textContent = "正在刪除，請稍候...";
    try {
        const response = await fetch(SCRIPT_URL, {
            method: "POST",
            headers: { "Content-Type": "text/plain;charset=utf-8" },
            body: JSON.stringify({ action: "deletePlayer", account, adminPassword })
        });
        const result = JSON.parse(await response.text());
        message.textContent = result.message;
        if (result.success) {
            document.getElementById("deleteAccount").value = "";
            document.getElementById("adminPassword").value = "";
        }
    } catch (error) {
        message.textContent = "連線失敗，請稍後再試";
        console.error(error);
    }
}

window.addEventListener("DOMContentLoaded", loadPlayers);