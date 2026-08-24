// index.html 홈 화면의 "지금 인기 맛집 TOP 5" 섹션.
// saved_restaurants는 RLS로 본인 행만 조회되므로, 전체 집계는 Supabase의
// get_popular_restaurants() 함수(SECURITY DEFINER)를 RPC로 호출해 가져온다.
// 이 함수는 가게 이름과 담긴 횟수만 반환하고 누가 담았는지는 알 수 없다.
(function () {
    function $(id) { return document.getElementById(id); }

    function setFavState(btn, saved) {
        btn.setAttribute("aria-pressed", saved ? "true" : "false");
        btn.querySelector(".material-symbols-outlined").style.fontVariationSettings = saved ? "'FILL' 1" : "'FILL' 0";
    }

    function itemNode(rank, item) {
        const tpl = $("popular-item-template");
        const node = tpl.content.firstElementChild.cloneNode(true);
        node.querySelector("[data-field=rank]").textContent = rank;
        node.querySelector("[data-field=name]").textContent = item.name;
        node.querySelector("[data-field=count]").textContent = item.save_count + "번 담김";

        const favItem = {
            id: item.restaurant_id,
            name: item.name,
            category: item.category,
            address: item.address,
            phone: item.phone,
            imageUrl: item.image_url,
            lat: item.lat,
            lng: item.lng,
            placeUrl: item.place_url
        };
        const favBtn = node.querySelector("[data-action=favorite]");
        window.Favorites.isSaved(favItem.id).then(function (saved) { setFavState(favBtn, saved); });
        favBtn.addEventListener("click", function () {
            favBtn.disabled = true;
            window.Favorites.toggle(favItem).then(function (result) {
                favBtn.disabled = false;
                if (!result.error) setFavState(favBtn, result.saved);
            });
        });

        return node;
    }

    async function load() {
        const { data, error } = await window.Auth.client.rpc("get_popular_restaurants", { result_limit: 5 });
        if (error || !data || data.length === 0) return;

        const list = $("popular-list");
        list.innerHTML = "";
        data.forEach(function (item, i) {
            list.appendChild(itemNode(i + 1, item));
        });
        $("popular-section").classList.remove("hidden");
    }

    document.addEventListener("DOMContentLoaded", load);
})();
