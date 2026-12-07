"use strict";

/* Project gallery */
document.querySelectorAll(".brand-page, .visual-page").forEach(function (section) {
    const track = section.querySelector(".project-track");
    const cards = Array.from(section.querySelectorAll(".project-card, .visual-work"));
    const previous = section.querySelector(".project-prev");
    const next = section.querySelector(".project-next");
    const status = section.querySelector(".project-status");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let selected = 0;
    let pointer = null;
    let startX = 0;
    let startScroll = 0;
    let dragged = false;
    let suppressClick = false;
    let clickTimer;
    let scrollAnimation = null;
    let targetLeft = null;

    function updateControls() {
        const maxScroll = track.scrollWidth - track.clientWidth;
        selected = cards.reduce(function (closest, card, index) {
            const position = card.offsetLeft - cards[0].offsetLeft;
            const current = cards[closest].offsetLeft - cards[0].offsetLeft;
            return Math.abs(position - track.scrollLeft) < Math.abs(current - track.scrollLeft)
                ? index
                : closest;
        }, 0);

        if (maxScroll > 2 && track.scrollLeft >= maxScroll - 2) {
            selected = cards.length - 1;
        }

        const position = targetLeft ?? track.scrollLeft;
        previous.disabled = position <= 2;
        next.disabled = maxScroll <= 2 || position >= maxScroll - 2;
        if (status) status.textContent = `${selected + 1} / ${cards.length}`;
    }

    function cancelScroll() {
        if (scrollAnimation !== null) cancelAnimationFrame(scrollAnimation);
        scrollAnimation = null;
        targetLeft = null;
    }

    function scrollToPosition(left) {
        cancelScroll();
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        const target = Math.max(0, Math.min(maxScroll, left));
        const from = track.scrollLeft;
        targetLeft = target;
        updateControls();

        if (reducedMotion.matches || Math.abs(target - from) < 1) {
            track.scrollLeft = target;
            targetLeft = null;
            updateControls();
            return;
        }

        const started = performance.now();
        function animate(now) {
            const progress = Math.min(1, (now - started) / 400);
            const eased = 1 - Math.pow(1 - progress, 3);
            track.scrollLeft = from + (target - from) * eased;
            if (progress < 1) {
                scrollAnimation = requestAnimationFrame(animate);
            } else {
                track.scrollLeft = target;
                scrollAnimation = null;
                targetLeft = null;
                updateControls();
            }
        }
        scrollAnimation = requestAnimationFrame(animate);
    }

    function selectCard(index) {
        const target = Math.max(0, Math.min(cards.length - 1, index));
        scrollToPosition(cards[target].offsetLeft - cards[0].offsetLeft);
    }

    function moveTrack(direction) {
        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
        const position = Math.max(0, Math.min(maxScroll, targetLeft ?? track.scrollLeft));
        const stops = cards.map(function (card) {
            return Math.max(0, Math.min(maxScroll, card.offsetLeft - cards[0].offsetLeft));
        });
        stops.push(0, maxScroll);
        stops.sort(function (a, b) {
            return a - b;
        });

        const target =
            direction < 0
                ? (stops.reverse().find(function (stop) {
                      return stop < position - 2;
                  }) ?? 0)
                : (stops.find(function (stop) {
                      return stop > position + 2;
                  }) ?? maxScroll);
        scrollToPosition(target);
    }

    previous.addEventListener("click", function () {
        moveTrack(-1);
    });

    next.addEventListener("click", function () {
        moveTrack(1);
    });

    track.addEventListener("scroll", updateControls, { passive: true });
    new ResizeObserver(function () {
        cancelScroll();
        updateControls();
    }).observe(track);
    track.addEventListener("wheel", cancelScroll, { passive: true });
    track.addEventListener("touchstart", cancelScroll, { passive: true });

    /* Drag */
    track.addEventListener("dragstart", function (event) {
        event.preventDefault();
    });

    track.addEventListener("pointerdown", function (event) {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        cancelScroll();
        pointer = event.pointerId;
        startX = event.clientX;
        startScroll = track.scrollLeft;
        dragged = false;
        suppressClick = false;
        clearTimeout(clickTimer);
    });

    track.addEventListener("pointermove", function (event) {
        if (event.pointerId !== pointer) return;
        const distance = event.clientX - startX;
        if (!dragged && Math.abs(distance) < 7) return;
        if (!dragged) {
            dragged = true;
            track.setPointerCapture(pointer);
            track.classList.add("dragging");
            stopVideos();
        }
        event.preventDefault();
        track.scrollLeft = startScroll - distance;
    });

    function endDrag(event) {
        if (event.pointerId !== pointer) return;
        if (track.hasPointerCapture(pointer)) track.releasePointerCapture(pointer);
        pointer = null;
        track.classList.remove("dragging");
        if (dragged) {
            suppressClick = true;
            clickTimer = setTimeout(function () {
                suppressClick = false;
            }, 350);
            updateControls();
            selectCard(selected);
        }
        dragged = false;
    }

    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    track.addEventListener(
        "click",
        function (event) {
            if (!suppressClick) return;
            event.preventDefault();
            event.stopPropagation();
            suppressClick = false;
        },
        true
    );

    /* Video */
    function stopVideos() {
        cards.forEach(function (card) {
            card.dataset.playing = "false";
            const video = card.querySelector("video");
            if (!video) return;
            video.pause();
            if (video.readyState > 0) video.currentTime = 0;
        });
    }

    cards.forEach(function (card) {
        const video = card.querySelector("video");

        if (!video || card.classList.contains("visual-work")) return;

        async function playVideo() {
            if (dragged || document.hidden || section.inert || reducedMotion.matches) return;
            stopVideos();
            card.dataset.playing = "true";
            try {
                await video.play();
                if (card.dataset.playing !== "true" || section.inert || document.hidden) {
                    video.pause();
                }
            } catch {
                card.dataset.playing = "false";
            }
        }

        function stopVideo() {
            card.dataset.playing = "false";
            if (!video) return;
            video.pause();
            if (video.readyState > 0) video.currentTime = 0;
        }

        card.addEventListener("pointerenter", playVideo);
        card.addEventListener("pointerleave", stopVideo);
        card.addEventListener("focusin", playVideo);
        card.addEventListener("focusout", stopVideo);
    });

    document.addEventListener("visibilitychange", stopVideos);
    document.addEventListener("portfolio-page-change", stopVideos);
    reducedMotion.addEventListener("change", stopVideos);
    updateControls();
});

