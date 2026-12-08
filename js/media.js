"use strict";

/* Visual links */
document.querySelectorAll("a.visual-link").forEach(function (link) {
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
/* Advertisement preview */
(function () {
    const button = document.querySelector(".visual-video-toggle");
    if (!button) return;
    const video = button.querySelector("video");
    const adDialog = document.querySelector(".advertisement-modal");
    let playing = false;
    let version = 0;

    function stop() {
        playing = false;
        version++;
        video.pause();
        video.currentTime = 0;

    }

    async function play() {
        if (button.closest("[inert]") || button.closest(".dragging") || document.hidden) return;
        playing = true;
        const current = ++version;

        try {
            await video.play();
            if (current !== version && !playing) video.pause();
        } catch {
            if (current === version) stop();
        }
    }

    button.addEventListener("pointerenter", function (event) {
        if (event.pointerType === "mouse") play();
    });
    button.addEventListener("pointerleave", function (event) {
        if (event.pointerType === "mouse") stop();
    });
    button.addEventListener("click", function () {
        stop();
        openAdvertisement("images/ADVERTISEMENT2.png", "광고", "동고리 광고 2번");
    });
    function openAdvertisement(source, title, description) {
        const image = adDialog.querySelector("img");
        image.src = source;
        image.alt = description;
        adDialog.querySelector("h2").textContent = title;
        adDialog.showModal();
        adDialog.scrollTop = 0;
    }

    document.querySelector(".bus-stop-open").addEventListener("click", function (event) {
        event.preventDefault();
        stop();
        openAdvertisement(this.getAttribute("href"), "정류장 광고", "동고리 정류장 광고");
    });

    document.querySelectorAll(".visual-image-open").forEach(function (link) {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            stop();
            openAdvertisement(link.getAttribute("href"), link.dataset.title, link.querySelector("img").alt);
        });
    });
    adDialog.querySelector(".advertisement-close").addEventListener("click", function () {
        adDialog.close();
    });
    adDialog.addEventListener("click", function (event) {
        if (event.target !== adDialog) return;
        const rect = adDialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) adDialog.close();
    });
    button.addEventListener("focus", play);
    button.addEventListener("blur", stop);
    video.addEventListener("error", stop);
    document.addEventListener("portfolio-page-change", stop);
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) stop();
    });
    new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) stop();
    }).observe(button);
})();

