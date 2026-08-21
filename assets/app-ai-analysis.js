// results.html 리뷰 패널 안에서 자동으로 이어지는 AI(제미나이) 리뷰 분석.
// 리뷰가 성공적으로 뜬 직후(app-reviews.js) 호출된다. 리뷰가 하나도 없으면 아예 시도하지 않는다.

const AI_ANALYSIS_CACHE_KEY = "ordbmc:ai-analysis";
// ponytail: review 캐시와 마찬가지로 TTL/정리 없음 - 의도적 단순화.

function loadAiAnalysisCache() {
    try {
        const raw = localStorage.getItem(AI_ANALYSIS_CACHE_KEY);
        return raw ? JSON.parse(raw) : {};
    } catch (e) {
        return {};
    }
}

function saveAiAnalysisToCache(id, data) {
    const cache = loadAiAnalysisCache();
    cache[id] = data;
    localStorage.setItem(AI_ANALYSIS_CACHE_KEY, JSON.stringify(cache));
}

function setAiPanelState(panel, state) {
    // state: "loading" | "error" | "content"
    ["loading", "error", "content"].forEach(function (s) {
        const el = panel.querySelector("[data-field=ai-" + s + "]");
        if (el) el.classList.toggle("hidden", s !== state);
    });
}

function renderSentimentBar(panel, counts) {
    const total = Math.max((counts.positive || 0) + (counts.neutral || 0) + (counts.negative || 0), 1);
    const pct = function (n) { return ((n || 0) / total * 100) + "%"; };
    panel.querySelector("[data-field=ai-sentiment-positive]").style.width = pct(counts.positive);
    panel.querySelector("[data-field=ai-sentiment-neutral]").style.width = pct(counts.neutral);
    panel.querySelector("[data-field=ai-sentiment-negative]").style.width = pct(counts.negative);
    panel.querySelector("[data-field=ai-sentiment-positive-label]").textContent = "긍정 " + (counts.positive || 0);
    panel.querySelector("[data-field=ai-sentiment-neutral-label]").textContent = "보통 " + (counts.neutral || 0);
    panel.querySelector("[data-field=ai-sentiment-negative-label]").textContent = "부정 " + (counts.negative || 0);
}

function renderWordCloud(panel, keywords) {
    const canvas = panel.querySelector("[data-field=ai-wordcloud]");
    if (!keywords || keywords.length === 0 || typeof WordCloud !== "function") {
        canvas.classList.add("hidden");
        return;
    }
    canvas.classList.remove("hidden");
    // 캔버스 버퍼 해상도를 실제 표시 크기에 맞춘다 (레이아웃마다 카드 너비가 달라짐).
    canvas.width = canvas.clientWidth || 400;
    canvas.height = 220;

    const contextByWord = {};
    keywords.forEach(function (k) { contextByWord[k.word] = k.context; });

    WordCloud(canvas, {
        list: keywords.map(function (k) { return [k.word, k.score]; }),
        weightFactor: function (score) { return score * 6 + 12; },
        fontFamily: "Plus Jakarta Sans, -apple-system, BlinkMacSystemFont, sans-serif",
        color: function (word) {
            return contextByWord[word] === "negative" ? "#c13515" : "#2e7d32";
        },
        backgroundColor: "#ffffff",
        rotateRatio: 0,
        gridSize: 8
    });
}

function renderAiAnalysis(panel, data) {
    renderSentimentBar(panel, data.sentimentCounts || {});
    renderWordCloud(panel, data.keywords || []);
    panel.querySelector("[data-field=ai-summary-text]").textContent = data.summary || "";
    setAiPanelState(panel, "content");
}

function triggerAiAnalysis(cardNode, item, reviews) {
    const aiPanel = cardNode.querySelector("[data-field=ai-panel]");

    if (!reviews || reviews.length === 0) {
        // 리뷰가 없으면 분석을 시도하지 않고 영역 자체를 숨긴다.
        aiPanel.classList.add("hidden");
        return;
    }

    aiPanel.classList.remove("hidden");

    const cache = loadAiAnalysisCache();
    const cached = cache[item.id];
    if (cached) {
        renderAiAnalysis(aiPanel, cached);
        return;
    }

    setAiPanelState(aiPanel, "loading");
    analyzeReviews(reviews).then(function (data) {
        saveAiAnalysisToCache(item.id, data);
        renderAiAnalysis(aiPanel, data);
    }).catch(function () {
        // 네트워크/서버 오류는 캐시하지 않는다 - 다음 클릭 때 재시도되게 둔다.
        setAiPanelState(aiPanel, "error");
    });
}
