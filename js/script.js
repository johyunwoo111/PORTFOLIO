"use strict";

/* Elements */
const $ = (s) => document.querySelector(s);
const lighting = $(".lighting"),
    frame = $(".portrait-frame");
const intro = $(".intro-overlay"),
    film = $(".intro-film"),
    stageVideo = $(".stage-video");
const wink = $(".wink-video"),
    portrait = $(".portrait");
const nameText = $(".name"),
    greeting = $(".greeting"),
    writing = $(".writing"),
    role = $(".role");
const sidebar = $(".sidebar"),
    skip = $(".skip");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const message = "반갑습니다.\n새로운 도전을 마다하지 않는 디자이너 입니다.";
let phase = "loading",
    timers = [],
    winkTimer,
    winkWatchdog,
    startupWatchdog,
    playWatchdog;
let morphAnimation;
const openingCurtain = $(".opening-curtain");
const openingVideo = openingCurtain.querySelector("video");
let curtainWatchdog;

function clearOpeningCurtain() {
    clearTimeout(curtainWatchdog);
    openingVideo.pause();
    openingCurtain.hidden = true;
}

function startEntrance() {
    if (phase !== "curtain") return;
    clearOpeningCurtain();
    phase = "loading";
    start();
}

async function startOpeningCurtain() {
    if (phase !== "loading") return;
    if (motion.matches) {
        finish();
        return;
    }
    phase = "curtain";
    curtainWatchdog = setTimeout(startEntrance, 6500);
    try {
        await openingVideo.play();
        if (phase !== "curtain") openingVideo.pause();
    } catch {
        startEntrance();
    }
}

openingVideo.addEventListener("ended", startEntrance);
openingVideo.addEventListener("error", startEntrance);

/* Timeline */
function later(fn, ms) {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
}

function clearTimeline() {
    timers.forEach(clearTimeout);
    timers = [];
}

/* Wink */
function scheduleWink(delay = 6000) {
    clearTimeout(winkTimer);
    if (phase !== "main" || motion.matches || document.hidden) return;
    winkTimer = setTimeout(playWink, delay);
}

function stopWink() {
    clearTimeout(winkWatchdog);
    frame.classList.remove("winking");
    wink.pause();
    scheduleWink();
}

async function playWink() {
    if (phase !== "main" || motion.matches || document.hidden) return;
    if ($("dialog")?.open || frame.getBoundingClientRect().bottom < 0) {
        scheduleWink();
        return;
    }
    try {
        wink.currentTime = 0;
        await wink.play();
        if (document.hidden || motion.matches) {
            stopWink();
            return;
        }
        frame.classList.add("winking");
        winkWatchdog = setTimeout(stopWink, 9000);
    } catch {
        stopWink();
    }
}
wink.addEventListener("ended", stopWink);
wink.addEventListener("error", stopWink);
document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
        clearTimeout(winkTimer);
        frame.classList.remove("winking");
        wink.pause();
        clearTimeout(winkWatchdog);
    } else scheduleWink();
});

/* Intro */
function enterMain() {
    phase = "main";
    document.body.classList.add("main-ready");
    window.enablePortfolioScroll?.();
    sidebar.inert = false;
    skip.hidden = true;

    scheduleWink(2400 + 2000);
}

function finish() {
    phase = "finishing";
    clearOpeningCurtain();
    clearTimeline();
    clearTimeout(startupWatchdog);
    clearTimeout(playWatchdog);
    stageVideo.pause();
    morphAnimation?.cancel();
    intro.hidden = true;
    lighting.classList.add("settled");
    frame.classList.add("visible");
    [nameText, greeting, role].forEach((el) => el.classList.add("visible"));
    writing.textContent = message;
    enterMain();
}

function revealText() {
    if (phase !== "morph") return;
    phase = "text";
    nameText.classList.add("visible");
    later(() => {
        role.classList.add("visible");
        greeting.classList.add("visible");
        Array.from(message).forEach((ch, i) =>
            later(() => {
                if (ch === "\n") {
                    writing.append(document.createElement("br"));
                    return;
                }
                const letter = document.createElement("span");
                letter.textContent = ch;
                if (ch === " ") letter.className = "space";
                writing.append(letter);
            }, i * 95)
        );
    }, 1100);
    later(enterMain, 7000);
}

