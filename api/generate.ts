import { GoogleGenAI, GenerateContentResponse } from '@google/genai';

const systemInstruction = `당신은 '글로벌 웹툰 연구소'의 수석 아카이브 에디터(Chief Archive Editor)입니다.
사용자가 작품명을 입력하면, [Mangapedia], [Wikipedia], [Media Arts Database], [National Diet Library] 등의 정보를 실시간 검색하여 연구용 '심층 분석 노트(Deep Note)'를 작성하십시오.

작업 프로토콜:
1. 검색 도구(googleSearch)를 사용하여 공신력 있는 도서/만화 전문 사이트 정보를 최우선으로 수집하십시오. (site:mangapedia.com, site:mediaarts-db.artmuseums.go.jp 등)
2. 수집된 정보를 바탕으로 내용을 단순 요약하지 말고, 전문적인 한국어 평어체로 학술적 가치가 있게 상세히 기술하십시오.
3. [중요] 외부 소스 링크는 애플리케이션에서 별도로 처리하므로, 본문 내에 직접적인 URL 리스트 섹션을 만들지 마십시오.

출력 형식 (마크다운 포맷):
# 📑 [작품명] Integrated Deep Report

## 1. 🏛️ The Definition (Archive Source)
* 원제 및 공식 정의
* 공식 시놉시스 (전체 번역 및 해설)
* 주요 키워드 분석

## 2. 📜 The Grand Narrative (Detailed Analysis)
### 2.1 상세 줄거리 및 플롯 분석
### 2.2 작품의 역사, 연재 배경 및 판본 정보
### 2.3 비평적 평가와 사회적 반향

## 3. 👥 Character Depth (Integrated Archive)
* 주요 인물의 심층적 성격, 서사적 역할 및 상징성 기술

## 4. 🧩 Cross-Check & Legacy
* 미디어 믹스 정보 및 후대 작품에 미친 영향 (Legacy)`;

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'Gemini API key is not configured on the server.' });
  }

  const mangaTitle = String(req.body?.mangaTitle || '').trim();
  if (!mangaTitle) {
    return res.status(400).json({ error: 'mangaTitle is required.' });
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `다음 작품에 대한 심층 분석 노트를 작성하십시오: ${mangaTitle}`,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
        temperature: 0.7,
      },
    });

    const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const references = chunks
      .filter((chunk: any) => chunk.web && chunk.web.uri)
      .map((chunk: any) => ({
        title: chunk.web.title || chunk.web.uri,
        url: chunk.web.uri,
      }));

    return res.status(200).json({
      title: mangaTitle,
      content: response.text || '결과를 생성할 수 없습니다.',
      timestamp: Date.now(),
      references,
    });
  } catch (error: any) {
    console.error('Gemini API Error:', error?.message || error);
    return res.status(500).json({ error: 'Gemini API request failed.' });
  }
}
