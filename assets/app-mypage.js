// mypage.html(맛집 주머니) 전용 로직: 로그인 필요/로딩/목록/빈 목록 4개 상태 전환.
(function () {
    function $(id) { return document.getElementById(id); }

    function setState(state) {
        ["login-required", "loading", "list", "empty"].forEach(function (s) {
            $("state-" + s).classList.toggle("hidden", s !== state);
        });
    }

    function formatDate(iso) {
        const d = new Date(iso);
        return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0") + " 담음";
    }

    function googleMapUrl(item) {
        const query = (item.lat && item.lng) ? (item.lat + "," + item.lng) : (item.name + " " + (item.address || ""));
        return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
    }

    function cardNode(item) {
        const tpl = $("bag-card-template");
        const node = tpl.content.firstElementChild.cloneNode(true);
        node.querySelector("[data-field=name]").textContent = item.name;
        node.querySelector("[data-field=category]").textContent = item.category || "";
        node.querySelector("[data-field=address]").textContent = item.address || "";
        node.querySelector("[data-field=date]").textContent = formatDate(item.created_at);
        node.querySelector("[data-action=google-map]").href = googleMapUrl(item);

        node.querySelector("[data-action=remove]").addEventListener("click", function (e) {
            const btn = e.currentTarget;
            btn.disabled = true;
            window.Favorites.remove(item.id).then(function (result) {
                if (result.error) {
                    btn.disabled = false;
                    return;
                }
                node.remove();
                if ($("bag-grid").children.length === 0) setState("empty");
            });
        });

        return node;
    }

    function loadList() {
        setState("loading");
        window.Favorites.list().then(function (result) {
            const grid = $("bag-grid");
            grid.innerHTML = "";
            result.items.forEach(function (item) {
                grid.appendChild(cardNode(item));
            });
            setState(result.items.length ? "list" : "empty");
        });
    }

    document.addEventListener("DOMContentLoaded", function () {
        $("login-required-btn").addEventListener("click", function () {
            window.openAuthModal();
        });
        window.Auth.onChange(function (user) {
            if (user) loadList();
            else setState("login-required");
        });
    });
})();
