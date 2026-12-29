import { useNavigate } from "react-router-dom";
import { ACTIVE_RENTAL_STATUSES } from "../utils/rentalStorage";

/* 홈 사이드 위젯: 내 활동 요약 (items, rentals, currentUser 는 Home 에서 받아옴) */

function StatBox({ label, value, highlight }) {
  return (
    <div
      style={{
        flex: 1,
        padding: "12px 8px",
        borderRadius: "8px",
        backgroundColor: highlight ? "#f0fdfa" : "#f8fafc",
        border: `1px solid ${highlight ? "#99f6e4" : "#e2e8f0"}`,
        textAlign: "center",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          fontSize: "20px",
          fontWeight: "700",
          color: highlight ? "#0f766e" : "#1e293b",
          lineHeight: 1.2,
        }}
      >
        {value}
      </div>
      <div style={{ fontSize: "11.5px", color: "#64748b", marginTop: "4px" }}>{label}</div>
    </div>
  );
}

function MyActivitySummary({ items = [], rentals = [], currentUser }) {
  const navigate = useNavigate();

  const myItemIds = new Set(
    items.filter((item) => item.owner === currentUser).map((item) => item.id)
  );
  const myItemsCount = myItemIds.size;

  // 내 물품에 들어온 대여 신청 (승인 대기)
  const pendingRequests = rentals.filter(
    (rental) => myItemIds.has(rental.itemId) && rental.status === "REQUESTED"
  ).length;

  // 내가 빌리는 중인 물품 (신청 ~ 반납 신청 단계)
  const myRentals = rentals.filter(
    (rental) =>
      rental.renter === currentUser &&
      ACTIVE_RENTAL_STATUSES.includes(rental.status)
  ).length;

  return (
    <div>
      <div style={{ fontSize: "13px", fontWeight: "600", color: "#1e293b", marginBottom: "10px" }}>
        내 활동 요약
      </div>

      <div style={{ display: "flex", gap: "8px" }}>
        <StatBox label="등록 물품" value={myItemsCount} />
        <StatBox label="승인 대기" value={pendingRequests} highlight={pendingRequests > 0} />
        <StatBox label="이용 중" value={myRentals} />
      </div>

      <button
        type="button"
        onClick={() => navigate("/rental")}
        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#f8fafc"; }}
        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "#fff"; }}
        style={{
          width: "100%",
          marginTop: "10px",
          padding: "10px 12px",
          backgroundColor: "#fff",
          color: "#374151",
          border: "1px solid #e2e8f0",
          borderRadius: "8px",
          fontSize: "13px",
          cursor: "pointer",
          boxSizing: "border-box",
          transition: "background-color 0.15s",
        }}
      >
        대여 관리로 이동
      </button>
    </div>
  );
}

MyActivitySummary.displayName = "MyActivitySummary";

export default MyActivitySummary;