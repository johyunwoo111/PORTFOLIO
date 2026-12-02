(function () {
    const pointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const cursor = document.createElement("div");
    const root = document.documentElement;
    const asset = new Image();
    let ready = false;

    cursor.className = "portfolio-cursor";
    cursor.setAttribute("aria-hidden", "true");
    document.body.appendChild(cursor);

    asset.onload = function () {
        ready = true;
    };
    asset.src = new URL("../images/MOUSE CURSOR.png", document.currentScript.src).href;

    function hideCursor() {
        cursor.classList.remove("is-visible");
        root.classList.remove("has-custom-cursor");
    }

    document.addEventListener("pointermove", function (event) {
        const target = event.target;
        const nativeControl = target.closest("input, textarea, select, [contenteditable], video[controls], dialog[open]");

        if (!ready || !pointer.matches || event.pointerType !== "mouse" || nativeControl) {
            hideCursor();
            return;
        }

        cursor.style.transform = "translate3d(" + (event.clientX - 2) + "px, " + (event.clientY - 1) + "px, 0)";
        cursor.classList.toggle("is-clickable", Boolean(target.closest("a[href], button:not(:disabled), [role='button'], .project-track")));
        cursor.classList.add("is-visible");
        root.classList.add("has-custom-cursor");
    }, { passive: true });

    document.addEventListener("pointerleave", hideCursor);
    document.addEventListener("visibilitychange", hideCursor);
    window.addEventListener("blur", hideCursor);
    pointer.addEventListener("change", hideCursor);
})();

