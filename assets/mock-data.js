// 가짜 식당 데이터 + 검색/페이지네이션 로직.
// 카카오 로컬 API 스펙(키워드 검색)이 확정되기 전까지 사용하는 목업 데이터 소스.
// api.js 의 searchRestaurants()가 이 파일의 _mockSearch()를 호출한다.

// 카테고리별 이름 조각 (프리픽스 + 명사)을 조합해 그럴듯한 상호명을 생성한다.
// categories.js의 카테고리 체계(한식/동양식/서양식/분식/뷔페/치킨/패스트푸드/퓨전)와 맞춤.
const NAME_PARTS_BY_CATEGORY = {
    "한식": { prefixes: ["고향집", "엄마손", "정갈한", "옛날", "명품", "황금", "다정한", "든든한"], nouns: ["밥상", "국밥", "정식", "갈비", "찌개", "면옥"] },
    "동양식": { prefixes: ["행복", "황궁", "사쿠라", "장인", "금룡", "미소"], nouns: ["짬뽕", "짜장면", "스시", "라멘", "돈카츠", "반점"] },
    "서양식": { prefixes: ["파스타", "스테이크", "브런치", "가든", "테라스"], nouns: ["파스타", "스테이크", "피자", "브런치카페"] },
    "분식": { prefixes: ["엄마", "옛날", "명동", "즉석", "매콤"], nouns: ["떡볶이", "김밥", "순대", "튀김"] },
    "뷔페": { prefixes: ["황제", "왕가", "만찬", "프리미엄", "그랜드"], nouns: ["뷔페", "무한리필", "연회장"] },
    "치킨": { prefixes: ["바삭", "황금", "명동", "옛날통", "매콤한"], nouns: ["치킨", "통닭", "닭강정"] },
    "패스트푸드": { prefixes: ["스피드", "빠른", "홈런", "버거킹덤", "왕"], nouns: ["버거", "핫도그", "샌드위치"] },
    "퓨전": { prefixes: ["크로스", "뉴웨이브", "믹스", "모던", "이색"], nouns: ["다이닝", "키친", "레스토랑", "테이블"] }
};

const SEOUL_GU_LIST = ["강남구", "마포구", "종로구", "용산구", "서초구", "성동구", "송파구", "영등포구"];
const STREET_NAMES = ["테헤란로", "강남대로", "역삼로", "논현로", "도산대로", "월드컵로", "홍대입구로", "한강대로"];

function _seededDigits(seed, length) {
    // Math.random 대신 결과가 항상 동일하도록 간단한 결정론적 의사난수 사용
    let n = seed * 9301 + 49297;
    let out = "";
    for (let i = 0; i < length; i++) {
        n = (n * 9301 + 49297) % 233280;
        out += Math.floor((n / 233280) * 10);
    }
    return out;
}

function _buildPhone(seed) {
    const mid = _seededDigits(seed, 4);
    const last = _seededDigits(seed + 1, 4);
    return "02-" + mid + "-" + last;
}

function _generateMockRestaurants() {
    const items = [];
    let seed = 1;
    let idNum = 1;

    // Stitch 목업에 있던 5개 예시(서울 강남구 · 한식)를 그대로 시드 데이터로 포함해 디자인과의 연속성을 유지.
    const seedExamples = [
        { name: "고향집 비빔밥", address: "서울 강남구 테헤란로 123" },
        { name: "강남 숯불갈비", address: "서울 강남구 강남대로 456" },
        { name: "엄마손 김치찌개", address: "서울 강남구 역삼로 789" },
        { name: "정갈한 밥상", address: "서울 강남구 논현로 101" },
        { name: "평양면옥", address: "서울 강남구 도산대로 202" }
    ];
    seedExamples.forEach(function (ex) {
        const id = "r" + String(idNum).padStart(3, "0");
        items.push({
            id: id,
            name: ex.name,
            category: "한식",
            address: ex.address,
            phone: _buildPhone(seed),
            imageUrl: "https://picsum.photos/seed/" + id + "/400/300",
            placeUrl: "https://place.map.kakao.com/mock-" + id
        });
        idNum++;
        seed++;
    });

    SEOUL_GU_LIST.forEach(function (gu) {
        CATEGORIES.forEach(function (cat) {
            if (gu === "강남구" && cat.id === "한식") return; // 위 시드 예시와 중복 방지
            const parts = NAME_PARTS_BY_CATEGORY[cat.id];
            const count = 3 + (seed % 4); // 구x카테고리 당 3~6개 (더 보기 페이지네이션 테스트용)
            for (let i = 0; i < count; i++) {
                const prefix = parts.prefixes[(seed + i) % parts.prefixes.length];
                const noun = parts.nouns[(seed + i * 3) % parts.nouns.length];
                const street = STREET_NAMES[(seed + i) % STREET_NAMES.length];
                const streetNo = 10 + (seed % 90);
                const id = "r" + String(idNum).padStart(3, "0");
                items.push({
                    id: id,
                    name: prefix + " " + noun,
                    category: cat.id,
                    address: "서울 " + gu + " " + street + " " + streetNo,
                    phone: _buildPhone(seed + i),
                    imageUrl: "https://picsum.photos/seed/" + id + "/400/300",
                    placeUrl: "https://place.map.kakao.com/mock-" + id
                });
                idNum++;
            }
            seed++;
        });
    });

    return items;
}

const MOCK_RESTAURANTS = _generateMockRestaurants();

// keyword: 상호명/주소에 대한 부분일치(대소문자 무시)
// categoryLabel: categories.js의 카테고리 라벨과 정확히 일치
// 키워드/카테고리 둘 다 없으면 방어적으로 전체 목록을 반환한다.
function _mockSearch(params) {
    const keyword = (params.keyword || "").trim().toLowerCase();
    const categoryLabel = params.categoryLabel || "";
    const page = params.page || 1;
    const size = params.size || 10;

    const filtered = MOCK_RESTAURANTS.filter(function (r) {
        const keywordMatches = !keyword ||
            r.name.toLowerCase().indexOf(keyword) !== -1 ||
            r.address.toLowerCase().indexOf(keyword) !== -1;
        const categoryMatches = !categoryLabel || r.category === categoryLabel;
        return keywordMatches && categoryMatches;
    });

    const start = (page - 1) * size;
    const pageItems = filtered.slice(start, start + size);

    return new Promise(function (resolve) {
        setTimeout(function () {
            resolve({
                items: pageItems,
                totalCount: filtered.length,
                page: page,
                size: size,
                hasMore: start + pageItems.length < filtered.length
            });
        }, 700); // 실제 네트워크 호출처럼 약간의 지연을 흉내낸다
    });
}
