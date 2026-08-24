// index.html(홈 화면) 전용 로직: 키워드 입력, 카테고리 선택, 초기화, 검색 실행

(function () {
    let selectedCategoryId = null;
    let keywordValue = "";

    function $(id) { return document.getElementById(id); }

    function renderCategoryChips() {
        const wrap = $("category-chips");
        CATEGORIES.forEach(function (cat) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "category-chip px-4 py-2 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant text-label-md font-label-md hover:scale-105 transition-transform";
            btn.setAttribute("role", "radio");
            btn.setAttribute("aria-checked", "false");
            btn.dataset.categoryId = cat.id;
            btn.textContent = cat.label;
            btn.addEventListener("click", function () { onCategoryChipClick(cat.id); });
            wrap.appendChild(btn);
        });
    }

    function onCategoryChipClick(categoryId) {
        selectedCategoryId = (selectedCategoryId === categoryId) ? null : categoryId; // 다시 누르면 선택 해제
        const chips = document.querySelectorAll("#category-chips .category-chip");
        chips.forEach(function (chip) {
            const isSelected = chip.dataset.categoryId === selectedCategoryId;
            chip.setAttribute("aria-checked", isSelected ? "true" : "false");
        });
        updateSearchButtonState();
    }

    function onKeywordInput(e) {
        keywordValue = e.target.value.trim();
        updateSearchButtonState();
    }

    function getCurrentSelection() {
        if (!keywordValue && !selectedCategoryId) return null;

        const categoryDef = CATEGORIES.find(function (c) { return c.id === selectedCategoryId; });
        return {
            keyword: keywordValue || null,
            categoryId: selectedCategoryId || null,
            categoryLabel: categoryDef ? categoryDef.label : null,
            categoryQueryTerm: categoryDef ? (categoryDef.queryTerm || categoryDef.label) : null
        };
    }

    function updateSearchButtonState() {
        const searchBtn = $("search-btn");
        const ready = !!getCurrentSelection();
        searchBtn.disabled = !ready;
        searchBtn.classList.toggle("bg-surface-variant", !ready);
        searchBtn.classList.toggle("text-on-surface-variant", !ready);
        searchBtn.classList.toggle("opacity-50", !ready);
        searchBtn.classList.toggle("cursor-not-allowed", !ready);
        searchBtn.classList.toggle("bg-primary", ready);
        searchBtn.classList.toggle("text-on-primary", ready);
        searchBtn.classList.toggle("hover:bg-primary-container", ready);
    }

    function onResetClick() {
        selectedCategoryId = null;
        keywordValue = "";
        $("keyword-input").value = "";
        document.querySelectorAll("#category-chips .category-chip").forEach(function (chip) {
            chip.setAttribute("aria-checked", "false");
        });
        updateSearchButtonState();
    }

    function onSearchClick() {
        const selection = getCurrentSelection();
        if (!selection) return;
        saveSelection(selection);
        window.location.href = "results.html";
    }

    document.addEventListener("DOMContentLoaded", function () {
        renderCategoryChips();
        updateSearchButtonState();

        $("keyword-input").addEventListener("input", onKeywordInput);
        $("reset-btn").addEventListener("click", onResetClick);
        $("search-btn").addEventListener("click", onSearchClick);

        window.Auth.onChange(function (user) {
            $("mybag-btn").classList.toggle("hidden", !user);
        });
    });
})();
