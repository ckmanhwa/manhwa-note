import { DeepReport } from "../types";

export const generateDeepReport = async (mangaTitle: string): Promise<DeepReport> => {
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mangaTitle }),
  });

  if (!response.ok) {
    let message = 'Gemini API request failed.';
    try {
      const payload = await response.json();
      if (payload?.error) message = payload.error;
    } catch {
      // keep default message
    }
    throw new Error(message);
  }

  return response.json();
};
