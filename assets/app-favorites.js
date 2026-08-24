// favorites.html 전용 로직: 로그인 필요/로딩/목록/빈 목록 4개 상태 전환.
(function () {
    function $(id) { return document.getElementById(id); }

    const dateFormatter = new Intl.DateTimeFormat("ko-KR", { year: "numeric", month: "2-digit", day: "2-digit" });
    function formatDate(iso) {
        return dateFormatter.format(new Date(iso)) + " 담음";
    }

    function setState(state) {
        ["login-required", "loading", "list", "empty"].forEach(function (s) {
            $("state-" + s).classList.toggle("hidden", s !== state);
        });
    }

    function cardNode(item) {
        const tpl = $("fav-card-template");
        const node = tpl.content.firstElementChild.cloneNode(true);
        const img = node.querySelector("[data-field=image]");
        if (item.image_url) {
            img.src = item.image_url;
            img.alt = item.name;
        } else {
            img.remove();
        }
        node.querySelector("[data-field=name]").textContent = item.name;
        const categoryEl = node.querySelector("[data-field=category]");
        if (item.category) categoryEl.textContent = item.category; else categoryEl.remove();
        node.querySelector("[data-field=address]").textContent = item.address || "";
        node.querySelector("[data-field=date]").textContent = formatDate(item.created_at);

        const callBtn = node.querySelector("[data-action=call]");
        if (item.phone) {
            callBtn.href = "tel:" + item.phone;
        } else {
            callBtn.remove();
        }

        const mapLink = node.querySelector("[data-action=map]");
        if (item.place_url) {
            mapLink.href = item.place_url;
        } else if (item.lat && item.lng) {
            mapLink.href = "https://map.kakao.com/link/map/" + encodeURIComponent(item.name) + "," + item.lat + "," + item.lng;
        } else {
            mapLink.href = "https://map.kakao.com/?q=" + encodeURIComponent(item.name + " " + (item.address || ""));
        }

        node.querySelector("[data-action=remove]").addEventListener("click", function (e) {
            const btn = e.currentTarget;
            btn.disabled = true;
            window.Favorites.toggle({ id: item.restaurant_id, name: item.name }).then(function (result) {
                if (result.error) {
                    btn.disabled = false;
                    return;
                }
                node.remove();
                if ($("fav-grid").children.length === 0) setState("empty");
            });
        });

        return node;
    }

    function loadList() {
        setState("loading");
        window.Favorites.list().then(function (result) {
            const grid = $("fav-grid");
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
