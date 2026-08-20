// 음식 카테고리 (PRD 5.3: MVP는 단일 선택, 대분류 기준)
//
// label은 화면에 표시되는 칩 텍스트. queryTerm은 카카오 로컬 API 키워드 검색에
// 실제로 보내는 단어로, label과 다를 수 있다("서양식"/"동양식"은 카카오 데이터에
// 흔히 쓰이는 표현이 아니라서 검색 결과가 0건이 나옴 — 실제로 매칭되는 단어로 대체).
// queryTerm이 없으면 label을 그대로 사용한다.
const CATEGORIES = [
    { id: "한식", label: "한식" },
    { id: "동양식", label: "동양식", queryTerm: "아시안음식" },
    { id: "서양식", label: "서양식", queryTerm: "양식" },
    { id: "분식", label: "분식" },
    { id: "뷔페", label: "뷔페" },
    { id: "치킨", label: "치킨" },
    { id: "패스트푸드", label: "패스트푸드" },
    { id: "퓨전", label: "퓨전" }
];
