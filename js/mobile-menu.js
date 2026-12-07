(function () {
    const mobile = window.matchMedia("(max-width: 800px)");
    const body = document.body;
    const sidebar = document.querySelector(".sidebar");
    const stage = document.querySelector(".stage");
    const toggle = document.querySelector(".menu-toggle");
    const backdrop = document.querySelector(".menu-backdrop");
    let opened = false;

    function setOpen(value, restoreFocus = false) {
        opened = value && mobile.matches && body.classList.contains("main-ready");
        body.classList.toggle("menu-open", opened);
        toggle.setAttribute("aria-expanded", String(opened));
        toggle.setAttribute("aria-label", opened ? "메뉴 닫기" : "메뉴 열기");
        sidebar.inert = !body.classList.contains("main-ready") || (mobile.matches && !opened);
        stage.inert = opened;
        if (restoreFocus && mobile.matches) toggle.focus();
    }

    toggle.addEventListener("click", function () {
        setOpen(!opened);
    });

    backdrop.addEventListener("click", function () {
        setOpen(false, true);
    });

    sidebar.querySelectorAll(".nav-item").forEach(function (button) {
        button.addEventListener("click", function () {
            if (mobile.matches) setOpen(false, true);
        });
    });

    document.addEventListener("keydown", function (event) {
        if (!opened) return;
        if (event.key === "Escape") {
            event.preventDefault();
            setOpen(false, true);
        }
        if (event.key === "Tab") {
            const controls = [toggle, ...sidebar.querySelectorAll(".nav-item, .sidebar-social a")];
            const index = controls.indexOf(document.activeElement);
            const next = (index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length;
            event.preventDefault();
            controls[next].focus();
        }
    });

    mobile.addEventListener("change", function () {
        const focusedInMenu = sidebar.contains(document.activeElement);
        const focusedToggle = document.activeElement === toggle;
        setOpen(false, focusedInMenu && mobile.matches);
        if (!mobile.matches && focusedToggle) sidebar.querySelector(".nav-item.active").focus();
    });

    const observer = new MutationObserver(function () {
        if (!body.classList.contains("main-ready")) return;
        setOpen(false);
        observer.disconnect();
    });
    if (body.classList.contains("main-ready")) setOpen(false);
    else observer.observe(body, { attributes: true, attributeFilter: ["class"] });
    setOpen(false);
})();

/* Social links */
document.querySelectorAll(".sidebar-social a").forEach(function (link) {
    link.addEventListener("click", function (event) {
        const address = link.getAttribute("href").trim();
        if (!address || address === "#") event.preventDefault();
    });
});
