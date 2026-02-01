import { GoogleGenAI } from "@google/genai";

export const generateImageCaption = async (
  base64Image: string, 
  mimeType: string = "image/png",
  triggerWord: string = "subject"
): Promise<string> => {
  if (!process.env.API_KEY) {
    console.error("API Key not found. Please set process.env.API_KEY.");
    throw new Error("API Key not found");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const systemInstruction = `Your task is to generate natural language captions for a LoRA dataset. For every image:

Identify the subject as ${triggerWord}.

Focus on the 'Narrative Context': Describe the environment, the weather, the lighting, and the specific action taking place in a fluid, descriptive paragraph.

Isolate the 'Transient' details: Describe the camera's perspective (e.g., 'shot from a high angle') and any clothing or props that are NOT part of the character’s permanent design.

Omit 'Static' traits: Do NOT mention permanent Facial Features.

Tone: Keep the descriptions professional and objective, like high-quality image alt-text. Avoid flowery metaphors`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image,
            },
          },
          {
            text: "Generate a caption for this image.",
          },
        ],
      },
      config: {
        systemInstruction: systemInstruction,
      },
    });

    return response.text || "";
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};