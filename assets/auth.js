// Supabase 인증 공용 모듈.
// 다른 기능(예: 맛집 저장)이 "지금 로그인한 사용자가 누구인지"를 알아야 할 때
// window.Auth.getUser() / window.Auth.onChange()를 가져다 쓰면 된다.
//
// anon key는 Supabase 설계상 브라우저에 노출되어도 되는 공개 키다
// (실제 접근 제어는 RLS 정책으로 한다). 그래서 서버 .env가 아니라 여기 직접 둔다.
const SUPABASE_URL = "https://eaplxqnzpeivpsbdzcpq.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_DSln88wiIbYxqKGSlhjHOw_GHDocPcD";

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser; // undefined = 세션 확인 중, null = 로그아웃, 객체 = 로그인됨
const listeners = [];

function notify(user) {
    currentUser = user;
    listeners.forEach(function (cb) { cb(user); });
}

sb.auth.getSession().then(function (res) {
    notify(res.data.session ? res.data.session.user : null);
});

// 로그인/로그아웃/새로고침 후 세션 복원 시 모두 이 콜백을 통해 상태가 갱신된다.
sb.auth.onAuthStateChange(function (_event, session) {
    notify(session ? session.user : null);
});

function translateAuthError(error) {
    const msg = (error && error.message) || "";
    if (/already registered|already exists|user already/i.test(msg)) return "이미 가입된 이메일입니다.";
    if (/invalid login credentials/i.test(msg)) return "이메일 또는 비밀번호가 올바르지 않습니다.";
    if (/password.*(least|short|characters|weak)/i.test(msg)) return "비밀번호는 6자 이상이어야 합니다.";
    if (/(valid|invalid).*email|unable to validate email/i.test(msg)) return "올바른 이메일 형식이 아닙니다.";
    if (/rate limit/i.test(msg)) return "잠시 후 다시 시도해주세요.";
    return "오류가 발생했습니다: " + msg;
}

window.Auth = {
    // 다른 기능(예: 맛집 저장)이 sb.from(...)으로 직접 쿼리할 수 있도록 클라이언트 자체도 노출.
    client: sb,
    // 현재 로그인 사용자. undefined면 아직 세션 확인 중, null이면 비로그인.
    getUser: function () {
        return currentUser;
    },
    // 로그인 상태가 바뀔 때마다 callback(user)이 호출된다. 등록 시점에 현재 상태로 한 번 즉시 호출됨.
    onChange: function (callback) {
        listeners.push(callback);
        if (currentUser !== undefined) callback(currentUser);
    },
    signUp: async function (email, password) {
        const { data, error } = await sb.auth.signUp({ email: email, password: password });
        if (error) return { error: translateAuthError(error) };

        // 이메일 인증을 켜지 않은 프로젝트에서 이미 가입된 이메일로 다시 가입하면
        // 에러 대신 identities가 빈 배열인 user를 돌려준다. 이 경우가 "이미 가입된 이메일".
        if (data.user && data.user.identities && data.user.identities.length === 0) {
            return { error: "이미 가입된 이메일입니다." };
        }

        // 이메일 인증 대기 없이 바로 로그인: signUp 성공 시 보통 세션이 함께 온다.
        // 혹시 세션이 안 왔으면 방금 만든 자격증명으로 한 번 더 로그인 시도.
        if (!data.session) {
            const signInRes = await sb.auth.signInWithPassword({ email: email, password: password });
            if (signInRes.error) return { error: translateAuthError(signInRes.error) };
        }
        return { error: null };
    },
    signIn: async function (email, password) {
        const { error } = await sb.auth.signInWithPassword({ email: email, password: password });
        if (error) return { error: translateAuthError(error) };
        return { error: null };
    },
    signOut: function () {
        return sb.auth.signOut();
    }
};
