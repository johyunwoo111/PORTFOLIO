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
    const youtubeLink = dialog.querySelector(".shorts-youtube-link");
    const closeButton = dialog.querySelector(".shorts-close");

    document.querySelectorAll(".short-open").forEach(function (button) {
        button.addEventListener("click", function () {
            const videoId = button.dataset.youtube;
            if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return;

            title.textContent = button.dataset.title;
            player.title = button.dataset.title + " YouTube 쇼츠";
            youtubeLink.href = "https://www.youtube.com/shorts/" + videoId;
            player.src = "https://www.youtube.com/embed/" + videoId + "?autoplay=1&playsinline=1&rel=0";
            dialog.showModal();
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
        player.removeAttribute("src");
    });

    document.addEventListener("visibilitychange", function () {
        if (document.hidden && dialog.open) dialog.close();
    });
})();
