// "오늘 뭐 먹지" API 프록시 서버.
//
// 역할: 정적 프론트엔드(index.html/results.html/assets)를 서빙하면서,
// 카카오 로컬 API(키워드 장소 검색) 호출은 이 서버가 대신 수행한다.
// REST API 키는 절대 브라우저로 내려보내지 않고 서버 프로세스 안에서만 사용한다.
//
// 실행: npm start  (내부적으로 `node --env-file=.env server/index.js`)
//
// 카카오 로컬 API 키워드 검색 스펙:
// - GET https://dapi.kakao.com/v2/local/search/keyword.json?query=...&category_group_code=FD6&page=1~45&size=1~15
// - 인증: Authorization: KakaoAK {REST_API_KEY} 헤더
// - 카테고리 세부 분류(한식/중식 등) 필터 파라미터가 없어서, 프론트엔드(assets/api.js)에서
//   카테고리명을 키워드에 섞어 query를 조립해 넘긴다. 이 서버는 받은 query를 그대로 전달만 한다.

require("dns").setDefaultResultOrder("ipv4first"); // 이 환경에서 Node fetch의 DNS 조회(ENOTFOUND)가 실패해 필요했던 설정

const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const KAKAO_REST_API_KEY = process.env.KAKAO_REST_API_KEY;

// 정적 프론트엔드 서빙 (index.html, results.html, assets/*)
app.use(express.static(path.join(__dirname, "..")));

// 카카오 로컬 API의 category_name 값("음식점 > 한식 > 육류,고기")에서
// 화면에 보여줄 중분류(두 번째 조각)만 뽑아낸다.
function shortenCategory(categoryName) {
    if (!categoryName) return "";
    const parts = categoryName.split(" > ").map(function (s) { return s.trim(); }).filter(Boolean);
    return parts.length > 1 ? parts[1] : (parts[0] || "");
}

// 프론트엔드(assets/api.js)가 호출하는 프록시 엔드포인트.
app.get("/api/restaurants", async (req, res) => {
    if (!KAKAO_REST_API_KEY) {
        return res.status(500).json({ error: "KAKAO_REST_API_KEY가 .env에 설정되어 있지 않습니다." });
    }

    const query = req.query.query;
    const page = Number(req.query.page) || 1;
    const size = Math.min(Number(req.query.size) || 15, 15);

    if (!query) {
        return res.status(400).json({ error: "query 파라미터가 필요합니다." });
    }

    const upstreamUrl = new URL("https://dapi.kakao.com/v2/local/search/keyword.json");
    upstreamUrl.searchParams.set("query", query);
    upstreamUrl.searchParams.set("category_group_code", "FD6");
    upstreamUrl.searchParams.set("page", String(page));
    upstreamUrl.searchParams.set("size", String(size));

    try {
        const upstreamRes = await fetch(upstreamUrl, {
            headers: { Authorization: "KakaoAK " + KAKAO_REST_API_KEY },
            signal: AbortSignal.timeout(10000)
        });
        if (!upstreamRes.ok) {
            throw new Error("upstream status " + upstreamRes.status);
        }
        const data = await upstreamRes.json();

        const items = (data.documents || []).map(function (doc) {
            return {
                id: doc.id,
                name: doc.place_name,
                category: shortenCategory(doc.category_name),
                address: doc.road_address_name || doc.address_name || "",
                phone: doc.phone || "",
                imageUrl: "",
                lat: doc.y ? Number(doc.y) : null,
                lng: doc.x ? Number(doc.x) : null,
                placeUrl: doc.place_url || ""
            };
        });

        const meta = data.meta || {};
        res.json({
            items: items,
            totalCount: meta.total_count || 0,
            page: page,
            size: size,
            hasMore: meta.is_end === false
        });
    } catch (err) {
        console.error("[proxy] 카카오 로컬 API 호출 실패:", err.message);
        res.status(502).json({ error: "식당 정보를 불러오지 못했습니다." });
    }
});

app.listen(PORT, function () {
    console.log("오늘 뭐 먹지 서버 실행 중: http://localhost:" + PORT);
    if (!KAKAO_REST_API_KEY) {
        console.log("(참고) .env에 KAKAO_REST_API_KEY가 비어 있어 /api/restaurants는 아직 500을 반환합니다.");
    }
});
