"use strict";

/* Visual links */
document.querySelectorAll(".visual-link").forEach(function (link) {
    link.addEventListener("click", function (event) {
        const address = link.getAttribute("href").trim();
        if (!address || address === "#") {
            event.preventDefault();
            document.querySelector(".visual-link-notice").textContent =
                "준비하고 있습니다.";
        }
    });
});

/* Shorts popup */
(function () {
    const dialog = document.querySelector(".shorts-modal");
    const player = dialog.querySelector(".shorts-player");
    const title = dialog.querySelector("h2");
    const notice = dialog.querySelector(".shorts-play-notice");
    const closeButton = dialog.querySelector(".shorts-close");
    let generation = 0;

    document.querySelectorAll(".short-open").forEach(function (button) {
        button.addEventListener("click", async function () {
            const current = ++generation;
            title.textContent = button.dataset.title;
            notice.textContent = "";
            player.src = button.dataset.video;
            player.poster = button.querySelector("img").src;
            dialog.showModal();
            try {
                await player.play();
            } catch {
                if (dialog.open && current === generation) {
                    notice.textContent = "재생 버튼을 눌러 영상을 시작해주세요.";
                }
            }
        });
    });

    closeButton.addEventListener("click", function () {
        dialog.close();
    });

    dialog.addEventListener("click", function (event) {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
        ) {
            dialog.close();
        }
    });

    dialog.addEventListener("close", function () {
        generation++;
        player.pause();
        player.removeAttribute("src");
        player.load();
        notice.textContent = "";
    });

    player.addEventListener("error", function () {
        if (dialog.open)
            notice.textContent = "영상을 불러오지 못했습니다. 파일 경로를 확인해주세요.";
    });

    document.addEventListener("visibilitychange", function () {
        if (document.hidden) player.pause();
    });
})();
