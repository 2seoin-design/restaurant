// results.html 카드 클릭 시 인라인으로 펼쳐지는 구글 리뷰 패널.
// 카드 렌더링(app-results.js)과 분리: 리뷰 fetch/캐시/펼침·접힘/렌더링만 담당한다.

const REVIEW_CACHE_KEY = "ordbmc:reviews";
// ponytail: 캐시에 만료(TTL)/정리 로직 없음 - 아주 오래 브라우저를 켜두면 localStorage가
// 무한정 커질 수 있지만 지금은 의도적으로 단순하게 둔다. 필요해지면 저장 시각을 같이 넣고
// 오래된 항목을 지우는 방식으로 업그레이드.

function loadReviewCache() {
    try {
        const raw = localStorage.getItem(REVIEW_CACHE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (e) {
        return {};
    }
}

function saveReviewToCache(id, data) {
    const cache = loadReviewCache();
    cache[id] = data;
    localStorage.setItem(REVIEW_CACHE_KEY, JSON.stringify(cache));
}

let expandedCardNode = null;

function setPanelState(panel, state) {
    // state: "loading" | "not-found" | "no-location" | "error" | "content"
    ["loading", "not-found", "no-location", "error", "content"].forEach(function (s) {
        const el = panel.querySelector("[data-field=review-" + s + "]");
        if (el) el.classList.toggle("hidden", s !== state);
    });
}

function renderReviewContent(panel, data) {
    panel.querySelector("[data-field=review-rating]").textContent =
        data.rating != null ? data.rating.toFixed(1) : "-";
    panel.querySelector("[data-field=review-count]").textContent =
        "(리뷰 " + (data.userRatingCount || 0) + "개)";

    const listEl = panel.querySelector("[data-field=review-list]");
    listEl.innerHTML = "";
    const itemTpl = document.getElementById("review-item-template");
    (data.reviews || []).forEach(function (r) {
        const node = itemTpl.content.firstElementChild.cloneNode(true);
        node.querySelector("[data-field=review-author]").textContent = r.author;
        node.querySelector("[data-field=review-date]").textContent = r.relativeTime;
        node.querySelector("[data-field=review-item-rating]").textContent =
            r.rating != null ? r.rating.toFixed(1) : "-";
        node.querySelector("[data-field=review-text]").textContent = r.text;
        listEl.appendChild(node);
    });

    const mapsLink = panel.querySelector("[data-action=review-maps-link]");
    if (data.mapsUri) {
        mapsLink.href = data.mapsUri;
        mapsLink.classList.remove("hidden");
    } else {
        mapsLink.classList.add("hidden");
    }

    setPanelState(panel, "content");
}

function collapseCard(cardNode) {
    cardNode.classList.remove("col-span-full");
    cardNode.setAttribute("aria-expanded", "false");
    cardNode.querySelector("[data-field=review-panel]").classList.add("hidden");
}

function expandCard(cardNode) {
    if (expandedCardNode && expandedCardNode !== cardNode) {
        collapseCard(expandedCardNode);
    }
    cardNode.classList.add("col-span-full");
    cardNode.setAttribute("aria-expanded", "true");
    cardNode.querySelector("[data-field=review-panel]").classList.remove("hidden");
    expandedCardNode = cardNode;
}

function toggleReviewPanel(cardNode, item) {
    const isExpanded = cardNode === expandedCardNode;
    if (isExpanded) {
        collapseCard(cardNode);
        expandedCardNode = null;
        return;
    }

    expandCard(cardNode);
    const panel = cardNode.querySelector("[data-field=review-panel]");

    if (item.lat == null || item.lng == null) {
        // 좌표가 없으면 위치 기반 검색을 할 수 없다 - 서버 요청 자체를 보내지 않는다.
        setPanelState(panel, "no-location");
        return;
    }

    const cache = loadReviewCache();
    const cached = cache[item.id];
    if (cached) {
        if (cached.found) {
            renderReviewContent(panel, cached);
            triggerAiAnalysis(cardNode, item, cached.reviews);
        } else {
            setPanelState(panel, "not-found");
        }
        return;
    }

    setPanelState(panel, "loading");
    fetchGoogleReviews({ name: item.name, lat: item.lat, lng: item.lng }).then(function (data) {
        saveReviewToCache(item.id, data);
        if (data.found) {
            renderReviewContent(panel, data);
            triggerAiAnalysis(cardNode, item, data.reviews);
        } else {
            setPanelState(panel, "not-found");
        }
    }).catch(function () {
        // 네트워크/서버 오류는 캐시하지 않는다 - 일시적일 수 있으니 다음 클릭 때 재시도되게 둔다.
        setPanelState(panel, "error");
    });
}
