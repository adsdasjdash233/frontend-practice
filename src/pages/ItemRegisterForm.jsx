import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ITEM_CATEGORIES,
  SUB_CATEGORIES,
  DESCRIPTION_PLACEHOLDERS,
  DEFAULT_CONDITION_CHECKS,
} from "../constants/categories";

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

function ItemRegisterForm() {
  const navigate = useNavigate();
  const isLoggedIn = localStorage.getItem("isLoggedIn") === "true";
  const currentUser = localStorage.getItem("currentUser");

  const [users, setUsers] = useState([]);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("전자기기");
  const [subCategory, setSubCategory] = useState("");
  const [pricePerDay, setPricePerDay] = useState("");
  const [totalQty, setTotalQty] = useState("1");
  const [description, setDescription] = useState("");
  const [availableFrom, setAvailableFrom] = useState("");
  const [availableTo, setAvailableTo] = useState("");
  const [conditionChecks, setConditionChecks] = useState(() =>
    DEFAULT_CONDITION_CHECKS.map((item) => ({ ...item }))
  );
  const [conditionNote, setConditionNote] = useState("");

  const subOptions = SUB_CATEGORIES[category] || [];

  useEffect(() => {
    const savedUsers = JSON.parse(localStorage.getItem("users")) || [];
    setUsers(savedUsers);
  }, []);

  const getDisplayName = (userId) => {
    if (!userId) return "비회원";
    const found = users.find((u) => u.id === userId);
    return found?.nickname?.trim() || found?.name?.trim() || userId;
  };

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!isLoggedIn) {
      alert("로그인이 필요합니다.");
      navigate("/login");
      return;
    }

    if (!title.trim() || !pricePerDay) {
      alert("물품 제목과 1일 대여료를 입력해주세요.");
      return;
    }

    const parsedTotalQty = Number(totalQty);
    if (!Number.isInteger(parsedTotalQty) || parsedTotalQty < 1) {
      alert("총 대여 가능 수량은 1개 이상 입력해 주세요.");
      return;
    }

    if (availableFrom && availableTo && availableFrom > availableTo) {
      alert("대여 가능 종료일은 시작일 이후로 선택해 주세요.");
      return;
    }

    const existingItems = JSON.parse(localStorage.getItem("items")) || [];

    const newItem = {
      id: Date.now(),
      title: title.trim(),
      category: category,
      subCategory: subOptions.includes(subCategory) ? subCategory : null,
      pricePerDay: Number(pricePerDay),
      totalQty: parsedTotalQty,
      description: description.trim(),
      conditionChecks: conditionChecks.map(({ label, ok }) => ({
        label,
        ok: Boolean(ok),
      })),
      conditionNote: conditionNote.trim() || null,
      availableFrom: availableFrom || null,
      availableTo: availableTo || null,
      owner: currentUser,
      status: "AVAILABLE",
      viewCount: 0,
      createdAt: new Date().toISOString(),
    };

    const updatedItems = [newItem, ...existingItems];
    localStorage.setItem("items", JSON.stringify(updatedItems));

    alert("물품이 등록되었습니다.");
    navigate("/");
  };

  /* ---------- 공용 스타일 ---------- */
  const fieldStyle = {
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

  const labelStyle = { fontSize: "13px", fontWeight: "600", color: T.text };
  const fieldWrap = { display: "flex", flexDirection: "column", gap: "7px" };
  const required = <span style={{ color: T.danger, marginLeft: "3px" }}>*</span>;

  return (
    <div
      style={{
        backgroundColor: T.bg,
        minHeight: "calc(100vh - 53px)",
        padding: "36px 20px 48px",
        fontFamily: T.font,
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          maxWidth: "680px",
          margin: "0 auto",
          backgroundColor: T.cardBg,
          padding: "32px",
          borderRadius: T.radius,
          border: `1px solid ${T.border}`,
          boxShadow: T.shadow,
          boxSizing: "border-box",
        }}
      >
        <h2 style={{ fontSize: "20px", fontWeight: "700", color: T.text, margin: "0 0 6px 0", letterSpacing: "-0.01em" }}>
          캠퍼스 물품 등록
        </h2>
        <p style={{ fontSize: "13.5px", color: T.textMuted, margin: "0 0 22px 0", lineHeight: "1.5" }}>
          대여 가능한 물품 정보를 정확하게 입력해 주세요.
        </p>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
          {/* 등록자 정보 (읽기 전용) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              fontSize: "13px",
              color: T.textMuted,
              backgroundColor: T.bg,
              border: `1px solid ${T.border}`,
              borderRadius: T.radiusSm,
              padding: "11px 14px",
            }}
          >
            <span>등록자(소유자)</span>
            <strong style={{ color: T.text, fontWeight: "600" }}>
              {isLoggedIn ? getDisplayName(currentUser) : "비회원"}
            </strong>
          </div>

          {/* 물품 제목 */}
          <div style={fieldWrap}>
            <label style={labelStyle}>
              물품 제목{required}
            </label>
            <input
              type="text"
              placeholder="예: 공학용 계산기 TI-nspire CX II"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              style={fieldStyle}
              {...focusRing}
              required
            />
          </div>

          {/* 1일 대여료 / 총 수량 */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={fieldWrap}>
              <label style={labelStyle}>
                1일 대여료{required}
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type="number"
                  placeholder="숫자만 입력하세요 (예: 3000)"
                  value={pricePerDay}
                  onChange={(e) => setPricePerDay(e.target.value)}
                  style={{ ...fieldStyle, paddingRight: "40px" }}
                  {...focusRing}
                  required
                />
                <span
                  style={{
                    position: "absolute",
                    right: "14px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    fontSize: "13px",
                    color: T.textLight,
                    pointerEvents: "none",
                  }}
                >
                  원
                </span>
              </div>
            </div>

            <div style={fieldWrap}>
              <label style={labelStyle}>
                총 대여 가능 수량{required}
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type="number"
                  min="1"
                  max="99"
                  step="1"
                  value={totalQty}
                  onChange={(e) => setTotalQty(e.target.value)}
                  style={{ ...fieldStyle, paddingRight: "40px" }}
                  {...focusRing}
                  required
                />
                <span
                  style={{
                    position: "absolute",
                    right: "14px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    fontSize: "13px",
                    color: T.textLight,
                    pointerEvents: "none",
                  }}
                >
                  개
                </span>
              </div>
            </div>
          </div>

          {/* 대여 가능 기간 (선택) */}
          <div style={fieldWrap}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <label style={labelStyle}>
                대여 가능 기간{" "}
                <span style={{ fontSize: "12px", fontWeight: "400", color: T.textMuted }}>
                  (선택 · 미입력 시 상시 가능)
                </span>
              </label>
              {(availableFrom || availableTo) && (
                <button
                  type="button"
                  onClick={() => {
                    setAvailableFrom("");
                    setAvailableTo("");
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    fontSize: "12px",
                    color: T.textMuted,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  기간 초기화
                </button>
              )}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div>
                <div style={{ fontSize: "11.5px", color: T.textMuted, marginBottom: "4px" }}>시작일</div>
                <input
                  type="date"
                  min={todayStr}
                  value={availableFrom}
                  onChange={(e) => setAvailableFrom(e.target.value)}
                  style={fieldStyle}
                  {...focusRing}
                />
              </div>
              <div>
                <div style={{ fontSize: "11.5px", color: T.textMuted, marginBottom: "4px" }}>종료일</div>
                <input
                  type="date"
                  min={availableFrom || todayStr}
                  value={availableTo}
                  onChange={(e) => setAvailableTo(e.target.value)}
                  style={fieldStyle}
                  {...focusRing}
                />
              </div>
            </div>
          </div>

          {/* 카테고리 */}
          <div style={fieldWrap}>
            <label style={labelStyle}>카테고리</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {ITEM_CATEGORIES.map((cat) => {
                const isSelected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      setSubCategory("");
                    }}
                    style={{
                      padding: "8px 16px",
                      borderRadius: "999px",
                      border: `1px solid ${isSelected ? T.primary : T.border}`,
                      backgroundColor: isSelected ? T.primary : T.cardBg,
                      color: isSelected ? "#fff" : T.textMuted,
                      fontSize: "13px",
                      fontWeight: isSelected ? "600" : "500",
                      cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
            {subOptions.length > 0 && (
              <div style={{ marginTop: "6px" }}>
                <div style={{ fontSize: "12px", fontWeight: "600", color: T.textMuted, marginBottom: "6px" }}>
                  세부 분류 (선택)
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {subOptions.map((sub) => {
                    const isSubSelected = subCategory === sub;
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setSubCategory((prev) => (prev === sub ? "" : sub))}
                        style={{
                          padding: "6px 12px",
                          borderRadius: "999px",
                          border: `1px solid ${isSubSelected ? T.primary : T.border}`,
                          backgroundColor: isSubSelected ? T.primarySoft : T.bg,
                          color: isSubSelected ? T.primaryDark : T.textMuted,
                          fontSize: "12.5px",
                          fontWeight: isSubSelected ? "600" : "500",
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                      >
                        {sub}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* 물품 설명 */}
          <div style={fieldWrap}>
            <label style={labelStyle}>물품 상세 설명</label>
            <textarea
              placeholder={DESCRIPTION_PLACEHOLDERS[category] || DESCRIPTION_PLACEHOLDERS["기타"]}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows="5"
              style={{ ...fieldStyle, resize: "vertical", lineHeight: "1.6" }}
              {...focusRing}
            />
          </div>

          {/* 물품 상태 체크리스트 */}
          <div style={fieldWrap}>
            <label style={labelStyle}>
              물품 상태 체크리스트{" "}
              <span style={{ fontSize: "12px", fontWeight: "400", color: T.textMuted }}>(선택)</span>
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "8px",
                padding: "12px 14px",
                backgroundColor: T.bg,
                border: `1px solid ${T.border}`,
                borderRadius: T.radiusSm,
              }}
            >
              {conditionChecks.map((check, idx) => (
                <label
                  key={check.label}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    fontSize: "13px",
                    color: T.text,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={check.ok}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setConditionChecks((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, ok: checked } : item))
                      );
                    }}
                    style={{ accentColor: T.primary, cursor: "pointer" }}
                  />
                  <span>{check.label}</span>
                </label>
              ))}
            </div>
            <input
              type="text"
              placeholder="상태 특이사항 (예: 모서리 미세 흠집, 배터리 90% 등)"
              value={conditionNote}
              onChange={(e) => setConditionNote(e.target.value)}
              style={fieldStyle}
              {...focusRing}
            />
          </div>

          {/* 제출 버튼 */}
          <button
            type="submit"
            {...hoverBg(T.primary, T.primaryDark)}
            style={{
              width: "100%",
              padding: "14px",
              backgroundColor: T.primary,
              color: "#fff",
              border: "none",
              borderRadius: T.radiusSm,
              fontWeight: "600",
              fontSize: "15px",
              cursor: "pointer",
              marginTop: "4px",
              transition: "background-color 0.15s",
            }}
          >
            등록하기
          </button>
        </form>
      </div>
    </div>
  );
}

ItemRegisterForm.displayName = "ItemRegisterForm";

export default ItemRegisterForm;