/* Ceiling spotlight */
(function () {
    const stage = document.querySelector(".stage");
    const light = document.createElement("div");
    const beam = document.createElement("div");
    let activeCard = null;

    light.className = "ceiling-light";
    light.setAttribute("aria-hidden", "true");
    beam.className = "ceiling-light-beam";
    light.append(beam);
    document.body.append(light);

    function hideLight() {
        light.classList.remove("is-on");
        activeCard = null;
    }

    function showLight(card) {
        const page = card.closest(".brand-page, .media-page");
        if (document.hidden || !page || page.inert || document.querySelector("dialog[open]"))
            return;
        if (card.closest(".project-track")?.classList.contains("dragging")) return;
        const bounds = stage.getBoundingClientRect();
        const image = card.querySelector("video, img").getBoundingClientRect();
        activeCard = card;
        light.style.left = `${bounds.left}px`;
        beam.style.left = `${image.left + image.width / 2 - bounds.left}px`;
        beam.style.width = `${image.width * 1.3}px`;
        beam.style.height = `${Math.max(120, image.top + image.height * 0.85)}px`;
        light.classList.add("is-on");
    }

    document.querySelectorAll(".project-card, .visual-work, .short-item").forEach(function (card) {
        card.addEventListener("pointerenter", function () {
            showLight(card);
        });
        card.addEventListener("pointermove", function (event) {
            if (event.buttons === 0) showLight(card);
        });
        card.addEventListener("pointerleave", hideLight);
        card.addEventListener("pointerdown", hideLight);
        card.addEventListener("focusin", function () {
            showLight(card);
        });
        card.addEventListener("focusout", hideLight);
    });

    document.querySelectorAll(".project-track, .media-page").forEach(function (track) {
        track.addEventListener("scroll", hideLight, { passive: true });
    });
    stage.addEventListener("scroll", hideLight, { passive: true });
    document.addEventListener("portfolio-page-change", hideLight);
    document.addEventListener("visibilitychange", hideLight);
    window.addEventListener("resize", function () {
        if (activeCard) showLight(activeCard);
    });
})();



