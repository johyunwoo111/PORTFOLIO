"use strict";
(() => {
    /* Elements */
    const stage = document.querySelector(".stage");
    const hero = document.querySelector(".hero");
    let activeAbout = false;
    const about = document.querySelector(".about-page");
    const hair = document.querySelector(".hair-video");
    const photo = document.querySelector(".hair-portrait");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let timer,
        watchdog,
        version = 0;

    /* Skill meters */
    const skillMeters = Array.from(about.querySelectorAll(".skill-list meter"), function (meter) {
        return { element: meter, target: meter.value };
    });
    let skillFrame = null;

    function resetSkills() {
        cancelAnimationFrame(skillFrame);
        skillFrame = null;
        skillMeters.forEach(function (skill) {
            skill.element.value = reduce.matches ? skill.target : 0;
        });
    }

    function fillSkills() {
        resetSkills();
        if (reduce.matches) return;
        const start = performance.now();
        const duration = 1300;
        const stagger = 90;

        function tick(now) {
            let complete = true;
            skillMeters.forEach(function (skill, index) {
                const progress = Math.min(1, Math.max(0, (now - start - index * stagger) / duration));
                const ease = 1 - Math.pow(1 - progress, 3);
                skill.element.value = skill.target * ease;
                if (progress < 1) complete = false;
            });
            skillFrame = complete ? null : requestAnimationFrame(tick);
        }

        skillFrame = requestAnimationFrame(tick);
    }

    resetSkills();
    reduce.addEventListener("change", function () {
        if (activeAbout) fillSkills();
        else resetSkills();
    });

    /* Hair animation */
    function stop() {
        version++;
        clearTimeout(timer);
        clearTimeout(watchdog);
        hair.pause();
        photo.classList.remove("playing");
    }

    function schedule(delay = 8000) {
        clearTimeout(timer);
        if (!activeAbout || document.hidden || reduce.matches) return;
        timer = setTimeout(play, delay);
    }

    async function play() {
        if (!activeAbout || document.hidden || reduce.matches) return;
        const current = ++version;
        try {
            hair.currentTime = 0;
            await hair.play();
            if (current !== version || !activeAbout || document.hidden || reduce.matches) {
                hair.pause();
                return;
            }
            photo.classList.add("playing");
            watchdog = setTimeout(() => {
                stop();
                schedule();
            }, 8500);
        } catch {
            stop();
            schedule();
        }
    }
    hair.addEventListener("ended", () => {
        stop();
        schedule();
    });
    hair.addEventListener("error", stop);
    document.addEventListener("visibilitychange", () => {
        stop();
        if (!document.hidden) schedule(2000);
    });
    reduce.addEventListener("change", () => {
        stop();
        schedule();
    });

    /* Page navigation */
    function activate(index) {
        const isAbout = index === 1;
        const menu = pageMenus[index];
        activeAbout = isAbout;
        document.body.classList.toggle("show-about", isAbout);
        document.querySelectorAll(".nav-item").forEach((button) => {
            const selected = button.dataset.page === menu;
            button.classList.toggle("active", selected);
            if (selected) button.setAttribute("aria-current", "page");
            else button.removeAttribute("aria-current");
        });
        stop();
        if (isAbout) schedule(2000);
        document.dispatchEvent(
            new CustomEvent("portfolio-page-change", {
                detail: { page: menu }
            })
        );
    }

    const pages = [
        hero,
        about,
        ...document.querySelectorAll(".brand-page"),
        document.querySelector(".visual-page"),
        document.querySelector(".shorts-page")
    ];
    const pageMenus = [
        "HOME",
        "ABOUT ME",
        "Branding Projects",
        "Branding Projects",
        "Visual Content",
        "SHORT-FORM"
    ];
    let enabled = false,
        moving = false,
        current = 0,
        frameId,
        touchY = null;
    let wheelTotal = 0,
        wheelTime = 0,
        lastMove = 0;
    function settled() {
        stage.scrollTop = pages[current].offsetTop;
        moving = false;
        pages.forEach((page, i) => {
            page.inert = i !== current;
            page.classList.toggle("content-arrived", i === current);
        });
        if (activeAbout && current !== 1) resetSkills();
        if (current === 1 && !activeAbout) fillSkills();
        activate(current);
    }

    function moveTo(index) {
        if (!enabled || moving || index < 0 || index >= pages.length || index === current) return;
        moving = true;
        lastMove = performance.now();
        // Start the entrance before the destination scrolls into view.
        pages[index].classList.add("content-arrived");
        const from = stage.scrollTop;
        current = index;
        const target = pages[index].offsetTop;
        const start = performance.now();
        if (reduce.matches) {
            settled();
            return;
        }
        const tick = (now) => {
            const p = Math.min(1, (now - start) / 700);
            const ease = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
            stage.scrollTop = from + (target - from) * ease;
            if (p < 1) frameId = requestAnimationFrame(tick);
            else settled();
        };
        frameId = requestAnimationFrame(tick);
    }

    function canScrollContent(direction) {
        const page = pages[current];
        return direction > 0
            ? page.scrollTop + page.clientHeight < page.scrollHeight - 2
            : page.scrollTop > 2;
    }
    stage.addEventListener(
        "wheel",
        (event) => {
            if (!enabled || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))
                return;
            if (moving) {
                event.preventDefault();
                return;
            }
            const direction = Math.sign(event.deltaY);
            if (!direction || canScrollContent(direction)) return;
            event.preventDefault();
            const now = performance.now();
            if (now - lastMove < 950) return;
            if (now - wheelTime > 180 || Math.sign(wheelTotal) !== direction) wheelTotal = 0;
            wheelTime = now;
            wheelTotal +=
                event.deltaY *
                (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? stage.clientHeight : 1);
            if (Math.abs(wheelTotal) >= 35) {
                wheelTotal = 0;
                moveTo(current + direction);
            }
        },
        { passive: false }
    );
    stage.addEventListener(
        "touchstart",
        (event) => {
            touchY = event.touches.length === 1 ? event.touches[0].clientY : null;
        },
        { passive: true }
    );
    stage.addEventListener(
        "touchmove",
        (event) => {
            if (!enabled || touchY === null || event.touches.length !== 1) return;
            const delta = touchY - event.touches[0].clientY;
            if (moving) {
                event.preventDefault();
                return;
            }
            if (Math.abs(delta) < 55 || canScrollContent(Math.sign(delta))) return;
            event.preventDefault();
            touchY = null;
            moveTo(current + Math.sign(delta));
        },
        { passive: false }
    );
    stage.addEventListener(
        "touchend",
        () => {
            touchY = null;
        },
        { passive: true }
    );
    document.addEventListener("keydown", (event) => {
        if (
            !enabled ||
            document.querySelector("dialog[open]") ||
            event.target.closest('input,textarea,select,button,a,[contenteditable="true"]')
        )
            return;
        const direction = ["ArrowDown", "PageDown", " "].includes(event.key)
            ? 1
            : ["ArrowUp", "PageUp"].includes(event.key)
                ? -1
                : 0;
        if (!direction || canScrollContent(direction)) return;
        event.preventDefault();
        moveTo(current + direction);
    });
    window.addEventListener("resize", () => {
        if (!enabled) return;
        cancelAnimationFrame(frameId);
        settled();
    });
    window.enablePortfolioScroll = () => {
        if (enabled) return;
        enabled = true;
        pages.forEach(function (page) {
            page.hidden = false;
        });
        stage.scrollTop = 0;
        settled();
    };
    window.showPortfolioPage = function (page) {
        const destination = page === "My Resume" ? "ABOUT ME" : page;
        const index = pageMenus.indexOf(destination);
        if (index < 0) return false;
        window.enablePortfolioScroll();
        moveTo(index);
        return true;
    };
})();
