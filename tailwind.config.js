// 프로덕션에서 cdn.tailwindcss.com(Play CDN)을 쓰면 매 로드마다 런타임에 스타일을
// 컴파일해서 초기 렌더가 느려지고, 콘솔에 "should not be used in production" 경고가 뜬다.
// 이 파일 + `npm run build:css`로 assets/tailwind-build.css를 미리 빌드해 정적 파일로 서빙한다.
// 색상/폰트/spacing 값은 예전 assets/tailwind-config.js(Play CDN용)에서 그대로 옮겼다.
module.exports = {
    content: ["./*.html", "./assets/**/*.js"],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                "secondary-fixed": "#ffe1e6",
                "on-primary-fixed-variant": "#b7123c",
                "on-secondary-fixed-variant": "#b7123c",
                "outline": "#b0b0b0",
                "tertiary": "#00a699",
                "surface-tint": "#ff385c",
                "surface-dim": "#ebebeb",
                "primary-fixed": "#ffe1e6",
                "on-tertiary": "#ffffff",
                "surface-container-low": "#fafafa",
                "surface-container-lowest": "#ffffff",
                "on-secondary-container": "#ffffff",
                "tertiary-fixed": "#cff2ee",
                "inverse-primary": "#ff8da1",
                "surface": "#ffffff",
                "primary": "#ff385c",
                "tertiary-container": "#007a70",
                "outline-variant": "#dddddd",
                "tertiary-fixed-dim": "#4dc2b5",
                "secondary-container": "#ff385c",
                "inverse-on-surface": "#fafafa",
                "on-tertiary-fixed": "#003b36",
                "on-secondary": "#ffffff",
                "inverse-surface": "#222222",
                "surface-container-high": "#f0f0f0",
                "on-surface-variant": "#717171",
                "error": "#c13515",
                "on-primary-container": "#ffffff",
                "on-tertiary-fixed-variant": "#00584f",
                "surface-container-highest": "#ebebeb",
                "primary-container": "#e31c5f",
                "surface-bright": "#ffffff",
                "on-error-container": "#7a2008",
                "on-error": "#ffffff",
                "primary-fixed-dim": "#ff7a93",
                "on-surface": "#222222",
                "on-primary-fixed": "#3d0512",
                "secondary-fixed-dim": "#ff7a93",
                "on-tertiary-container": "#ffffff",
                "surface-variant": "#f7f7f7",
                "secondary": "#ff385c",
                "on-background": "#222222",
                "error-container": "#ffe3db",
                "on-secondary-fixed": "#3d0512",
                "on-primary": "#ffffff",
                "background": "#ffffff",
                "surface-container": "#f7f7f7"
            },
            borderRadius: {
                DEFAULT: "0.75rem",
                lg: "1.25rem",
                xl: "1.75rem",
                full: "9999px"
            },
            spacing: {
                "stack-md": "24px",
                "stack-lg": "56px",
                "gutter": "16px",
                "card-padding": "24px",
                "base": "8px",
                "stack-sm": "12px",
                "container-margin": "24px"
            },
            fontFamily: {
                "label-sm": ["Plus Jakarta Sans", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
                "headline-xl": ["Be Vietnam Pro", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
                "label-md": ["Plus Jakarta Sans", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
                "body-lg": ["Be Vietnam Pro", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
                "headline-md": ["Be Vietnam Pro", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
                "body-md": ["Be Vietnam Pro", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
                "headline-lg-mobile": ["Be Vietnam Pro", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
                "headline-lg": ["Be Vietnam Pro", "-apple-system", "BlinkMacSystemFont", "sans-serif"]
            },
            fontSize: {
                "label-sm": ["12px", { lineHeight: "16px", letterSpacing: "0.02em", fontWeight: "700" }],
                "headline-xl": ["40px", { lineHeight: "48px", letterSpacing: "-0.02em", fontWeight: "800" }],
                "label-md": ["14px", { lineHeight: "20px", letterSpacing: "0.01em", fontWeight: "600" }],
                "body-lg": ["18px", { lineHeight: "28px", fontWeight: "400" }],
                "headline-md": ["24px", { lineHeight: "32px", letterSpacing: "-0.02em", fontWeight: "800" }],
                "body-md": ["16px", { lineHeight: "24px", fontWeight: "400" }],
                "headline-lg-mobile": ["28px", { lineHeight: "34px", letterSpacing: "-0.02em", fontWeight: "800" }],
                "headline-lg": ["32px", { lineHeight: "40px", letterSpacing: "-0.02em", fontWeight: "800" }]
            }
        }
    }
};
