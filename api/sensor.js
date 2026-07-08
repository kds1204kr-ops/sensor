// Vercel Serverless Function
// Supabase API 키 노출 없이 데이터를 안전하게 가공하여 클라이언트에 제공합니다.

export default async function handler(req, res) {
  // Vercel 환경 변수에서 로드 (로컬 구동 시 .env 파일 참조)
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return res.status(500).json({ 
      error: "서버 환경변수(SUPABASE_URL, SUPABASE_KEY)가 구성되지 않았습니다." 
    });
  }

  // 최신 30개 센서 로그 데이터를 시간 내림차순으로 쿼리
  const url = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/sensor_logs2?limit=30&order=created_at.desc`;
  
  const headers = {
    "apikey": supabaseKey,
    "Authorization": `Bearer ${supabaseKey}`,
    "Content-Type": "application/json"
  };

  try {
    const response = await fetch(url, { headers });
    if (!response.ok) {
      throw new Error(`Supabase API 오류 (HTTP ${response.status})`);
    }
    const data = await response.json();
    
    // CORS 헤더 설정 (누구나 접근할 수 있도록 허용)
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }

    return res.status(200).json(data);
  } catch (error) {
    console.error("API Error:", error);
    return res.status(500).json({ error: error.message });
  }
}