/* Stage floor shadows */
document.querySelectorAll(".brand-page, .media-page").forEach(function (section) {
    const track = section.querySelector(".project-track, .shorts-grid");
    if (!track) return;
    const cards = Array.from(track.querySelectorAll(".project-card, .visual-work, .short-item"));
    const layer = document.createElement("div");
    let frame = null;
    layer.className = "stage-floor-shadows";
    layer.setAttribute("aria-hidden", "true");
    const shadows = cards.map(function () {
        const shadow = document.createElement("span");
        shadow.className = "stage-floor-shadow";
        layer.appendChild(shadow);
        return shadow;
    });
    section.appendChild(layer);

    function clearActive() {
        shadows.forEach(function (shadow) {
            shadow.classList.remove("is-active");
        });
    }

    function update() {
        frame = null;
        const bounds = section.getBoundingClientRect();
        cards.forEach(function (card, index) {
            const rect = card.getBoundingClientRect();
            shadows[index].style.left = (rect.left + rect.width / 2 - bounds.left) + "px";
            shadows[index].style.width = (rect.width * 0.95) + "px";
        });
    }

    function schedule() {
        if (frame === null) frame = requestAnimationFrame(update);
    }

    cards.forEach(function (card, index) {
        function activate() {
            clearActive();
            if (section.inert || track.classList.contains("dragging") || document.querySelector("dialog[open]")) return;
            schedule();
            shadows[index].classList.add("is-active");
        }
        card.addEventListener("pointerenter", activate);
        card.addEventListener("pointermove", function (event) {
            if (event.buttons === 0) activate();
        });
        card.addEventListener("pointerleave", clearActive);
        card.addEventListener("focusin", activate);
        card.addEventListener("focusout", clearActive);
    });
    track.addEventListener("pointerdown", clearActive);
    track.addEventListener("scroll", function () {
        clearActive();
        schedule();
    }, { passive: true });
    new ResizeObserver(schedule).observe(track);
    document.addEventListener("portfolio-page-change", function () {
        clearActive();
        schedule();
    });
    document.addEventListener("visibilitychange", clearActive);
    schedule();
});

/* Stage entrance video */
(function () {
    const sections = Array.from(document.querySelectorAll(".brand-page, .media-page"));
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const overlay = document.createElement("div");
    const video = document.createElement("video");
    const visited = new WeakSet();
    let current = null;
    let watchdog;
    let generation = 0;

    overlay.className = "stage-curtain-video";
    overlay.setAttribute("aria-hidden", "true");
    video.src = "images/CURTAIN.mp4";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    overlay.appendChild(video);

    function stop() {
        generation++;
        clearTimeout(watchdog);
        video.pause();
        overlay.remove();
        overlay.classList.remove("is-ending");
        current = null;
    }

    async function enter() {
        const section = sections.find(function (item) {
            return item.classList.contains("content-arrived") && !item.inert;
        });
        if (section === current) return;
        stop();
        if (!section || visited.has(section) || reducedMotion.matches || document.hidden) return;
        visited.add(section);
        current = section;
        const request = generation;
        section.appendChild(overlay);
        video.currentTime = 0;
        watchdog = setTimeout(stop, 6500);
        try {
            await video.play();
            if (request !== generation && !current) video.pause();
        } catch {
            if (request === generation) stop();
        }
    }

    video.addEventListener("timeupdate", function () {
        if (Number.isFinite(video.duration) && video.duration - video.currentTime <= 0.4) {
            overlay.classList.add("is-ending");
        }
    });
    video.addEventListener("ended", stop);
    video.addEventListener("error", stop);
    document.addEventListener("portfolio-page-change", enter);
    document.addEventListener("visibilitychange", function () {
        if (document.hidden) stop();
    });
    reducedMotion.addEventListener("change", stop);
    const observer = new MutationObserver(function () {
        if (current && !current.classList.contains("content-arrived")) stop();
    });
    sections.forEach(function (section) {
        observer.observe(section, { attributes: true, attributeFilter: ["class"] });
    });
})();

