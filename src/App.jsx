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
    const run = async () => {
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

      try {
        const res = await fetch("/api/auth/kakao", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code,
            redirectUri: `${window.location.origin}/auth/kakao/callback`,
          }),
        });

        const data = await res.json();
        if (!res.ok || !data.id) {
          throw new Error(data.error || "카카오 정보 조회 실패");
        }

        const users = JSON.parse(localStorage.getItem("users")) || [];
        const existingUser = users.find((u) => u.id === data.id);

        if (existingUser) {
          alert(`${existingUser.nickname || data.name}님, 다시 오신 걸 환영합니다!`);
          if (typeof setIsLoggedIn === "function") setIsLoggedIn(true);
          localStorage.setItem("isLoggedIn", "true");
          localStorage.setItem("currentUser", existingUser.id);
          navigate("/", { replace: true });
          return;
        }

        alert("처음 오셨네요! 추가 정보(성별, 거주지역)를 입력해 주세요.");
        navigate("/signup", {
          replace: true,
          state: {
            socialUser: {
              provider: "kakao",
              id: data.id,
              email: data.email || "",
              name: data.name || "카카오 사용자",
              picture: data.picture || "",
            },
            from: state.from || "/login",
          },
        });
      } catch (err) {
        console.error(err);
        alert(err.message || "카카오 로그인 처리 중 오류가 발생했습니다.");
        navigate("/login", { replace: true });
      }
    };

    run();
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