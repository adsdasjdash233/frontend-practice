import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";

const T = {
  primary: "#0d9488",
  primaryDark: "#0f766e",
  primaryLight: "#ccfbf1",
  primarySoft: "#f0fdfa",
  primaryBorder: "#99f6e4",
  bg: "#f8fafc",
  surface: "#f1f5f9",
  cardBg: "#ffffff",
  text: "#1e293b",
  textMuted: "#64748b",
  textLight: "#94a3b8",
  border: "#e2e8f0",
  borderStrong: "#cbd5e1",
  success: "#16a34a",
  successLight: "#dcfce7",
  warning: "#d97706",
  warningLight: "#fef3c7",
  danger: "#dc2626",
  dangerLight: "#fee2e2",
  info: "#2563eb",
  infoLight: "#dbeafe",
  purple: "#7c3aed",
  purpleLight: "#ede9fe",
  shadow: "0 1px 3px rgba(15,23,42,0.06), 0 1px 2px rgba(15,23,42,0.04)",
  shadowHover: "0 8px 24px rgba(15,23,42,0.10), 0 2px 6px rgba(15,23,42,0.05)",
  shadowModal: "0 20px 50px rgba(15,23,42,0.25)",
  radius: "12px",
  radiusSm: "8px",
  radiusXs: "6px",
  font: "'Pretendard', 'Noto Sans KR', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
};

const hoverBg = (base, hover) => ({
  onMouseEnter: (e) => { e.currentTarget.style.backgroundColor = hover; },
  onMouseLeave: (e) => { e.currentTarget.style.backgroundColor = base; },
});

const focusRing = {
  onFocus: (e) => { e.target.style.borderColor = T.primary; e.target.style.boxShadow = "0 0 0 3px rgba(13,148,136,0.15)"; },
  onBlur: (e) => { e.target.style.borderColor = T.border; e.target.style.boxShadow = "none"; },
};

const KAKAO_SDK_URL = "https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js";

function ensureKakaoSdk() {
  return new Promise((resolve, reject) => {
    const jsKey = import.meta.env.VITE_KAKAO_JS_KEY;
    if (!jsKey) {
      reject(new Error("VITE_KAKAO_JS_KEY 환경변수가 없습니다."));
      return;
    }

    const init = () => {
      if (!window.Kakao) {
        reject(new Error("Kakao SDK를 불러오지 못했습니다."));
        return;
      }
      if (!window.Kakao.isInitialized()) {
        window.Kakao.init(jsKey);
      }
      resolve(window.Kakao);
    };

    if (window.Kakao) {
      init();
      return;
    }

    const existing = document.querySelector(`script[src="${KAKAO_SDK_URL}"]`);
    if (existing) {
      existing.addEventListener("load", init, { once: true });
      existing.addEventListener("error", () => reject(new Error("Kakao SDK 로드 실패")), { once: true });
      return;
    }

    const script = document.createElement("script");
    script.src = KAKAO_SDK_URL;
    script.async = true;
    script.crossOrigin = "anonymous";
    script.onload = init;
    script.onerror = () => reject(new Error("Kakao SDK 로드 실패"));
    document.head.appendChild(script);
  });
}

