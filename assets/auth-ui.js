// 로그인 버튼 / 로그인 모달 / 로그인 상태 표시 UI.
// [data-auth-slot] 엘리먼트가 있는 페이지(헤더)에 자동으로 로그인 버튼 또는
// "OOO님 로그아웃"을 렌더링한다. 실제 인증 로직은 assets/auth.js(window.Auth)에 있다.
(function () {
    function el(html) {
        const t = document.createElement("template");
        t.innerHTML = html.trim();
        return t.content.firstElementChild;
    }

    function escapeHtml(s) {
        return s.replace(/[&<>"']/g, function (c) {
            return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
        });
    }

    function displayName(user) {
        return user.email ? user.email.split("@")[0] : "사용자";
    }

    function renderLoggedOut(slot) {
        slot.innerHTML = "";
        const btn = el(
            '<button type="button" class="h-10 px-4 flex items-center justify-center text-primary dark:text-primary-fixed-dim font-bold text-label-md font-label-md rounded-full hover:bg-primary/5 dark:hover:bg-primary-container/10 transition-colors">로그인</button>'
        );
        btn.addEventListener("click", function () { openModal(); });
        slot.appendChild(btn);
    }

    function renderLoggedIn(slot, user) {
        slot.innerHTML = "";
        const wrap = el('<div class="flex items-center gap-2"></div>');
        wrap.appendChild(el(
            '<span class="text-body-md font-body-md text-on-surface whitespace-nowrap">' +
            escapeHtml(displayName(user)) + "님</span>"
        ));
        const logoutBtn = el(
            '<button type="button" class="text-primary dark:text-primary-fixed-dim font-bold text-label-md font-label-md hover:opacity-80 transition-opacity">로그아웃</button>'
        );
        logoutBtn.addEventListener("click", function () {
            window.Auth.signOut();
        });
        wrap.appendChild(logoutBtn);
        slot.appendChild(wrap);
    }

    // ---- 모달 ----
    let modalEl = null;

    function buildModal() {
        modalEl = el(
            '<div id="auth-modal" class="fixed inset-0 z-[100] hidden items-center justify-center bg-black/40 px-4">' +
            '<div class="w-full max-w-sm bg-surface rounded-xl shadow-lg p-6 flex flex-col gap-stack-md overscroll-contain" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">' +
            '<div class="flex justify-between items-center">' +
            '<h2 id="auth-modal-title" class="text-headline-md font-headline-md font-bold text-on-surface">로그인</h2>' +
            '<button type="button" data-close class="w-8 h-8 flex items-center justify-center text-on-surface-variant hover:bg-surface-variant/50 rounded-full transition-colors" aria-label="닫기">' +
            '<span class="material-symbols-outlined" aria-hidden="true">close</span>' +
            "</button>" +
            "</div>" +
            '<p data-context class="hidden text-body-md font-body-md text-on-surface-variant"></p>' +
            '<div data-error class="hidden text-body-md font-body-md text-red-600"></div>' +
            '<div class="flex flex-col gap-stack-sm">' +
            '<label class="text-label-md font-label-md text-on-surface" for="auth-email">이메일</label>' +
            '<input id="auth-email" type="email" autocomplete="email" spellcheck="false" class="w-full h-[48px] px-4 rounded-xl bg-surface border border-outline-variant text-body-md font-body-md text-on-surface focus:border-primary focus:outline-none transition-colors"/>' +
            "</div>" +
            '<div class="flex flex-col gap-stack-sm">' +
            '<label class="text-label-md font-label-md text-on-surface" for="auth-password">비밀번호</label>' +
            '<input id="auth-password" type="password" autocomplete="current-password" class="w-full h-[48px] px-4 rounded-xl bg-surface border border-outline-variant text-body-md font-body-md text-on-surface focus:border-primary focus:outline-none transition-colors"/>' +
            "</div>" +
            '<div class="flex gap-gutter pt-stack-sm">' +
            '<button type="button" data-signup class="flex-1 h-[48px] rounded-xl border-2 border-primary text-primary font-bold text-label-md font-label-md hover:bg-primary/5 transition-colors">회원가입</button>' +
            '<button type="button" data-signin class="flex-1 h-[48px] rounded-xl bg-primary text-on-primary font-bold text-label-md font-label-md hover:opacity-90 transition-opacity">로그인</button>' +
            "</div>" +
            "</div>" +
            "</div>"
        );
        document.body.appendChild(modalEl);

        modalEl.addEventListener("click", function (e) {
            if (e.target === modalEl) closeModal();
        });
        modalEl.querySelector("[data-close]").addEventListener("click", closeModal);
        modalEl.querySelector("[data-signin]").addEventListener("click", function () { submit("signin"); });
        modalEl.querySelector("[data-signup]").addEventListener("click", function () { submit("signup"); });
        modalEl.querySelector("#auth-password").addEventListener("keydown", function (e) {
            if (e.key === "Enter") submit("signin");
        });
    }

    function openModal(contextMessage) {
        if (!modalEl) buildModal();
        showError("");
        const context = modalEl.querySelector("[data-context]");
        context.textContent = typeof contextMessage === "string" ? contextMessage : "";
        context.classList.toggle("hidden", !context.textContent);
        modalEl.querySelector("#auth-email").value = "";
        modalEl.querySelector("#auth-password").value = "";
        modalEl.classList.remove("hidden");
        modalEl.classList.add("flex");
        // 모바일에서 모달이 열리자마자 키보드가 튀어나오면 방해되므로 데스크톱에서만 자동 포커스.
        if (window.matchMedia("(min-width: 768px)").matches) {
            modalEl.querySelector("#auth-email").focus();
        }
    }

    function closeModal() {
        if (!modalEl) return;
        modalEl.classList.add("hidden");
        modalEl.classList.remove("flex");
    }

    function showError(msg) {
        const box = modalEl.querySelector("[data-error]");
        box.textContent = msg || "";
        box.classList.toggle("hidden", !msg);
    }

    function setBusy(busy, mode) {
        const signinBtn = modalEl.querySelector("[data-signin]");
        const signupBtn = modalEl.querySelector("[data-signup]");
        signinBtn.disabled = busy;
        signupBtn.disabled = busy;
        if (busy) {
            (mode === "signup" ? signupBtn : signinBtn).textContent = mode === "signup" ? "처리 중…" : "로그인 중…";
        } else {
            signinBtn.textContent = "로그인";
            signupBtn.textContent = "회원가입";
        }
    }

    async function submit(mode) {
        const emailInput = modalEl.querySelector("#auth-email");
        const passwordInput = modalEl.querySelector("#auth-password");
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        if (!email) {
            showError("이메일을 입력해주세요.");
            emailInput.focus();
            return;
        }
        if (!password) {
            showError("비밀번호를 입력해주세요.");
            passwordInput.focus();
            return;
        }
        showError("");
        setBusy(true, mode);
        const result = mode === "signup" ? await window.Auth.signUp(email, password) : await window.Auth.signIn(email, password);
        setBusy(false);
        if (result.error) {
            showError(result.error);
            emailInput.focus();
            return;
        }
        closeModal();
    }

    function init() {
        const slots = document.querySelectorAll("[data-auth-slot]");
        if (slots.length === 0) return;
        window.Auth.onChange(function (user) {
            slots.forEach(function (slot) {
                if (user) renderLoggedIn(slot, user);
                else renderLoggedOut(slot);
            });
        });
    }

    // 다른 기능(예: 맛집 저장)이 로그인이 필요할 때 이 모달을 직접 띄울 수 있도록 노출.
    window.openAuthModal = openModal;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
