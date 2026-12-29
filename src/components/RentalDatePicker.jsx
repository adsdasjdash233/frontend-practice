import { useState } from "react";
import { DayPicker } from "react-day-picker";
import { differenceInCalendarDays, format } from "date-fns";
import { ko } from "date-fns/locale";
import "react-day-picker/style.css";

const T = {
  primary: "#0d9488",
  primaryDark: "#0f766e",
  primarySoft: "#f0fdfa",
  text: "#1e293b",
  textMuted: "#64748b",
  border: "#e2e8f0",
  cardBg: "#ffffff",
  radius: "12px",
};

export default function RentalDatePicker({
  pricePerDay = 5000,
  disabledDates = [], // 예: [new Date(2026, 11, 30)]
  onChange,
}) {
  const [range, setRange] = useState();

  const days =
    range?.from && range?.to
      ? differenceInCalendarDays(range.to, range.from) + 1
      : 0;
  const totalPrice = days * pricePerDay;

  const handleSelect = (selected) => {
    setRange(selected);
    if (onChange) onChange(selected);
  };

  return (
    <div
      style={{
        backgroundColor: T.cardBg,
        border: `1px solid ${T.border}`,
        borderRadius: T.radius,
        padding: "16px",
        width: "fit-content",
      }}
    >
      <DayPicker
        mode="range"
        locale={ko}
        selected={range}
        onSelect={handleSelect}
        disabled={[{ before: new Date() }, ...disabledDates]}
        styles={{
          root: { "--rdp-accent-color": T.primary, "--rdp-range_middle-background-color": T.primarySoft },
        }}
      />

      <div
        style={{
          marginTop: "12px",
          paddingTop: "12px",
          borderTop: `1px solid ${T.border}`,
          fontSize: "13.5px",
          color: T.text,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "12px",
        }}
      >
        <span style={{ color: T.textMuted }}>
          {range?.from
            ? `${format(range.from, "MM.dd")} ~ ${
                range?.to ? format(range.to, "MM.dd") : "반납일 선택"
              }`
            : "대여 시작일을 선택하세요"}
        </span>
        {days > 0 && (
          <strong style={{ color: T.primaryDark }}>
            {days}일 · {totalPrice.toLocaleString()}원
          </strong>
        )}
      </div>
    </div>
  );
}