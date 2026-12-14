

const form = document.getElementById("registerForm");
const message = document.getElementById("message");
const button = document.getElementById("registerBtn");

function show(text) {
    const m = text.match(/^歡迎回來，(.*)！$/);
    if (m) {
        // 暱稱是玩家自己取的，不加注音，直接顯示
        const nick = m[1].replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
        message.innerHTML = LANG.html("歡迎回來，") + nick + LANG.html("！");
    } else {
        message.innerHTML = LANG.html(text);
    }
}

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const account = document.getElementById("account").value.trim();
    const password = document.getElementById("password").value;
    const nickname = document.getElementById("nickname").value.trim();

    if (password.length < 8) {
       show("密碼至少需要 8 個字元");
        return;
    }

    button.disabled = true;
    show("正在註冊，請稍候...") ;

    try {
        const response = await fetch(SCRIPT_URL, {
            method: "POST",
            headers: {
                "Content-Type": "text/plain;charset=utf-8"
            },
            body: JSON.stringify({
                account: account,
                password: password,
                nickname: nickname
            })
        });

        const text = await response.text();
console.log("Apps Script 回傳內容：", text);

const result = JSON.parse(text);
console.log("註冊結果：", result);

        show(result.message);

            if (result.success) {
            localStorage.setItem("account", result.account);
            localStorage.setItem("nickname", result.nickname);
            localStorage.setItem("token", result.token);
            show("即將進入劇情...");
            location.href = "story.html";
        }
    } catch (error) {
        show("連線失敗，請稍後再試。");
        console.error(error);
    }

    button.disabled = false;
});