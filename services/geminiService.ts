import { GoogleGenAI } from "@google/genai";
import { Card, Player } from "../types";

const SYSTEM_INSTRUCTION = `You are an expert UNO player. 
Analyze the current game state and provide the best move for the player.
Keep the advice short, strategic, and fun. Max 2 sentences.
If no move is possible, advise to draw.
Explain WHY the move is good (e.g., "Save the Wild", "Change color to Blue because you have many Blues").`;

export const getGeminiHint = async (
  hand: Card[],
  topCard: Card,
  currentColor: string,
  opponents: Player[]
): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing. Cannot get hint.";

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    // Formatting hand for the prompt
    const handDescription = hand.map(c => 
      c.color === 'black' ? c.value : `${c.color} ${c.value}`
    ).join(', ');

    const opponentInfo = opponents.map(p => `${p.name} has ${p.hand.length} cards`).join(', ');

    const prompt = `
    My Hand: [${handDescription}]
    Top Card on Pile: ${topCard.color === 'black' ? topCard.value : `${topCard.color} ${topCard.value}`}
    Current Active Color: ${currentColor}
    Opponents: ${opponentInfo}
    
    What should I play?
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
      }
    });

    return response.text || "Play your best card!";
  } catch (error) {
    console.error("Gemini Hint Error:", error);
    return "Trust your gut! (AI unavailable)";
  }
};