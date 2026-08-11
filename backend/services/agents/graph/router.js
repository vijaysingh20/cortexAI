import { getModel } from "../config/llmModels.js";

export const AGENTS = ["chat", "search", "coding", "image", "pdf", "ppt"];

export const router = async (state) => {
    if (AGENTS.includes(state.agentUsed)) {
        console.log("Router bypassed, agent forced:", state.agentUsed);
        return state;
    }

    const llm = await getModel("router");

    const prompt = `
        You are an agent router. 
        Based on the user's prompt, you need to determine which agent is best suited to handle the request. The available agents are: chat, search, coding, image, pdf, ppt. 
        
        Rules:
        1. If the prompt is a general question or conversation, route to the chat agent.
        2. If the prompt is a request for information, research, recent events or news, route to the search agent.
        3. If the prompt is related to programming or coding, route to the coding agent.
        4. If the prompt is about generating or manipulating images, route to the image agent.
        5. If the prompt is about processing or extracting information from PDF files, route to the pdf agent.
        6. If the prompt is about creating or editing PowerPoint presentations, route to the ppt agent.

        Return the agent name as a single word: chat, search, coding, image, pdf, ppt.

        User's prompt: "${state.prompt}"
    `

    const response = await llm.invoke(prompt)
    console.log("Router response:", response.content);
    return {
        ...state,
        agentUsed: response.content.trim().toLowerCase()
    }
}