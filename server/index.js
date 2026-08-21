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
const GOOGLE_PLACES_API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = "gemini-3.6-flash";

app.use(express.json());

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

// 프론트엔드(assets/app-reviews.js)가 호출하는 구글 리뷰 프록시 엔드포인트.
// 구글 Places API (New) - Text Search를 사용한다.
app.get("/api/reviews", async (req, res) => {
    if (!GOOGLE_PLACES_API_KEY) {
        return res.status(500).json({ error: "GOOGLE_PLACES_API_KEY가 .env에 설정되어 있지 않습니다." });
    }

    const name = req.query.name;
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (!name || !Number.isFinite(lat) || !Number.isFinite(lng)) {
        return res.status(400).json({ error: "name, lat, lng 파라미터가 필요합니다." });
    }

    // ponytail: locationBias(150m 반경)만으로 필터링하고 후처리 거리 검증은 하지 않는다.
    // 구글 요청 필드를 정확히 5개(이름/별점/리뷰개수/리뷰/지도링크)로 제한하기 위한 트레이드오프라
    // 100% 정확한 150m 컷오프는 아니다. 오탐이 잦아지면 필드마스크에 "places.location"을 추가하고
    // 서버에서 Haversine 거리 계산으로 하드 필터링하는 방식으로 업그레이드.
    const upstreamBody = {
        textQuery: name,
        languageCode: "ko",
        maxResultCount: 1,
        locationBias: {
            circle: { center: { latitude: lat, longitude: lng }, radius: 150 }
        }
    };

    try {
        const upstreamRes = await fetch("https://places.googleapis.com/v1/places:searchText", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "X-Goog-Api-Key": GOOGLE_PLACES_API_KEY,
                "X-Goog-FieldMask": "places.displayName,places.rating,places.userRatingCount,places.reviews,places.googleMapsUri"
            },
            body: JSON.stringify(upstreamBody),
            signal: AbortSignal.timeout(10000)
        });
        if (!upstreamRes.ok) {
            throw new Error("upstream status " + upstreamRes.status);
        }
        const data = await upstreamRes.json();
        const place = (data.places || [])[0];

        if (!place) {
            return res.json({ found: false });
        }

        res.json({
            found: true,
            rating: place.rating != null ? place.rating : null,
            userRatingCount: place.userRatingCount || 0,
            mapsUri: place.googleMapsUri || "",
            reviews: (place.reviews || []).map(function (r) {
                return {
                    author: (r.authorAttribution && r.authorAttribution.displayName) || "",
                    rating: r.rating != null ? r.rating : null,
                    relativeTime: r.relativePublishTimeDescription || "",
                    text: (r.text && r.text.text) || ""
                };
            })
        });
    } catch (err) {
        console.error("[proxy] 구글 Places API 호출 실패:", err.message);
        res.status(502).json({ error: "리뷰 정보를 불러오지 못했습니다." });
    }
});

// 프론트엔드(assets/app-ai-analysis.js)가 호출하는 제미나이 리뷰 분석 프록시 엔드포인트.
// 이미 화면에 받아온 리뷰 텍스트(최대 5개)를 그대로 넘겨받아 제미나이에 분석을 맡긴다.
app.post("/api/analyze-reviews", async (req, res) => {
    if (!GEMINI_API_KEY) {
        return res.status(500).json({ error: "GEMINI_API_KEY가 .env에 설정되어 있지 않습니다." });
    }

    const reviews = req.body && req.body.reviews;
    if (!Array.isArray(reviews) || reviews.length === 0) {
        return res.status(400).json({ error: "reviews 배열이 필요합니다." });
    }

    const reviewsText = reviews.map(function (r, i) {
        return (i + 1) + ". (별점 " + (r.rating != null ? r.rating : "?") + "/5) " + (r.text || "(내용 없음)");
    }).join("\n");

    const prompt = "다음은 한 식당의 구글 리뷰 " + reviews.length + "개다. 아래 3가지를 분석해서 JSON으로만 답하라.\n" +
        "1. 각 리뷰를 긍정/보통/부정으로 분류해 개수를 센다 (positive/neutral/negative, 합은 " + reviews.length + "이어야 함).\n" +
        "2. 리뷰에서 자주 나오는 키워드를 8~15개 뽑는다. 음식 이름, 맛, 분위기, 서비스 위주로 뽑고, " +
        "각 키워드마다 중요도 점수(1~10, 자주/강하게 언급될수록 높게)와 그 키워드가 리뷰에서 긍정적 맥락인지 " +
        "부정적 맥락인지(positive 또는 negative)를 함께 매긴다.\n" +
        "3. 이 식당 리뷰 전체를 한 문장으로 요약한다.\n\n" +
        "리뷰 목록:\n" + reviewsText;

    const upstreamBody = {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: {
                type: "OBJECT",
                properties: {
                    sentimentCounts: {
                        type: "OBJECT",
                        properties: {
                            positive: { type: "INTEGER" },
                            neutral: { type: "INTEGER" },
                            negative: { type: "INTEGER" }
                        },
                        required: ["positive", "neutral", "negative"]
                    },
                    keywords: {
                        type: "ARRAY",
                        items: {
                            type: "OBJECT",
                            properties: {
                                word: { type: "STRING" },
                                score: { type: "INTEGER" },
                                context: { type: "STRING", enum: ["positive", "negative"] }
                            },
                            required: ["word", "score", "context"]
                        }
                    },
                    summary: { type: "STRING" }
                },
                required: ["sentimentCounts", "keywords", "summary"]
            }
        }
    };

    try {
        const upstreamRes = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/" + GEMINI_MODEL + ":generateContent",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": GEMINI_API_KEY
                },
                body: JSON.stringify(upstreamBody),
                signal: AbortSignal.timeout(15000)
            }
        );
        if (!upstreamRes.ok) {
            throw new Error("upstream status " + upstreamRes.status);
        }
        const data = await upstreamRes.json();
        const text = data.candidates && data.candidates[0] && data.candidates[0].content &&
            data.candidates[0].content.parts && data.candidates[0].content.parts[0] &&
            data.candidates[0].content.parts[0].text;
        if (!text) {
            throw new Error("빈 응답");
        }

        const analysis = JSON.parse(text);
        res.json(analysis);
    } catch (err) {
        console.error("[proxy] 제미나이 리뷰 분석 실패:", err.message);
        res.status(502).json({ error: "AI 분석을 불러오지 못했습니다." });
    }
});

// 로컬 실행(`node server/index.js`)일 때만 리스닝한다.
// Vercel 서버리스에서는 이 파일이 require만 되고 listen은 호출되지 않는다 (api/index.js 참고).
if (require.main === module) {
    app.listen(PORT, function () {
        console.log("오늘 뭐 먹지 서버 실행 중: http://localhost:" + PORT);
        if (!KAKAO_REST_API_KEY) {
            console.log("(참고) .env에 KAKAO_REST_API_KEY가 비어 있어 /api/restaurants는 아직 500을 반환합니다.");
        }
    });
}

module.exports = app;
