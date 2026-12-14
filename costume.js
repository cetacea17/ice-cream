// ===== 角色換裝：共用資料與套用邏輯（封面、劇情頁都會用到） =====
const COSTUMES = [
    { id: "classic", name: "小勛",   img: "assets/costume_classic.png", scene2: "assets/costume_classic_scene2.png" },
    { id: "girl",    name: "小鈴", img: "assets/costume_girl.png",    scene2: "assets/costume_girl_scene2.png" },
    { id: "glasses", name: "高高",   img: "assets/costume_glasses.png", scene2: "assets/costume_glasses_scene2.png" }
];

function getCostumeId() {
    try {
        const id = localStorage.getItem("costume");
        if (COSTUMES.some(c => c.id === id)) return id;
    } catch (e) {}
    return COSTUMES[0].id;
}

function saveCostumeId(id) {
    try { localStorage.setItem("costume", id); } catch (e) {}
}

// 把目前選擇的服裝套到所有標記 data-player-img 的圖片上；
// 另外標記 data-scene2 的圖片（第二幕被趕出公司）會換成該角色的第二幕專用圖
function applyCostume(id) {
    const c = COSTUMES.find(x => x.id === id) || COSTUMES[0];
    document.querySelectorAll("[data-player-img]").forEach(img => {
        img.src = img.hasAttribute("data-scene2") ? c.scene2 : c.img;
        img.dataset.costume = c.id;
    });
}

applyCostume(getCostumeId());
