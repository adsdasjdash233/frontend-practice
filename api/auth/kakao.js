export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  const { code, redirectUri } = req.body || {};
  if (!code || !redirectUri) {
    return res.status(400).json({ error: "code와 redirectUri가 필요합니다." });
  }

  const restApiKey = process.env.KAKAO_REST_API_KEY;
  const clientSecret = process.env.KAKAO_CLIENT_SECRET;

  if (!restApiKey) {
    return res.status(500).json({ error: "KAKAO_REST_API_KEY 환경변수가 없습니다." });
  }

  try {
    const params = new URLSearchParams({
      grant_type: "authorization_code",
      client_id: restApiKey,
      redirect_uri: redirectUri,
      code,
    });
    if (clientSecret) {
      params.append("client_secret", clientSecret);
    }

    const tokenRes = await fetch("https://kauth.kakao.com/oauth/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
      body: params.toString(),
    });

    const tokenData = await tokenRes.json();
    if (!tokenRes.ok || !tokenData.access_token) {
      return res.status(400).json({ error: "토큰 발급 실패", detail: tokenData });
    }

    const userRes = await fetch("https://kapi.kakao.com/v2/user/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
    });

    const userData = await userRes.json();
    if (!userRes.ok) {
      return res.status(400).json({ error: "사용자 정보 조회 실패", detail: userData });
    }

    const profile = userData.kakao_account?.profile || {};
    return res.status(200).json({
      id: `kakao_${userData.id}`,
      email: userData.kakao_account?.email || "",
      name: profile.nickname || "카카오 사용자",
      picture: profile.profile_image_url || "",
    });
  } catch (err) {
    return res.status(500).json({ error: "서버 오류", detail: String(err) });
  }
}