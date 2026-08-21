// 홈 화면 헤더의 햄버거 메뉴: 찜 목록 링크 + 로그인/로그아웃을 담은 드롭다운.
(function () {
    function $(id) { return document.getElementById(id); }

    document.addEventListener("DOMContentLoaded", function () {
        const btn = $("menu-btn");
        const dropdown = $("menu-dropdown");
        const authRow = $("menu-auth-row");
        if (!btn || !dropdown || !authRow) return;

        function close() {
            dropdown.classList.add("hidden");
            btn.setAttribute("aria-expanded", "false");
        }
        function open() {
            dropdown.classList.remove("hidden");
            btn.setAttribute("aria-expanded", "true");
        }

        btn.addEventListener("click", function (e) {
            e.stopPropagation();
            if (dropdown.classList.contains("hidden")) open(); else close();
        });
        dropdown.addEventListener("click", function (e) { e.stopPropagation(); });
        document.addEventListener("click", close);
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") close();
        });

        window.Auth.onChange(function (user) {
            authRow.innerHTML = "";
            const row = document.createElement("button");
            row.type = "button";
            row.className = "w-full flex items-center gap-2 px-4 py-3 text-body-md font-body-md text-on-surface hover:bg-surface-container transition-colors text-left";
            const icon = document.createElement("span");
            icon.className = "material-symbols-outlined text-lg";
            icon.setAttribute("aria-hidden", "true");
            icon.textContent = user ? "logout" : "login";
            row.appendChild(icon);
            row.appendChild(document.createTextNode(user ? "로그아웃" : "로그인"));
            row.addEventListener("click", function () {
                close();
                if (user) window.Auth.signOut();
                else window.openAuthModal();
            });
            authRow.appendChild(row);
        });
    });
})();
