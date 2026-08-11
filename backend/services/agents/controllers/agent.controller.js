import axios from "axios";
import { graph } from "../graph/graph.js";
import { AGENTS } from "../graph/router.js";

export const callAgent = async (req, res) => {
    try {
        const { prompt, conversationId, agent } = req.body;

        // Anything unrecognised falls through to automatic routing.
        const forcedAgent = AGENTS.includes(agent) ? agent : undefined;
        console.log("Calling agent with prompt:", prompt, "and conversationId:", conversationId);

        const result = await graph.invoke({
            prompt,
            conversationId,
            agentUsed: forcedAgent
        });

        const response = result.aiResponse;

        await axios.post(`${process.env.CHAT_SERVICE_URL}/save-message`, {
            conversationId,
            role: "user",
            content: prompt
        })

        await axios.post(`${process.env.CHAT_SERVICE_URL}/save-message`, {
            conversationId,
            role: "assistant",
            content: response
        })

        return res.status(200).json({ response, agentUsed: result.agentUsed });
    } catch (error) {
        console.error("Error in callAgent:", error.message);
        return res.status(500).json({ error: "An error occurred while processing the request." });
    }
}