function Signup({ setIsLoggedIn }) {
  const navigate = useNavigate();
  const location = useLocation();

  const initialSocial = location.state?.socialUser || null;
  const initialGoogle =
    location.state?.googleUser ||
    (initialSocial?.provider === "google"
      ? {
          email: initialSocial.id,
          name: initialSocial.name,
          picture: initialSocial.picture,
        }
      : null);

  const [socialUser, setSocialUser] = useState(initialSocial);
  const [googleUser, setGoogleUser] = useState(initialGoogle);
  const [kakaoLoading, setKakaoLoading] = useState(false);

  const isKakaoSignup = socialUser?.provider === "kakao";
  const isGoogleSignup = Boolean(googleUser) && !isKakaoSignup;
  const isSocialSignup = isKakaoSignup || isGoogleSignup;

  const [id, setId] = useState(
    isKakaoSignup ? socialUser.id : googleUser?.email || ""
  );
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState(
    isKakaoSignup ? socialUser.email || "" : googleUser?.email || ""
  );
  const [name, setName] = useState(
    isKakaoSignup ? socialUser.name || "" : googleUser?.name || ""
  );
  const [nickname, setNickname] = useState(
    isKakaoSignup ? socialUser.name || "" : googleUser?.name || ""
  );
  const [gender, setGender] = useState("남성");
  const [residence, setResidence] = useState("");

  // 이메일 인증 상태: "IDLE" | "SENT" | "VERIFIED" | "EXPIRED"
  const [emailStatus, setEmailStatus] = useState(isSocialSignup ? "VERIFIED" : "IDLE");
  const [authCode, setAuthCode] = useState("");
  const [issuedCode, setIssuedCode] = useState("");
  const [timeLeft, setTimeLeft] = useState(180);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [isSending, setIsSending] = useState(false);
  const [emailNotice, setEmailNotice] = useState({ type: "", text: "" });

  useEffect(() => {
    ensureKakaoSdk().catch(() => {});
  }, []);

  // 유효시간(TTL) 타이머
  useEffect(() => {
    if (isSocialSignup || emailStatus !== "SENT") return;
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setEmailStatus("EXPIRED");
          setIssuedCode("");
          setEmailNotice({
            type: "danger",
            text: "인증 유효시간(3분)이 만료되었습니다. 재발송 버튼을 눌러 새 인증번호를 받아주세요.",
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [emailStatus, isSocialSignup]);

  // 재발송 쿨타임 타이머
  useEffect(() => {
    if (isSocialSignup || resendCooldown <= 0) return;
    const cd = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(cd);
  }, [resendCooldown, isSocialSignup]);

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const handleGoogleSuccess = (credentialResponse) => {
    const decoded = jwtDecode(credentialResponse.credential);
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const existingUser = users.find(
      (user) => user.id === decoded.email || user.email === decoded.email
    );

    if (existingUser) {
      alert(`${existingUser.nickname || decoded.name}님, 이미 가입된 계정입니다. 바로 로그인합니다!`);
      if (typeof setIsLoggedIn === "function") {
        setIsLoggedIn(true);
      }
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("currentUser", existingUser.id);
      navigate("/");
      return;
    }

    setSocialUser(null);
    setGoogleUser({
      email: decoded.email,
      name: decoded.name,
      picture: decoded.picture,
    });
    setId(decoded.email);
    setEmail(decoded.email);
    setName(decoded.name);
    setNickname(decoded.name || "");
    setEmailStatus("VERIFIED");
  };

  const handleGoogleError = () => {
    alert("구글 연동에 실패했습니다. 다시 시도해주세요.");
  };

  const handleKakaoSignup = async () => {
    try {
      setKakaoLoading(true);
      const Kakao = await ensureKakaoSdk();

      Kakao.Auth.authorize({
        redirectUri: `${window.location.origin}/auth/kakao/callback`,
        scope: "profile_nickname,profile_image",
        state: JSON.stringify({ source: "signup", from: "/signup" }),
      });
    } catch (err) {
      console.error(err);
      setKakaoLoading(false);
      alert(err.message || "카카오 로그인을 초기화할 수 없습니다.");
    }
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (emailStatus !== "IDLE") {
      setEmailStatus("IDLE");
      setAuthCode("");
      setIssuedCode("");
      setTimeLeft(180);
      setEmailNotice({
        type: "muted",
        text: "이메일이 변경되어 인증 상태가 초기화되었습니다. 다시 인증해주세요.",
      });
    }
  };

  const handleSendCode = async () => {
    if (!isValidEmail(email)) {
      setEmailNotice({ type: "danger", text: "올바른 이메일 형식을 입력해주세요." });
      return;
    }
    if (resendCooldown > 0 || isSending) return;

    const trimmedEmail = email.trim();
    const users = JSON.parse(localStorage.getItem("users")) || [];
    if (users.some((u) => u.email === trimmedEmail)) {
      setEmailNotice({ type: "danger", text: "이미 가입된 이메일입니다." });
      return;
    }

    const isResend = emailStatus === "SENT" || emailStatus === "EXPIRED";

    try {
      setIsSending(true);
      setEmailNotice({ type: "muted", text: "인증메일을 발송하고 있습니다..." });

      const res = await fetch("/api/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmedEmail }),
      });

      const data = await res.json();
      if (!res.ok) {
        setEmailNotice({
          type: "danger",
          text: data.error || "인증메일 발송에 실패했습니다. 잠시 후 다시 시도해주세요.",
        });
        return;
      }

      setIssuedCode(String(data.code));
      setEmailStatus("SENT");
      setAuthCode("");
      setTimeLeft(180);
      setResendCooldown(30);
      setEmailNotice({
        type: "success",
        text: isResend
          ? "새 인증번호가 메일로 재발송되었습니다. 메일함(또는 스팸함)을 확인해주세요."
          : "인증번호가 메일로 발송되었습니다. 메일함(또는 스팸함)을 확인해주세요.",
      });
    } catch (err) {
      console.error(err);
      setEmailNotice({
        type: "danger",
        text: "서버와 통신할 수 없습니다. 잠시 후 다시 시도해주세요.",
      });
    } finally {
      setIsSending(false);
    }
  };

  const handleVerifyCode = () => {
    if (emailStatus === "EXPIRED" || timeLeft <= 0) {
      setEmailStatus("EXPIRED");
      setEmailNotice({
        type: "danger",
        text: "유효시간이 만료된 인증번호입니다. 재발송 후 다시 입력해주세요.",
      });
      return;
    }
    if (authCode.trim().length !== 6) {
      setEmailNotice({ type: "danger", text: "6자리 인증번호를 입력해주세요." });
      return;
    }
    if (authCode.trim() === issuedCode) {
      setEmailStatus("VERIFIED");
      setEmailNotice({ type: "success", text: "이메일 인증이 완료되었습니다." });
    } else {
      setEmailNotice({ type: "danger", text: "인증번호가 일치하지 않습니다." });
    }
  };

  const handleSimulateExpire = () => {
    if (emailStatus !== "SENT") return;
    setTimeLeft(3);
    setResendCooldown(0);
    setEmailNotice({
      type: "warning",
      text: "테스트 모드: 3초 후 인증번호가 만료됩니다.",
    });
  };

  const handleSignup = (e) => {
    e.preventDefault();

    const users = JSON.parse(localStorage.getItem("users")) || [];
    const trimmedNickname = nickname.trim();

    if (!trimmedNickname) {
      alert("닉네임을 입력해주세요.");
      return;
    }

    if (users.some((user) => (user.nickname || "").trim() === trimmedNickname)) {
      alert("이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해주세요.");
      return;
    }

    // 0. 카카오 소셜 회원가입
    if (isKakaoSignup) {
      if (!residence.trim()) {
        alert("거주지역을 입력해주세요.");
        return;
      }

      if (users.some((user) => user.id === socialUser.id)) {
        alert("이미 가입된 카카오 계정입니다. 로그인해주세요.");
        navigate("/login");
        return;
      }

      const trimmedEmail = email.trim();
      const newKakaoUser = {
        id: socialUser.id,
        email: trimmedEmail,
        emailVerified: Boolean(trimmedEmail),
        name: socialUser.name || trimmedNickname,
        nickname: trimmedNickname,
        picture: socialUser.picture || "",
        gender,
        residence: residence.trim(),
        provider: "kakao",
      };

      localStorage.setItem("users", JSON.stringify([...users, newKakaoUser]));
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("currentUser", newKakaoUser.id);
      if (typeof setIsLoggedIn === "function") {
        setIsLoggedIn(true);
      }

      alert(`${trimmedNickname}님, 가입이 완료되었습니다!`);
      navigate("/");
      return;
    }

    // 1. 구글 소셜 회원가입
    if (isGoogleSignup) {
      if (!residence.trim()) {
        alert("거주지역을 입력해주세요.");
        return;
      }

      if (users.some((user) => user.id === googleUser.email || user.email === googleUser.email)) {
        alert("이미 가입된 구글 계정입니다. 로그인해주세요.");
        navigate("/login");
        return;
      }

      const newGoogleUser = {
        id: googleUser.email,
        email: googleUser.email,
        emailVerified: true,
        name: googleUser.name,
        nickname: trimmedNickname,
        picture: googleUser.picture,
        gender,
        residence: residence.trim(),
        provider: "google",
      };

      localStorage.setItem("users", JSON.stringify([...users, newGoogleUser]));
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("currentUser", newGoogleUser.id);
      if (typeof setIsLoggedIn === "function") {
        setIsLoggedIn(true);
      }

      alert(`${trimmedNickname}님, 가입이 완료되었습니다!`);
      navigate("/");
      return;
    }

    // 2. 일반 회원가입
    if (!id || !password || !email || !name || !residence) {
      alert("모든 항목을 입력해주세요.");
      return;
    }

    if (emailStatus !== "VERIFIED") {
      alert("이메일 인증을 완료해주세요.");
      return;
    }

    if (users.some((user) => user.id === id)) {
      alert("이미 존재하는 아이디입니다.");
      return;
    }

    if (users.some((user) => user.email === email.trim())) {
      alert("이미 가입된 이메일입니다.");
      return;
    }

    const newUser = {
      id,
      password,
      email: email.trim(),
      emailVerified: true,
      name,
      nickname: trimmedNickname,
      gender,
      residence,
    };

    localStorage.setItem("users", JSON.stringify([...users, newUser]));
    alert("회원가입이 완료되었습니다!");
    navigate("/login");
  };

  const inputStyle = {
    padding: "12px 14px",
    border: `1px solid ${T.border}`,
    borderRadius: T.radiusSm,
    fontSize: "14px",
    color: T.text,
    backgroundColor: T.cardBg,
    outline: "none",
    boxSizing: "border-box",
    width: "100%",
    fontFamily: T.font,
    transition: "border-color 0.15s, box-shadow 0.15s",
  };

  const labelStyle = { fontSize: "12.5px", fontWeight: "600", color: T.text };
  const isSendDisabled = !isValidEmail(email) || resendCooldown > 0 || isSending;
  const isVerifyDisabled = emailStatus === "EXPIRED" || authCode.trim().length !== 6;
  const isSubmitDisabled = isSocialSignup
    ? !residence.trim() || !nickname.trim()
    : emailStatus !== "VERIFIED" || !nickname.trim();

  const getNoticeColor = () => {
    if (emailNotice.type === "danger") return T.danger;
    if (emailNotice.type === "warning") return T.warning;
    if (emailNotice.type === "success") return T.primaryDark;
    return T.textMuted;
  };

  const socialBadgeLabel = isKakaoSignup ? "Kakao 인증됨" : "Google 인증됨";
  const socialDisplayName = isKakaoSignup ? socialUser.name || "카카오 사용자" : googleUser?.name;
  const socialDisplaySub = isKakaoSignup ? email.trim() || socialUser.id : googleUser?.email;
  const socialPicture = isKakaoSignup ? socialUser.picture : googleUser?.picture;

  return (
    <div
      style={{
        backgroundColor: T.bg,
        minHeight: "calc(100vh - 53px)",
        padding: "48px 16px",
        fontFamily: T.font,
        boxSizing: "border-box",
        display: "flex",
        justifyContent: "center",
        alignItems: "flex-start",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "420px",
          backgroundColor: T.cardBg,
          padding: "36px 32px",
          borderRadius: T.radius,
          border: `1px solid ${T.border}`,
          boxShadow: T.shadow,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            width: "44px",
            height: "44px",
            margin: "0 auto 14px",
            borderRadius: "12px",
            backgroundColor: T.primarySoft,
            border: `1px solid ${T.primaryBorder}`,
            color: T.primaryDark,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontWeight: "700",
            fontSize: "20px",
          }}
        >
          E
        </div>

        <h2 style={{ fontSize: "20px", fontWeight: "700", color: T.text, margin: "0 0 6px 0", textAlign: "center", letterSpacing: "-0.01em" }}>
          {isSocialSignup ? "Everrent 추가 정보 입력" : "Everrent 회원가입"}
        </h2>
        <p style={{ fontSize: "13.5px", color: T.textMuted, margin: "0 0 24px 0", textAlign: "center" }}>
          {isKakaoSignup
            ? "카카오 계정 연동이 완료되었습니다. 아래 정보만 입력해 주세요."
            : isGoogleSignup
            ? "구글 계정 연동이 완료되었습니다. 아래 정보만 입력해 주세요."
            : "캠퍼스 물품 대여 서비스의 회원이 되어보세요."}
        </p>

        {!isSocialSignup && (
          <div style={{ marginBottom: "20px" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                text="signup_with"
                width="350"
              />
              <button
                type="button"
                onClick={handleKakaoSignup}
                disabled={kakaoLoading}
                {...hoverBg("#FEE500", "#F5DC00")}
                style={{
                  width: "100%",
                  maxWidth: "350px",
                  height: "40px",
                  backgroundColor: "#FEE500",
                  color: "#191919",
                  border: "none",
                  borderRadius: "4px",
                  fontWeight: "600",
                  fontSize: "14px",
                  cursor: kakaoLoading ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  fontFamily: T.font,
                  transition: "background-color 0.15s",
                }}
              >
                {kakaoLoading ? "카카오 연결 중..." : "카카오 계정으로 가입하기"}
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "20px" }}>
              <div style={{ flex: 1, height: "1px", backgroundColor: T.border }} />
              <span style={{ fontSize: "12px", color: T.textLight, whiteSpace: "nowrap" }}>
                또는 이메일로 직접 가입
              </span>
              <div style={{ flex: 1, height: "1px", backgroundColor: T.border }} />
            </div>
          </div>
        )}

        <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {isSocialSignup && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "12px 14px",
                backgroundColor: isKakaoSignup ? "#fefce8" : T.primarySoft,
                border: `1px solid ${isKakaoSignup ? "#fde047" : T.primaryBorder}`,
                borderRadius: T.radiusSm,
              }}
            >
              {socialPicture && (
                <img
                  src={socialPicture}
                  alt="소셜 프로필"
                  style={{ width: "40px", height: "40px", borderRadius: "50%", objectFit: "cover" }}
                />
              )}
              <div style={{ display: "flex", flexDirection: "column", gap: "2px", minWidth: 0 }}>
                <span style={{ fontSize: "14px", fontWeight: "600", color: T.text }}>
                  {socialDisplayName}
                </span>
                <span
                  style={{
                    fontSize: "12.5px",
                    color: T.textMuted,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {socialDisplaySub}
                </span>
              </div>
              <span
                style={{
                  marginLeft: "auto",
                  fontSize: "11px",
                  fontWeight: "600",
                  color: isKakaoSignup ? "#854d0e" : T.success,
                  backgroundColor: isKakaoSignup ? "#fef08a" : T.successLight,
                  padding: "3px 8px",
                  borderRadius: "999px",
                  whiteSpace: "nowrap",
                }}
              >
                {socialBadgeLabel}
              </span>
            </div>
          )}

          {!isSocialSignup && (
            <>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={labelStyle}>아이디</label>
                <input
                  type="text"
                  placeholder="사용할 아이디를 입력하세요"
                  value={id}
                  onChange={(e) => setId(e.target.value)}
                  style={inputStyle}
                  {...focusRing}
                  required
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={labelStyle}>비밀번호</label>
                <input
                  type="password"
                  placeholder="비밀번호를 입력하세요"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  style={inputStyle}
                  {...focusRing}
                  required
                />
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label style={labelStyle}>이메일</label>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    {emailStatus === "SENT" && (
                      <button
                        type="button"
                        onClick={handleSimulateExpire}
                        style={{
                          fontSize: "11px",
                          fontWeight: "600",
                          color: T.warning,
                          backgroundColor: T.warningLight,
                          border: "none",
                          padding: "2px 7px",
                          borderRadius: "999px",
                          cursor: "pointer",
                          fontFamily: T.font,
                        }}
                      >
                        만료 테스트(3s)
                      </button>
                    )}
                    {emailStatus === "EXPIRED" && (
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "600",
                          color: T.danger,
                          backgroundColor: T.dangerLight,
                          padding: "2px 8px",
                          borderRadius: "999px",
                        }}
                      >
                        시간 만료
                      </span>
                    )}
                    {emailStatus === "VERIFIED" && (
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: "600",
                          color: T.success,
                          backgroundColor: T.successLight,
                          padding: "2px 8px",
                          borderRadius: "999px",
                        }}
                      >
                        인증 완료
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px" }}>
                  <input
                    type="email"
                    placeholder="이메일을 입력하세요"
                    value={email}
                    onChange={handleEmailChange}
                    style={{ ...inputStyle, flex: 1 }}
                    {...focusRing}
                    required
                  />
                  <button
                    type="button"
                    onClick={handleSendCode}
                    disabled={isSendDisabled}
                    style={{
                      padding: "0 14px",
                      borderRadius: T.radiusSm,
                      border: `1px solid ${isSendDisabled ? T.border : T.primary}`,
                      backgroundColor: isSendDisabled ? T.surface : T.primarySoft,
                      color: isSendDisabled ? T.textLight : T.primaryDark,
                      fontSize: "12.5px",
                      fontWeight: "600",
                      cursor: isSendDisabled ? "not-allowed" : "pointer",
                      whiteSpace: "nowrap",
                      fontFamily: T.font,
                    }}
                  >
                    {isSending
                      ? "발송 중..."
                      : emailStatus === "IDLE"
                      ? "인증번호 발송"
                      : resendCooldown > 0
                      ? `재발송 (${resendCooldown}s)`
                      : "재발송"}
                  </button>
                </div>

                {(emailStatus === "SENT" || emailStatus === "EXPIRED") && (
                  <div style={{ display: "flex", gap: "8px", marginTop: "2px" }}>
                    <div style={{ position: "relative", flex: 1 }}>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder={emailStatus === "EXPIRED" ? "만료됨 - 재발송 필요" : "인증번호 6자리"}
                        value={authCode}
                        disabled={emailStatus === "EXPIRED"}
                        onChange={(e) => setAuthCode(e.target.value.replace(/\D/g, ""))}
                        style={{
                          ...inputStyle,
                          paddingRight: "60px",
                          borderColor: emailStatus === "EXPIRED" ? T.danger : T.border,
                          backgroundColor: emailStatus === "EXPIRED" ? T.surface : T.cardBg,
                        }}
                        {...focusRing}
                      />
                      <span
                        style={{
                          position: "absolute",
                          right: "12px",
                          top: "50%",
                          transform: "translateY(-50%)",
                          fontSize: "12px",
                          fontWeight: "600",
                          color: emailStatus === "EXPIRED" || timeLeft <= 30 ? T.danger : T.primaryDark,
                        }}
                      >
                        {emailStatus === "EXPIRED" ? "만료됨" : formatTime(timeLeft)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleVerifyCode}
                      disabled={isVerifyDisabled}
                      style={{
                        padding: "0 16px",
                        borderRadius: T.radiusSm,
                        border: "none",
                        backgroundColor: isVerifyDisabled ? T.borderStrong : T.primary,
                        color: "#fff",
                        fontSize: "12.5px",
                        fontWeight: "600",
                        cursor: isVerifyDisabled ? "not-allowed" : "pointer",
                        whiteSpace: "nowrap",
                        fontFamily: T.font,
                      }}
                    >
                      인증 확인
                    </button>
                  </div>
                )}

                {emailNotice.text && (
                  <span style={{ fontSize: "12px", color: getNoticeColor(), lineHeight: "1.4" }}>
                    {emailNotice.text}
                  </span>
                )}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <label style={labelStyle}>이름</label>
                <input
                  type="text"
                  placeholder="이름을 입력하세요"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  style={inputStyle}
                  {...focusRing}
                  required
                />
              </div>
            </>
          )}

          {/* 공통 입력 항목: 닉네임, 성별, 거주지역 */}
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label style={labelStyle}>닉네임</label>
            <input
              type="text"
              placeholder="서비스에서 표시할 닉네임을 입력하세요"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              style={inputStyle}
              {...focusRing}
              required
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label style={labelStyle}>성별</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
              {["남성", "여성"].map((option) => {
                const isSelected = gender === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setGender(option)}
                    onMouseEnter={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = T.bg; }}
                    onMouseLeave={(e) => { if (!isSelected) e.currentTarget.style.backgroundColor = T.cardBg; }}
                    style={{
                      padding: "11px 14px",
                      borderRadius: T.radiusSm,
                      border: isSelected ? `1px solid ${T.primary}` : `1px solid ${T.border}`,
                      backgroundColor: isSelected ? T.primarySoft : T.cardBg,
                      color: isSelected ? T.primaryDark : T.text,
                      fontSize: "14px",
                      fontWeight: isSelected ? "600" : "400",
                      cursor: "pointer",
                      fontFamily: T.font,
                      transition: "background-color 0.15s, border-color 0.15s",
                    }}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <label style={labelStyle}>거주지역</label>
            <input
              type="text"
              placeholder="거주지역 (예: 대구 북구)"
              value={residence}
              onChange={(e) => setResidence(e.target.value)}
              style={inputStyle}
              {...focusRing}
              required
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitDisabled}
            {...(isSubmitDisabled ? {} : hoverBg(T.primary, T.primaryDark))}
            style={{
              width: "100%",
              padding: "13px",
              backgroundColor: isSubmitDisabled ? T.borderStrong : T.primary,
              color: "#fff",
              border: "none",
              borderRadius: T.radiusSm,
              fontWeight: "600",
              fontSize: "15px",
              cursor: isSubmitDisabled ? "not-allowed" : "pointer",
              marginTop: "6px",
              fontFamily: T.font,
              transition: "background-color 0.15s",
            }}
          >
            {isSocialSignup ? "가입 완료하고 시작하기" : "가입하기"}
          </button>

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: "8px",
              marginTop: "8px",
              paddingTop: "18px",
              borderTop: `1px solid ${T.border}`,
              fontSize: "13px",
              color: T.textMuted,
            }}
          >
            <span>이미 계정이 있으신가요?</span>
            <Link to="/login" style={{ color: T.primary, textDecoration: "none", fontWeight: "600" }}>
              로그인
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

Signup.displayName = "Signup";

export default Signup;