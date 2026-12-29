import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { GoogleLogin } from "@react-oauth/google";
import { jwtDecode } from "jwt-decode";
import { useWindowWidth } from "../hooks/useWindowWidth";
import { loadItemsAndRentals, ACTIVE_RENTAL_STATUSES } from "../utils/rentalStorage";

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

const STATUS_META = {
  AVAILABLE: { label: "대여 가능", color: T.success, bg: T.successLight },
  REQUESTED: { label: "예약중", color: T.warning, bg: T.warningLight },
  APPROVED: { label: "대여 승인됨", color: T.info, bg: T.infoLight },
  RENTED: { label: "대여 중", color: T.primaryDark, bg: T.primaryLight },
  RETURN_REQUESTED: { label: "반납 신청됨", color: T.warning, bg: T.warningLight },
  RETURNED: { label: "반납 완료", color: T.purple, bg: T.purpleLight },
};

function MyPage({ setIsLoggedIn }) {
  const navigate = useNavigate();
  const { isMobile, isTablet } = useWindowWidth();
  const isCompact = isMobile || isTablet;

  const currentUser = localStorage.getItem("currentUser");
  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";

  const [userInfo, setUserInfo] = useState({
    id: "",
    password: "",
    nickname: "",
    name: "",
    gender: "남성",
    residence: "",
    provider: "",
    email: "",
    picture: "",
  });

  const isGoogleUser = userInfo.provider === "google";

  const [authPassword, setAuthPassword] = useState("");
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  const [editForm, setEditForm] = useState({
    password: "",
    nickname: "",
    name: "",
    gender: "남성",
    residence: "",
  });

  const [myItemsCount, setMyItemsCount] = useState(0);
  const [myRentalItems, setMyRentalItems] = useState([]);

  useEffect(() => {
    if (!isLoggedIn || !currentUser) {
      alert("로그인이 필요한 서비스입니다.");
      navigate("/login");
      return;
    }

    const users = JSON.parse(localStorage.getItem("users")) || [];
    const foundUser = users.find((user) => user.id === currentUser);

    if (foundUser) {
      setUserInfo(foundUser);
      setEditForm({ ...foundUser, nickname: foundUser.nickname || "", password: "" });
    }

    const { items: allItems, rentals: allRentals } = loadItemsAndRentals();
    const itemMap = new Map(allItems.map((item) => [item.id, item]));
    setMyItemsCount(allItems.filter((item) => item.owner === currentUser).length);
    setMyRentalItems(
      allRentals
        .filter(
          (rental) =>
            rental.renter === currentUser &&
            rental.status !== "CANCELLED" &&
            rental.status !== "REJECTED"
        )
        .map((rental) => {
          const item = itemMap.get(rental.itemId);
          return {
            ...rental,
            title: item?.title || "삭제된 물품",
            pricePerDay: item?.pricePerDay || 0,
          };
        })
    );
  }, [isLoggedIn, currentUser, navigate]);

  const getRentalInfo = (rental) => {
    if (!rental.startDate || !rental.endDate) return null;
    const start = new Date(rental.startDate);
    const end = new Date(rental.endDate);
    const days = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
    if (Number.isNaN(days) || days <= 0) return null;
    const qty = Math.max(1, Number(rental.qty) || 1);
    return {
      days,
      qty,
      totalPrice: days * Number(rental.pricePerDay || 0) * qty,
    };
  };

  // 일반 회원 본인 확인 (비밀번호)
  const handleUnlock = (e) => {
    e.preventDefault();
    if (authPassword === userInfo.password) {
      setIsUnlocked(true);
      setIsEditing(true);
      setEditForm({ ...userInfo, nickname: userInfo.nickname || "", password: "" });
      alert("인증되었습니다. 회원 정보를 수정하거나 탈퇴할 수 있습니다.");
    } else {
      alert("비밀번호가 일치하지 않습니다.");
    }
  };

  // 구글 소셜 회원 본인 확인 (구글 재인증)
  const handleGoogleReauthSuccess = (credentialResponse) => {
    const decoded = jwtDecode(credentialResponse.credential);
    const targetEmail = userInfo.email || userInfo.id;

    if (decoded.email === targetEmail) {
      setIsUnlocked(true);
      setIsEditing(true);
      setEditForm({ ...userInfo, nickname: userInfo.nickname || "", password: "" });
      alert("구글 계정 재인증이 완료되었습니다. 회원 정보를 수정하거나 탈퇴할 수 있습니다.");
    } else {
      alert("현재 로그인된 구글 계정과 일치하지 않습니다. 같은 계정으로 인증해주세요.");
    }
  };

  const handleGoogleReauthError = () => {
    alert("구글 재인증에 실패했습니다. 다시 시도해주세요.");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = (e) => {
    e.preventDefault();

    const users = JSON.parse(localStorage.getItem("users")) || [];
    const trimmedNickname = (editForm.nickname || "").trim();

    if (trimmedNickname) {
      const isDuplicate = users.some(
        (user) => user.id !== currentUser && (user.nickname || "").trim() === trimmedNickname
      );
      if (isDuplicate) {
        alert("이미 사용 중인 닉네임입니다. 다른 닉네임을 입력해주세요.");
        return;
      }
    }

    const updatedUser = {
      ...userInfo,
      ...(isGoogleUser ? {} : { password: editForm.password || userInfo.password }),
      nickname: trimmedNickname,
      name: editForm.name.trim(),
      gender: editForm.gender,
      residence: editForm.residence.trim(),
    };

    const updatedUsers = users.map((user) => (user.id === currentUser ? updatedUser : user));

    localStorage.setItem("users", JSON.stringify(updatedUsers));
    setUserInfo(updatedUser);
    setIsEditing(false);
    setIsUnlocked(false);
    setAuthPassword("");
    alert("회원 정보가 수정되었습니다.");
  };

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("currentUser");
    if (setIsLoggedIn) setIsLoggedIn(false);
    alert("로그아웃 되었습니다.");
    navigate("/login");
  };

  // 회원 탈퇴 처리
  const handleDeleteAccount = () => {
    const confirmed = window.confirm(
      "정말로 탈퇴하시겠습니까?\n탈퇴 시 회원 정보는 즉시 삭제되며 복구할 수 없습니다."
    );
    if (!confirmed) return;

    const users = JSON.parse(localStorage.getItem("users")) || [];
    const remainingUsers = users.filter((user) => user.id !== currentUser);
    localStorage.setItem("users", JSON.stringify(remainingUsers));

    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("currentUser");
    if (setIsLoggedIn) setIsLoggedIn(false);

    alert("회원 탈퇴가 완료되었습니다. 이용해주셔서 감사합니다.");
    navigate("/");
  };

  /* ---------- 공용 스타일 ---------- */
  const cardStyle = {
    backgroundColor: T.cardBg,
    padding: isMobile ? "18px" : "24px",
    borderRadius: T.radius,
    border: `1px solid ${T.border}`,
    boxShadow: T.shadow,
    boxSizing: "border-box",
  };

  const inputStyle = {
    padding: "11px 13px",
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
  const fieldWrap = { display: "flex", flexDirection: "column", gap: "6px" };

  const primaryBtn = {
    padding: "12px",
    backgroundColor: T.primary,
    color: "#fff",
    border: "none",
    borderRadius: T.radiusSm,
    fontWeight: "600",
    fontSize: "14px",
    cursor: "pointer",
    transition: "background-color 0.15s",
  };

  const outlineBtn = {
    padding: "12px 16px",
    backgroundColor: T.cardBg,
    color: T.text,
    border: `1px solid ${T.border}`,
    borderRadius: T.radiusSm,
    fontSize: "14px",
    fontWeight: "500",
    cursor: "pointer",
    transition: "background-color 0.15s",
  };

  const cardTitle = { fontSize: "15px", fontWeight: "700", color: T.text, margin: "0 0 14px 0", letterSpacing: "-0.01em" };

  const infoRows = [
    ["아이디", userInfo.id],
    isGoogleUser ? ["로그인 방식", "Google 계정"] : ["비밀번호", "••••••••"],
    ["닉네임", userInfo.nickname || "미설정"],
    ["이름", userInfo.name || "미입력"],
    ["성별", userInfo.gender || "미입력"],
    ["거주지역", userInfo.residence || "미입력"],
  ];

  return (
    <div
      style={{
        backgroundColor: T.bg,
        minHeight: "calc(100vh - 53px)",
        padding: isMobile ? "16px 0 32px 0" : "28px 0 44px 0",
        fontFamily: T.font,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "1160px",
          margin: "0 auto",
          padding: isMobile ? "0 14px" : "0 20px",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        {/* 상단 헤더 영역 */}
        <div
          style={{
            ...cardStyle,
            padding: isMobile ? "16px 18px" : "20px 24px",
            display: "flex",
            flexDirection: isMobile ? "column" : "row",
            justifyContent: "space-between",
            alignItems: isMobile ? "flex-start" : "center",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {isGoogleUser && userInfo.picture && (
              <img
                src={userInfo.picture}
                alt="프로필"
                style={{ width: "42px", height: "42px", borderRadius: "50%", objectFit: "cover", border: `1px solid ${T.border}` }}
              />
            )}
            <div>
              <h2 style={{ fontSize: "18px", fontWeight: "700", color: T.text, margin: "0 0 4px 0", letterSpacing: "-0.01em" }}>
                마이페이지
              </h2>
              <p style={{ fontSize: "13.5px", color: T.textMuted, margin: 0, lineHeight: "1.5" }}>
                회원 정보를 관리하고 나의 대여 활동 내역을 확인합니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            {...hoverBg(T.cardBg, T.dangerLight)}
            style={{
              padding: "8px 16px",
              backgroundColor: T.cardBg,
              color: T.danger,
              border: `1px solid ${T.dangerLight}`,
              borderRadius: T.radiusXs,
              cursor: "pointer",
              fontSize: "13px",
              fontWeight: "600",
              alignSelf: isMobile ? "flex-end" : "auto",
              transition: "background-color 0.15s",
            }}
          >
            로그아웃
          </button>
        </div>

        {/* 메인 콘텐츠 레이아웃 */}
        <div style={{ display: "grid", gridTemplateColumns: isCompact ? "1fr" : "1fr 1fr", gap: "16px", alignItems: "start" }}>
          {/* [좌측/상단] 기본 회원 정보 및 수정 영역 */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {!isUnlocked ? (
              <div style={cardStyle}>
                <h3 style={{ ...cardTitle, margin: "0 0 6px 0" }}>회원 정보 보안 인증</h3>
                {isGoogleUser ? (
                  <>
                    <p style={{ fontSize: "13px", color: T.textMuted, margin: "0 0 16px 0", lineHeight: "1.6" }}>
                      구글 계정은 비밀번호 대신 같은 계정으로 다시 인증해 주세요.
                    </p>
                    <div style={{ display: "flex", justifyContent: "center" }}>
                      <GoogleLogin
                        onSuccess={handleGoogleReauthSuccess}
                        onError={handleGoogleReauthError}
                        text="continue_with"
                        width="320"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <p style={{ fontSize: "13px", color: T.textMuted, margin: "0 0 16px 0", lineHeight: "1.6" }}>
                      정보를 수정하거나 탈퇴하려면 비밀번호를 한 번 더 입력해주세요.
                    </p>
                    <form onSubmit={handleUnlock} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                      <input
                        type="password"
                        placeholder="현재 비밀번호 입력"
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        style={inputStyle}
                        {...focusRing}
                      />
                      <button type="submit" style={primaryBtn} {...hoverBg(T.primary, T.primaryDark)}>
                        비밀번호 확인
                      </button>
                    </form>
                  </>
                )}
              </div>
            ) : (
              <div style={{ ...cardStyle, borderColor: T.primaryBorder }}>
                <div
                  style={{
                    fontSize: "13px",
                    color: T.primaryDark,
                    backgroundColor: T.primarySoft,
                    border: `1px solid ${T.primaryBorder}`,
                    borderRadius: T.radiusSm,
                    padding: "10px 12px",
                    margin: "0 0 18px 0",
                    fontWeight: "500",
                  }}
                >
                  본인 확인이 완료되었습니다. 정보를 수정하거나 탈퇴할 수 있습니다.
                </div>

                <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div style={fieldWrap}>
                    <label style={labelStyle}>아이디 (변경 불가)</label>
                    <input
                      type="text"
                      value={userInfo.id}
                      disabled
                      style={{ ...inputStyle, backgroundColor: T.surface, color: T.textMuted, cursor: "not-allowed" }}
                    />
                  </div>

                  {!isGoogleUser && (
                    <div style={fieldWrap}>
                      <label style={labelStyle}>새 비밀번호</label>
                      <input
                        type="password"
                        name="password"
                        placeholder="변경할 비밀번호 (미입력시 유지)"
                        value={editForm.password}
                        onChange={handleChange}
                        style={inputStyle}
                        {...focusRing}
                      />
                    </div>
                  )}

                  <div style={fieldWrap}>
                    <label style={labelStyle}>닉네임</label>
                    <input
                      type="text"
                      name="nickname"
                      placeholder="홈·대여 화면에 표시될 닉네임"
                      value={editForm.nickname || ""}
                      onChange={handleChange}
                      style={inputStyle}
                      {...focusRing}
                    />
                  </div>

                  <div style={fieldWrap}>
                    <label style={labelStyle}>이름</label>
                    <input type="text" name="name" value={editForm.name} onChange={handleChange} style={inputStyle} {...focusRing} />
                  </div>

                  <div style={fieldWrap}>
                    <label style={labelStyle}>성별</label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                      {["남성", "여성"].map((option) => {
                        const isSelected = editForm.gender === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => setEditForm((prev) => ({ ...prev, gender: option }))}
                            style={{
                              padding: "10px 12px",
                              borderRadius: T.radiusSm,
                              border: `1px solid ${isSelected ? T.primary : T.border}`,
                              backgroundColor: isSelected ? T.primarySoft : T.cardBg,
                              color: isSelected ? T.primaryDark : T.textMuted,
                              fontSize: "13.5px",
                              fontWeight: isSelected ? "600" : "500",
                              cursor: "pointer",
                              transition: "all 0.15s",
                            }}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div style={fieldWrap}>
                    <label style={labelStyle}>거주지역</label>
                    <input type="text" name="residence" value={editForm.residence} onChange={handleChange} style={inputStyle} {...focusRing} />
                  </div>

                  <div style={{ display: "flex", gap: "8px", marginTop: "6px" }}>
                    <button type="submit" style={{ ...primaryBtn, flex: 1 }} {...hoverBg(T.primary, T.primaryDark)}>
                      저장하기
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsUnlocked(false);
                        setIsEditing(false);
                      }}
                      style={outlineBtn}
                      {...hoverBg(T.cardBg, T.bg)}
                    >
                      취소
                    </button>
                  </div>
                </form>

                {/* 회원 탈퇴 영역 */}
                <div
                  style={{
                    marginTop: "24px",
                    paddingTop: "18px",
                    borderTop: `1px solid ${T.border}`,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "600", color: T.text }}>회원 탈퇴</div>
                    <div style={{ fontSize: "12px", color: T.textMuted, marginTop: "2px" }}>
                      탈퇴 시 계정 정보는 즉시 삭제됩니다.
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    {...hoverBg(T.cardBg, T.dangerLight)}
                    style={{
                      padding: "8px 14px",
                      backgroundColor: T.cardBg,
                      color: T.danger,
                      border: `1px solid ${T.dangerLight}`,
                      borderRadius: T.radiusXs,
                      fontSize: "12.5px",
                      fontWeight: "600",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                      transition: "background-color 0.15s",
                    }}
                  >
                    회원 탈퇴
                  </button>
                </div>
              </div>
            )}

            {!isEditing && (
              <div style={cardStyle}>
                <h3 style={{ ...cardTitle, margin: "0 0 6px 0" }}>기본 회원 정보</h3>
                <div style={{ display: "flex", flexDirection: "column" }}>
                  {infoRows.map(([label, value], idx) => (
                    <div
                      key={label}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "12px 0",
                        borderBottom: idx === infoRows.length - 1 ? "none" : `1px solid ${T.border}`,
                        fontSize: "13.5px",
                      }}
                    >
                      <span style={{ color: T.textMuted }}>{label}</span>
                      <strong style={{ color: T.text, fontWeight: "600" }}>{value}</strong>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* [우측/하단] 나의 활동 요약 및 대여 내역 */}
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={cardStyle}>
              <h3 style={cardTitle}>나의 대여 활동 요약</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div
                  style={{
                    padding: "16px",
                    backgroundColor: T.primarySoft,
                    border: `1px solid ${T.primaryBorder}`,
                    borderRadius: T.radiusSm,
                  }}
                >
                  <div style={{ fontSize: "12.5px", color: T.textMuted, marginBottom: "6px" }}>내가 등록한 물품</div>
                  <div style={{ fontSize: "24px", fontWeight: "700", color: T.primaryDark, letterSpacing: "-0.02em" }}>
                    {myItemsCount}
                    <span style={{ fontSize: "13px", fontWeight: "500", marginLeft: "2px" }}>건</span>
                  </div>
                </div>
                <div
                  style={{
                    padding: "16px",
                    backgroundColor: T.infoLight,
                    border: "1px solid #bfdbfe",
                    borderRadius: T.radiusSm,
                  }}
                >
                  <div style={{ fontSize: "12.5px", color: T.textMuted, marginBottom: "6px" }}>진행 중인 대여/신청</div>
                  <div style={{ fontSize: "24px", fontWeight: "700", color: T.info, letterSpacing: "-0.02em" }}>
                    {myRentalItems.filter((r) => ACTIVE_RENTAL_STATUSES.includes(r.status)).length}
                    <span style={{ fontSize: "13px", fontWeight: "500", marginLeft: "2px" }}>건</span>
                  </div>
                </div>
              </div>

              {myRentalItems.length > 0 && (
                <div style={{ marginTop: "16px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: T.text }}>내 대여 내역</div>
                  {myRentalItems.map((item) => {
                    const meta = STATUS_META[item.status] || { label: item.status, color: T.textMuted, bg: T.surface };
                    const rentalInfo = getRentalInfo(item);
                    return (
                      <div
                        key={item.id}
                        onClick={() => navigate("/rental")}
                        {...hoverBg(T.bg, T.surface)}
                        style={{
                          padding: "11px 13px",
                          backgroundColor: T.bg,
                          border: `1px solid ${T.border}`,
                          borderRadius: T.radiusSm,
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          gap: "4px",
                          transition: "background-color 0.15s",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
                          <strong style={{ fontSize: "13.5px", color: T.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {item.title}
                          </strong>
                          <span
                            style={{
                              fontSize: "11px",
                              fontWeight: "600",
                              color: meta.color,
                              backgroundColor: meta.bg,
                              padding: "2px 8px",
                              borderRadius: "999px",
                              flexShrink: 0,
                            }}
                          >
                            {meta.label}
                          </span>
                        </div>
                        {rentalInfo ? (
                          <div style={{ fontSize: "12px", color: T.primaryDark, fontWeight: "500" }}>
                            {item.startDate} ~ {item.endDate} ({rentalInfo.days}일 · {rentalInfo.qty}개) · 총 {rentalInfo.totalPrice.toLocaleString()}원
                          </div>
                        ) : (
                          <div style={{ fontSize: "12px", color: T.textLight }}>
                            1일 {Number(item.pricePerDay || 0).toLocaleString()}원 · {Math.max(1, Number(item.qty) || 1)}개
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => navigate("/rental")}
                {...hoverBg(T.cardBg, T.bg)}
                style={{ ...outlineBtn, width: "100%", marginTop: "16px", fontWeight: "600" }}
              >
                대여 관리 페이지로 이동하기
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

MyPage.displayName = "MyPage";

export default MyPage;