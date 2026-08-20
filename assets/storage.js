// index.html -> results.html 로 선택 조건을 전달하는 저장소.
// PRD상 결과 URL 공유는 MVP 이후 기능이라 쿼리스트링 대신 sessionStorage를 사용한다.
// (같은 탭에서 새로고침해도 유지되고, 탭을 닫으면 사라짐)
const SELECTION_STORAGE_KEY = "ordbmc:selection";

function saveSelection(selection) {
    sessionStorage.setItem(SELECTION_STORAGE_KEY, JSON.stringify(selection));
}

function loadSelection() {
    try {
        const raw = sessionStorage.getItem(SELECTION_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}

function clearSelection() {
    sessionStorage.removeItem(SELECTION_STORAGE_KEY);
}
