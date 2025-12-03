import { GoogleGenAI } from "@google/genai";

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment variables");
  }
  return new GoogleGenAI({ apiKey });
};

export interface AiCommandResult {
  action: 'chat' | 'mask';
  text: string;
  box2d?: [number, number, number, number]; // ymin, xmin, ymax, xmax (0-1000 scale)
  scope?: 'page' | 'document';
}

export const processAiCommand = async (base64Image: string, userPrompt: string): Promise<AiCommandResult> => {
  try {
    const ai = getAiClient();
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");

    const systemPrompt = `
      You are an expert AI PDF Editor Assistant.
      The user is viewing a single page of a PDF (rendered as an image).
      
      USER REQUEST: "${userPrompt}"

      YOUR TASK:
      1. ANALYZE the user's intent.
         - If the user wants to REMOVE, HIDE, MASK, REDACT, or DELETE a visual element (like "logo", "watermark", "footer text", "image"):
           -> Set "action": "mask".
           -> LOCATE the element in the image. Be precise.
           -> RETURN "box2d": [ymin, xmin, ymax, xmax] (integers 0-1000).
              (0,0 is top-left, 1000,1000 is bottom-right).
           -> CHECK SCOPE: Does the user say "all pages", "whole document", "all slides", "throughout"?
              -> If YES, set "scope": "document".
              -> If NO, set "scope": "page".
           -> Set "text": A short confirmation (e.g., "I've removed the logo from all pages.").

         - If the user wants to ANALYZE, SUMMARIZE, CHAT, EXPLAIN, or TRANSLATE:
           -> Set "action": "chat".
           -> Set "text": The helpful response.

      2. OUTPUT FORMAT:
      Return ONLY a raw JSON object. Do not use markdown code blocks.
      {
        "action": "mask" | "chat",
        "text": "string",
        "box2d": [ymin, xmin, ymax, xmax], // Required if action is mask
        "scope": "page" | "document"
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: {
        parts: [
          { inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } },
          { text: systemPrompt }
        ]
      },
      config: {
        responseMimeType: 'application/json'
      }
    });

    const resultText = response.text || "{}";
    
    // Robust JSON parsing: strip markdown if present
    const cleanJson = resultText.replace(/```json/g, '').replace(/```/g, '').trim();
    
    try {
        const parsed = JSON.parse(cleanJson);
        // Default scope if missing but mask requested
        if (parsed.action === 'mask' && !parsed.scope) {
            parsed.scope = 'page';
        }
        return parsed;
    } catch (e) {
        console.warn("JSON Parse failed, falling back to chat.", resultText);
        return { action: 'chat', text: resultText };
    }

  } catch (error) {
    console.error("Gemini AI Error:", error);
    return { action: 'chat', text: "Sorry, I encountered an error processing your request. Please try again." };
  }
};

export const rewriteText = async (text: string, instruction: string): Promise<string> => {
  try {
    const ai = getAiClient();
    const prompt = `
      Original Text: "${text}"
      
      Instruction: ${instruction}
      
      Please provide ONLY the rewritten text. Ensure it supports Unicode/Sinhala if the input is in Sinhala.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text?.trim() || text;
  } catch (error) {
    console.error("Gemini Rewrite Error:", error);
    return text; // Fallback to original
  }
};
