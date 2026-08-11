import { getModel } from "../config/llmModels.js";

export const chatAgent = async (state) => {
    const llm = await getModel("chat");
    const prompt = `
        You are a helpful AI assistant.
        Based on the user's prompt, provide a detailed and informative response.
    `;
    const response = await llm.invoke([
        {
            "role": "system",
            "content": prompt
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