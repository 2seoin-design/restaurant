// index.html 홈 화면의 "맞춤 추천" 섹션. 로그인 + 담은 가게가 있을 때만 노출된다.
// 내가 담은 가게들(RLS로 본인 행만 조회됨) 중 가장 자주 담은 카테고리를 찾아
// 그 카테고리로 카카오 검색을 돌리고, 이미 담은 가게는 결과에서 뺀다.
(function () {
    function $(id) { return document.getElementById(id); }

    function topCategory(items) {
        const counts = {};
        items.forEach(function (item) {
            if (!item.category) return;
            counts[item.category] = (counts[item.category] || 0) + 1;
        });
        let best = null;
        Object.keys(counts).forEach(function (cat) {
            if (!best || counts[cat] > counts[best]) best = cat;
        });
        return best;
    }

    function cardNode(item) {
        const tpl = $("recommend-card-template");
        const node = tpl.content.firstElementChild.cloneNode(true);
        node.querySelector("[data-field=name]").textContent = item.name;
        node.querySelector("[data-field=category]").textContent = item.category;
        node.querySelector("[data-field=address]").textContent = item.address;

        node.querySelector("[data-action=map]").href = item.placeUrl ||
            ("https://map.kakao.com/?q=" + encodeURIComponent(item.name + " " + item.address));

        const favBtn = node.querySelector("[data-action=favorite]");
        favBtn.addEventListener("click", function () {
            favBtn.disabled = true;
            window.Favorites.toggle(item).then(function (result) {
                if (!result.error && result.saved) node.remove(); // 담으면 이미 담은 가게이므로 추천에서 제거
                else favBtn.disabled = false;
            });
        });

        return node;
    }

    async function load(user) {
        if (!user) {
            $("recommend-section").classList.add("hidden");
            return;
        }
        const saved = await window.Favorites.list();
        if (saved.error || saved.items.length === 0) return;

        const category = topCategory(saved.items);
        if (!category) return;

        const savedIds = new Set(saved.items.map(function (i) { return String(i.restaurant_id); }));

        const result = await searchRestaurants({ categoryLabel: category, categoryQueryTerm: category, size: 15 })
            .catch(function () { return null; });
        if (!result) return;

        const candidates = result.items.filter(function (item) { return !savedIds.has(String(item.id)); }).slice(0, 5);
        if (candidates.length === 0) return;

        $("recommend-title-text").textContent = category + " 맛집, 이런 곳은 어때요?";
        const grid = $("recommend-list");
        grid.innerHTML = "";
        candidates.forEach(function (item) {
            grid.appendChild(cardNode(item));
        });
        $("recommend-section").classList.remove("hidden");
    }

    document.addEventListener("DOMContentLoaded", function () {
        window.Auth.onChange(load);
    });
})();