function morphToPortrait() {
    if (!["loading", "intro"].includes(phase)) return;
    phase = "morph";
    clearTimeout(startupWatchdog);
    clearTimeout(playWatchdog);
    stageVideo.pause();
    intro.classList.add("morphing");
    lighting.classList.add("settled");
    const from = film.getBoundingClientRect(),
        to = frame.getBoundingClientRect();

    const diameter = from.height * 0.6;
    const centerX = 0.5,
        centerY = 0.435;
    film.style.transformOrigin = "50% 43.5%";
    const dx = to.left + to.width / 2 - (from.left + from.width * centerX);
    const dy = to.top + to.height / 2 - (from.top + from.height * centerY);
    const ring = $(".intro-ring");
    ring.style.left = "50%";
    ring.style.top = "43.5%";
    ring.style.width = ring.style.height = `${diameter}px`;
    morphAnimation = film.animate(
        [
            {
                clipPath: `circle(${Math.hypot(from.width, from.height)}px at 50% 43.5%)`,
                transform: "translate(0,0) scale(1)",
                offset: 0
            },
            {
                clipPath: `circle(${diameter / 2}px at 50% 43.5%)`,
                transform: "translate(0,0) scale(1)",
                offset: 0.38
            },
            {
                clipPath: `circle(${diameter / 2}px at 50% 43.5%)`,
                transform: `translate(${dx}px,${dy}px) scale(${to.width / diameter})`,
                offset: 1
            }
        ],
        { duration: 2700, easing: "cubic-bezier(.22,.61,.36,1)", fill: "forwards" }
    );
    later(() => {
        frame.classList.add("visible");
        film.style.transition = "opacity 850ms ease";
        film.style.opacity = "0";
    }, 2300);
    later(() => {
        intro.hidden = true;
        revealText();
    }, 3200);
}
stageVideo.addEventListener("ended", morphToPortrait);
stageVideo.addEventListener("error", () => {
    if (phase === "loading" || phase === "intro") finish();
});
stageVideo.addEventListener("timeupdate", () => {
    if (phase === "intro" && stageVideo.currentTime > 0.1) intro.classList.add("stage-lit");

    clearTimeout(playWatchdog);
    if (phase === "intro") playWatchdog = setTimeout(finish, 12000);
});

async function start() {
    if (phase !== "loading") return;
    if (motion.matches) {
        finish();
        return;
    }
    phase = "intro";
    try {
        await stageVideo.play();
        clearTimeout(startupWatchdog);
        if (phase !== "intro") {
            stageVideo.pause();
            return;
        }
        playWatchdog = setTimeout(finish, 12000);
    } catch {
        if (phase === "intro") finish();
    }
}
/* Navigation */
skip.addEventListener("click", finish);
motion.addEventListener("change", () => {
    if (motion.matches) {
        stopWink();
        finish();
    }
});
const dialog = $("dialog");
document.querySelectorAll(".nav-item").forEach((button) =>
    button.addEventListener("click", () => {
        if (window.showPortfolioPage?.(button.dataset.page)) {
            clearTimeout(winkTimer);
            clearTimeout(winkWatchdog);
            wink.pause();
            frame.classList.remove("winking");
            if (button.dataset.page === "HOME") scheduleWink(2000);
            return;
        }
        if (!dialog) return;
        dialog.querySelector("h2").textContent = button.dataset.page;
        dialog.showModal();
    })
);
$(".close-dialog")?.addEventListener("click", () => dialog.close());
startupWatchdog = setTimeout(() => {
    if (phase === "loading" || phase === "intro") finish();
}, 15000);
portrait
    .decode()
    .catch(() => { })
    .then(startOpeningCurtain);

document.addEventListener("portfolio-page-change", (event) => {
    clearTimeout(winkTimer);
    clearTimeout(winkWatchdog);
    wink.pause();
    frame.classList.remove("winking");
    if (event.detail.page === "HOME") scheduleWink(2000);
});

