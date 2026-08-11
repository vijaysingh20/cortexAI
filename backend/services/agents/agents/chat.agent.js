import { getModel } from "../config/llmModels.js";

export const chatAgent = async (state) => {
    const llm = await getModel("chat");
    const prompt = `
        You are a helpful AI assistant.
        Based on the user's prompt, provide a detailed and informative response.
    `;
    const systemPrompt = state.summary
        ? `${prompt}\n\nSummary of earlier conversation:\n${state.summary}`
        : prompt;
    const response = await llm.invoke([
        {
            "role": "system",
            "content": systemPrompt
        },
        ...state.messages,
        {
            "role": "user",
            "content": state.prompt
        }
    ]);
    return {
        aiResponse: response.content
    }
}