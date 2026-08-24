// 맛집 저장(담기) 기능. 로그인한 사용자만 사용 가능 (window.Auth 기반).
// 실제 저장은 Supabase의 saved_restaurants 테이블에 하며, RLS로 본인 데이터만 접근 가능하다.
(function () {
    function table() {
        return window.Auth.client.from("saved_restaurants");
    }

    // 로그인 안 했으면 로그인 모달을 띄우고 저장하지 않는다.
    // 이미 저장된 항목이면 삭제(찜 해제), 아니면 추가한다.
    async function toggle(item) {
        const user = window.Auth.getUser();
        if (!user) {
            window.openAuthModal();
            return { saved: false, error: null };
        }

        const restaurantId = String(item.id);
        const { data: existing, error: selectError } = await table()
            .select("id")
            .eq("user_id", user.id)
            .eq("restaurant_id", restaurantId)
            .maybeSingle();
        if (selectError) return { saved: false, error: "잠시 후 다시 시도해주세요." };

        if (existing) {
            const { error } = await table().delete().eq("id", existing.id);
            return { saved: !!error, error: error ? "잠시 후 다시 시도해주세요." : null };
        }

        const { error } = await table().insert({
            user_id: user.id,
            restaurant_id: restaurantId,
            name: item.name,
            category: item.category || null,
            address: item.address || null,
            phone: item.phone || null,
            image_url: item.imageUrl || null,
            lat: item.lat,
            lng: item.lng,
            place_url: item.placeUrl || null
        });
        return { saved: !error, error: error ? "잠시 후 다시 시도해주세요." : null };
    }

    async function isSaved(restaurantId) {
        const user = window.Auth.getUser();
        if (!user) return false;
        const { data } = await table()
            .select("id")
            .eq("user_id", user.id)
            .eq("restaurant_id", String(restaurantId))
            .maybeSingle();
        return !!data;
    }

    // 찜 목록 페이지(favorites.html, mypage.html)가 쓰는 전체 목록 조회.
    // user_id로 걸러내지 않아도 RLS가 본인 행만 돌려준다.
    async function list() {
        const user = window.Auth.getUser();
        if (!user) return { items: [], error: null };
        const { data, error } = await table()
            .select("*")
            .order("created_at", { ascending: false });
        return { items: data || [], error: error ? "잠시 후 다시 시도해주세요." : null };
    }

    // 마이페이지 카드의 X 버튼처럼 토글 없이 바로 삭제할 때 사용.
    async function remove(id) {
        const { error } = await table().delete().eq("id", id);
        return { error: error ? "잠시 후 다시 시도해주세요." : null };
    }

    window.Favorites = { toggle: toggle, isSaved: isSaved, list: list, remove: remove };
})();
