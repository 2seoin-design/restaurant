// 식당 검색 API 진입점. mock <-> 실제 API 교체 경계는 이 파일 하나로 제한한다.
// 실 API 연동 시 바꿔야 할 지점은 모두 "TODO(API 연동)"으로 표시해뒀다.

const USE_MOCK = false; // 카카오 REST API 키 연동 완료.

// 카카오 로컬 API는 카테고리 세부 분류 필터 파라미터가 없어서
// 키워드/카테고리명을 하나의 질의어로 합쳐서 검색한다.
function buildKakaoQuery(selection) {
    const categoryTerm = selection.categoryQueryTerm || selection.categoryLabel;
    return ["서울", selection.keyword, categoryTerm, "맛집"].filter(Boolean).join(" ");
}

/**
 * @param {{keyword?: string, categoryLabel?: string, page?: number, size?: number}} params
 * @returns {Promise<{items: any[], totalCount: number, page: number, size: number, hasMore: boolean}>}
 */
async function searchRestaurants(params) {
    const page = params.page || 1;
    const size = params.size || 10;

    if (USE_MOCK) {
        return _mockSearch({
            keyword: params.keyword,
            categoryLabel: params.categoryLabel,
            page: page,
            size: size
        });
    }

    // 실제 API 호출은 브라우저가 직접 하지 않고 서버(server/index.js)의 프록시를 거친다.
    // REST API 키는 서버 프로세스 안에서만 사용되고 브라우저로는 절대 내려오지 않는다.
    const query = buildKakaoQuery({ keyword: params.keyword, categoryLabel: params.categoryLabel, categoryQueryTerm: params.categoryQueryTerm });
    const searchParams = new URLSearchParams({
        query: query,
        page: String(page),
        size: String(size)
    });
    const res = await fetch("/api/restaurants?" + searchParams.toString());
    if (!res.ok) {
        const body = await res.json().catch(function () { return {}; });
        throw new Error(body.error || ("API 요청 실패: " + res.status));
    }
    return res.json();
}

/**
 * 가게 이름/좌표로 구글 리뷰를 조회한다. (server/index.js의 /api/reviews 프록시 경유)
 * @param {{name: string, lat: number, lng: number}} params
 * @returns {Promise<{found: boolean, rating?: number|null, userRatingCount?: number, mapsUri?: string, reviews?: any[]}>}
 */
async function fetchGoogleReviews(params) {
    const searchParams = new URLSearchParams({
        name: params.name,
        lat: String(params.lat),
        lng: String(params.lng)
    });
    const res = await fetch("/api/reviews?" + searchParams.toString());
    if (!res.ok) {
        const body = await res.json().catch(function () { return {}; });
        throw new Error(body.error || ("API 요청 실패: " + res.status));
    }
    return res.json();
}

/**
 * 구글 리뷰 목록을 제미나이에 넘겨 감정 분류/키워드/한줄요약을 받는다.
 * @param {Array<{rating?: number, text: string}>} reviews
 * @returns {Promise<{sentimentCounts: {positive:number,neutral:number,negative:number}, keywords: Array<{word:string,score:number,context:string}>, summary: string}>}
 */
async function analyzeReviews(reviews) {
    const res = await fetch("/api/analyze-reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviews: reviews })
    });
    if (!res.ok) {
        const body = await res.json().catch(function () { return {}; });
        throw new Error(body.error || ("API 요청 실패: " + res.status));
    }
    return res.json();
}
