import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";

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

function Signup() {
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [gender, setGender] = useState("남성");
  const [residence, setResidence] = useState("");

  // 이메일 인증 상태: "IDLE" | "SENT" | "VERIFIED" | "EXPIRED"
  const [emailStatus, setEmailStatus] = useState("IDLE");
  const [authCode, setAuthCode] = useState("");
  const [issuedCode, setIssuedCode] = useState("");
  const [timeLeft, setTimeLeft] = useState(180);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [emailNotice, setEmailNotice] = useState({ type: "", text: "" });

  const navigate = useNavigate();

  // 유효시간(TTL) 타이머: 0초 도달 시 만료(EXPIRED) 전환 및 기존 코드 무효화
  useEffect(() => {
    if (emailStatus !== "SENT") return;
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
  }, [emailStatus]);

  // 재발송 쿨타임 타이머
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const cd = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(cd);
  }, [resendCooldown]);

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  };

  const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  // 이메일 수정 시 진행 중/완료/만료 상태 전체 초기화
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

  // 인증번호 발송 및 재발송 처리
  const handleSendCode = () => {
    if (!isValidEmail(email)) {
      setEmailNotice({ type: "danger", text: "올바른 이메일 형식을 입력해주세요." });
      return;
    }
    if (resendCooldown > 0) return;

    const users = JSON.parse(localStorage.getItem("users")) || [];
    if (users.some((u) => u.email === email.trim())) {
      setEmailNotice({ type: "danger", text: "이미 가입된 이메일입니다." });
      return;
    }

    const isResend = emailStatus === "SENT" || emailStatus === "EXPIRED";
    const code = String(Math.floor(100000 + Math.random() * 900000));

    setIssuedCode(code);
    setEmailStatus("SENT");
    setAuthCode("");
    setTimeLeft(180);
    setResendCooldown(30);
    setEmailNotice({
      type: "success",
      text: isResend
        ? `새 인증번호가 재발송되었습니다. 이전 코드는 무효화됩니다. (테스트 코드: ${code})`
        : `인증번호가 발송되었습니다. (테스트 코드: ${code})`,
    });
  };

  // 인증번호 확인 (만료 여부 우선 검증)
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

  // [테스트용] 3분 대기 없이 만료 직전(3초)으로 즉시 이동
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

    if (!id || !password || !email || !name || !residence) {
      alert("모든 항목을 입력해주세요.");
      return;
    }

    if (emailStatus !== "VERIFIED") {
      alert("이메일 인증을 완료해주세요.");
      return;
    }

    const users = JSON.parse(localStorage.getItem("users")) || [];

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
  const isSendDisabled = !isValidEmail(email) || resendCooldown > 0;
  const isVerifyDisabled = emailStatus === "EXPIRED" || authCode.trim().length !== 6;
  const isSubmitDisabled = emailStatus !== "VERIFIED";

  const getNoticeColor = () => {
    if (emailNotice.type === "danger") return T.danger;
    if (emailNotice.type === "warning") return T.warning;
    if (emailNotice.type === "success") return T.primaryDark;
    return T.textMuted;
  };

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
          Everrent 회원가입
        </h2>
        <p style={{ fontSize: "13.5px", color: T.textMuted, margin: "0 0 26px 0", textAlign: "center" }}>
          캠퍼스 물품 대여 서비스의 회원이 되어보세요.
        </p>

        <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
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
                {emailStatus === "IDLE"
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
            가입하기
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