import { useState, useRef, useEffect } from "react";
import { DayPicker } from "react-day-picker";
import { addDays, differenceInCalendarDays, format, startOfToday } from "date-fns";
import { ko } from "date-fns/locale";
import "react-day-picker/style.css";

const T = {
  primary: "#0d9488",
  primaryDark: "#0f766e",
  primarySoft: "#f0fdfa",
  primaryBorder: "#99f6e4",
  text: "#1e293b",
  textMuted: "#64748b",
  textLight: "#94a3b8",
  border: "#e2e8f0",
  bg: "#f8fafc",
  cardBg: "#ffffff",
  radius: "10px",
  radiusSm: "8px",
};

const QUICK_OPTIONS = [
  { label: "오늘(당일)", days: 1 },
  { label: "2일", days: 2 },
  { label: "3일", days: 3 },
  { label: "1주일", days: 7 },
];

export default function RentalDatePicker({
  pricePerDay = 0,
  disabledDates = [],
  onChange,
}) {
  const [range, setRange] = useState();
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  const today = startOfToday();

  const days =
    range?.from && range?.to
      ? differenceInCalendarDays(range.to, range.from) + 1
      : 0;
  const totalPrice = days * Number(pricePerDay || 0);

  // 외부 영역 클릭 시 달력 자동 닫기
  useEffect(() => {
    if (!isOpen) return;
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const applyRange = (selected, closeAfter = false) => {
    setRange(selected);
    if (onChange) onChange(selected);
    if (closeAfter) setIsOpen(false);
  };

  const handleSelect = (selected) => {
    // 시작일과 반납일이 모두 골라지면(당일 포함) 달력 자동 닫기
    const isComplete = Boolean(selected?.from && selected?.to);
    applyRange(selected, isComplete);
  };

  const handleQuickSelect = (numDays) => {
    const from = today;
    const to = addDays(today, numDays - 1);
    applyRange({ from, to }, true);
  };

  const handleReset = (e) => {
    e.stopPropagation();
    applyRange(undefined, false);
  };

  return (
    <div
      ref={wrapperRef}
      style={{ width: "100%", display: "flex", flexDirection: "column", gap: "10px", position: "relative" }}
    >
      {/* 상단 라벨 & 초기화 버튼 */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: "13px", fontWeight: "600", color: T.text }}>대여 기간</span>
        {range?.from && (
          <button
            type="button"
            onClick={handleReset}
            style={{
              background: "none",
              border: "none",
              fontSize: "12px",
              color: T.textMuted,
              cursor: "pointer",
              padding: "2px 4px",
              textDecoration: "underline",
            }}
          >
            날짜 초기화
          </button>
        )}
      </div>

      {/* 시작일 / 반납일 2칸 선택 박스 */}
      <div
        onClick={() => setIsOpen((prev) => !prev)}
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          border: `1.5px solid ${isOpen ? T.primary : T.border}`,
          borderRadius: T.radius,
          backgroundColor: T.cardBg,
          cursor: "pointer",
          overflow: "hidden",
          transition: "border-color 0.15s, box-shadow 0.15s",
          boxShadow: isOpen ? "0 0 0 3px rgba(13,148,136,0.12)" : "none",
        }}
      >
        <div
          style={{
            padding: "10px 12px",
            borderRight: `1px solid ${T.border}`,
            backgroundColor: isOpen && !range?.from ? T.primarySoft : "transparent",
          }}
        >
          <div style={{ fontSize: "11px", color: T.textLight, marginBottom: "2px", fontWeight: "500" }}>
            대여 시작일
          </div>
          <div style={{ fontSize: "13.5px", fontWeight: range?.from ? "600" : "400", color: range?.from ? T.text : T.textMuted }}>
            {range?.from ? format(range.from, "yyyy.MM.dd (EEE)", { locale: ko }) : "날짜 선택"}
          </div>
        </div>

        <div
          style={{
            padding: "10px 12px",
            backgroundColor: isOpen && range?.from && !range?.to ? T.primarySoft : "transparent",
          }}
        >
          <div style={{ fontSize: "11px", color: T.textLight, marginBottom: "2px", fontWeight: "500" }}>
            반납일
          </div>
          <div style={{ fontSize: "13.5px", fontWeight: range?.to ? "600" : "400", color: range?.to ? T.text : T.textMuted }}>
            {range?.to ? format(range.to, "yyyy.MM.dd (EEE)", { locale: ko }) : "날짜 선택"}
          </div>
        </div>
      </div>

      {/* 빠른 선택 칩 버튼 */}
      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
        {QUICK_OPTIONS.map((opt) => {
          const isActive = days === opt.days && range?.from && differenceInCalendarDays(range.from, today) === 0;
          return (
            <button
              key={opt.days}
              type="button"
              onClick={() => handleQuickSelect(opt.days)}
              style={{
                padding: "5px 10px",
                borderRadius: "999px",
                border: `1px solid ${isActive ? T.primary : T.border}`,
                backgroundColor: isActive ? T.primarySoft : T.bg,
                color: isActive ? T.primaryDark : T.textMuted,
                fontSize: "12px",
                fontWeight: isActive ? "600" : "500",
                cursor: "pointer",
                transition: "all 0.15s",
              }}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* 펼쳐지는 달력 영역 */}
      {isOpen && (
        <div
          style={{
            backgroundColor: T.cardBg,
            border: `1px solid ${T.border}`,
            borderRadius: T.radius,
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            boxShadow: "0 10px 25px rgba(15,23,42,0.10)",
          }}
        >
          <DayPicker
            mode="range"
            locale={ko}
            selected={range}
            onSelect={handleSelect}
            disabled={[{ before: today }, ...disabledDates]}
            styles={{
              root: {
                "--rdp-accent-color": T.primary,
                "--rdp-range_middle-background-color": T.primarySoft,
              },
            }}
          />
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            style={{
              marginTop: "6px",
              width: "100%",
              padding: "8px",
              borderRadius: T.radiusSm,
              border: `1px solid ${T.border}`,
              backgroundColor: T.bg,
              color: T.textMuted,
              fontSize: "12.5px",
              fontWeight: "500",
              cursor: "pointer",
            }}
          >
            달력 닫기
          </button>
        </div>
      )}

      {/* 예상 결제 금액 요약 영수증 */}
      {days > 0 && (
        <div
          style={{
            backgroundColor: T.primarySoft,
            border: `1px solid ${T.primaryBorder}`,
            borderRadius: T.radiusSm,
            padding: "10px 14px",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <span style={{ fontSize: "12.5px", color: T.textMuted }}>
            {Number(pricePerDay).toLocaleString()}원 × {days}일
          </span>
          <strong style={{ fontSize: "15px", color: T.primaryDark }}>
            총 {totalPrice.toLocaleString()}원
          </strong>
        </div>
      )}
    </div>
  );
}