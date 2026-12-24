import { useEffect, useState } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import MyPage from "./pages/MyPage";
import ItemRegisterForm from "./pages/ItemRegisterForm";
import RentalStatusController from "./pages/RentalStatusController";

function KakaoCallback({ setIsLoggedIn }) {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");
    if (error) {
      alert(`카카오 로그인 오류: ${params.get("error_description") || error}`);
      navigate("/login", { replace: true });
      return;
    }

    const code = params.get("code");
    if (!code) {
      navigate("/login", { replace: true });
      return;
    }

    let state = {};
    try {
      state = JSON.parse(params.get("state") || "{}");
    } catch {
      state = {};
    }

    // 프론트 단독(백엔드 토큰 교환 없음) 구조라 인가코드 수신 확인 후 기존 회원/가입 흐름으로 연결
    const pendingKey = `kakao_code_${code.slice(0, 12)}`;
    const users = JSON.parse(localStorage.getItem("users")) || [];
    const existingKakaoUser = users.find((u) => u.provider === "kakao");

    if (existingKakaoUser) {
      if (typeof setIsLoggedIn === "function") setIsLoggedIn(true);
      localStorage.setItem("isLoggedIn", "true");
      localStorage.setItem("currentUser", existingKakaoUser.id);
      navigate("/", { replace: true });
      return;
    }

    const fallbackId = `kakao_${pendingKey}`;
    navigate("/signup", {
      replace: true,
      state: {
        socialUser: {
          provider: "kakao",
          id: fallbackId,
          email: "",
          name: "카카오 사용자",
          picture: "",
        },
        kakaoAuthCode: code,
        from: state.from || "/login",
      },
    });
  }, [navigate, setIsLoggedIn]);

  return (
    <div style={{ padding: "64px 20px", textAlign: "center", color: "#1e293b" }}>
      카카오 로그인 처리 중...
    </div>
  );
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(() => {
    return localStorage.getItem("isLoggedIn") === "true";
  });

  return (
    <Router>
      <div style={{ width: "100%", minHeight: "100vh", backgroundColor: "#f4f5f7", fontFamily: "sans-serif" }}>
        <Navbar isLoggedIn={isLoggedIn} />

        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login setIsLoggedIn={setIsLoggedIn} />} />
          <Route path="/signup" element={<Signup setIsLoggedIn={setIsLoggedIn} />} />
          <Route path="/auth/kakao/callback" element={<KakaoCallback setIsLoggedIn={setIsLoggedIn} />} />
          <Route path="/register" element={<ItemRegisterForm />} />
          <Route path="/rental" element={<RentalStatusController />} />
          <Route
            path="/mypage"
            element={isLoggedIn ? <MyPage setIsLoggedIn={setIsLoggedIn} /> : <Navigate to="/login" />}
          />
        </Routes>
      </div>
    </Router>
  );
}

export default App;