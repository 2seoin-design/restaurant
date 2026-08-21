// results.html 전용 로직: loading/list/empty/error 4개 상태 전환, 검색, 페이지네이션

(function () {
    let currentSelection = null;
    let currentPage = 1;
    const SIZE = 9;
    // 카카오 API로 전환하며 해소됨: 문화공공데이터광장 실 API는 수십 초가 걸려 60초까지
    // 타임아웃을 늘려야 했지만, 카카오 로컬 API는 응답이 빨라 PRD 기준(8~10초)으로 되돌린다.
    const SEARCH_TIMEOUT_MS = 9000;

    function $(id) { return document.getElementById(id); }

    function setFavState(favBtn, saved) {
        favBtn.setAttribute("aria-pressed", saved ? "true" : "false");
        favBtn.querySelector(".material-symbols-outlined").style.fontVariationSettings =
            saved ? "'FILL' 1" : "'FILL' 0";
    }

    function setResultsState(state) {
        ["loading", "list", "empty", "error"].forEach(function (s) {
            $("state-" + s).classList.toggle("hidden", s !== state);
        });
    }

    function goHome(clear) {
        if (clear) clearSelection();
        window.location.href = "index.html";
    }

    function renderFilterSummary() {
        const parts = [];
        if (currentSelection.keyword) parts.push(currentSelection.keyword);
        if (currentSelection.categoryLabel) parts.push(currentSelection.categoryLabel);
        $("filter-summary-text").textContent = parts.length ? parts.join(" · ") : "전체";
    }

    function cardTemplateNode(item) {
        const tpl = $("card-template");
        const node = tpl.content.firstElementChild.cloneNode(true);
        const img = node.querySelector("[data-field=image]");
        if (item.imageUrl) {
            img.src = item.imageUrl;
            img.alt = item.name;
        } else {
            // 카카오 API 응답에는 이미지가 없다 - Stitch 디자인의 회색 placeholder(bg-surface-container-highest)만 남긴다.
            img.remove();
        }
        node.querySelector("[data-field=name]").textContent = item.name;
        node.querySelector("[data-field=category]").textContent = item.category;
        node.querySelector("[data-field=address]").textContent = item.address;

        const callBtn = node.querySelector("[data-action=call]");
        if (item.phone) {
            callBtn.addEventListener("click", function (e) {
                e.stopPropagation();
                window.location.href = "tel:" + item.phone;
            });
        } else {
            // 전화번호가 없는 응답도 있다 (PRD 5.4: "제공되는 경우"만 노출)
            callBtn.remove();
        }

        const mapBtn = node.querySelector("[data-action=map]");
        mapBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            if (item.placeUrl) {
                window.open(item.placeUrl, "_blank", "noopener");
            } else if (item.lat && item.lng) {
                window.open(
                    "https://map.kakao.com/link/map/" + encodeURIComponent(item.name) + "," + item.lat + "," + item.lng,
                    "_blank", "noopener"
                );
            } else {
                const query = encodeURIComponent(item.name + " " + item.address);
                window.open("https://map.kakao.com/?q=" + query, "_blank", "noopener");
            }
        });

        const favBtn = node.querySelector("[data-action=favorite]");
        setFavState(favBtn, false);
        window.Favorites.isSaved(item.id).then(function (saved) {
            setFavState(favBtn, saved);
        });
        favBtn.addEventListener("click", function (e) {
            e.stopPropagation();
            favBtn.disabled = true;
            window.Favorites.toggle(item).then(function (result) {
                favBtn.disabled = false;
                if (!result.error) setFavState(favBtn, result.saved);
            });
        });

        // 카드 본문 클릭 시 구글 리뷰 패널을 펼침/접힘 (assets/app-reviews.js)
        node.addEventListener("click", function () {
            toggleReviewPanel(node, item);
        });

        return node;
    }

    function renderCards(items, append) {
        const grid = $("results-grid");
        if (!append) grid.innerHTML = "";
        items.forEach(function (item) {
            grid.appendChild(cardTemplateNode(item));
        });
    }

    function withTimeout(promise, ms) {
        return new Promise(function (resolve, reject) {
            const timer = setTimeout(function () {
                reject(new Error("timeout"));
            }, ms);
            promise.then(function (v) {
                clearTimeout(timer);
                resolve(v);
            }, function (err) {
                clearTimeout(timer);
                reject(err);
            });
        });
    }

    function runSearch(page, append) {
        setResultsState("loading");
        const debugMode = new URLSearchParams(window.location.search).get("debug");

        let searchPromise;
        if (debugMode === "error") {
            searchPromise = Promise.reject(new Error("debug forced error"));
        } else if (debugMode === "timeout") {
            searchPromise = new Promise(function () { /* 절대 resolve 안 됨: 타임아웃 유도 */ });
        } else {
            searchPromise = searchRestaurants({
                keyword: currentSelection.keyword,
                categoryLabel: currentSelection.categoryLabel,
                categoryQueryTerm: currentSelection.categoryQueryTerm,
                page: page,
                size: SIZE
            });
        }

        withTimeout(searchPromise, SEARCH_TIMEOUT_MS).then(function (result) {
            currentPage = result.page;
            renderCards(result.items, append);
            $("load-more-btn-wrap").classList.toggle("hidden", !result.hasMore);

            if (!append && result.items.length === 0) {
                setResultsState("empty");
            } else {
                setResultsState("list");
            }
        }).catch(function () {
            setResultsState("error");
        });
    }

    function onLoadMoreClick() {
        runSearch(currentPage + 1, true);
    }

    function onRetryClick() {
        runSearch(1, false);
    }

    document.addEventListener("DOMContentLoaded", function () {
        currentSelection = loadSelection();
        if (!currentSelection) {
            goHome(false);
            return;
        }

        renderFilterSummary();

        $("back-btn").addEventListener("click", function () { goHome(true); });
        $("change-condition-btn").addEventListener("click", function () { goHome(true); });
        $("back-to-condition-link").addEventListener("click", function (e) {
            e.preventDefault();
            goHome(true);
        });
        $("empty-reset-btn").addEventListener("click", function () { goHome(true); });
        $("retry-btn").addEventListener("click", onRetryClick);
        $("load-more-btn").addEventListener("click", onLoadMoreClick);

        runSearch(1, false);
    });
})();
