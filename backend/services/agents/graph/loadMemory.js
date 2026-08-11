import axios from "axios";

export const loadMemory = async (state) => {
    try {
        if(!state.conversationId) {
            console.log("No conversationId provided in state.");
            return { messages: [], summary: "" };
        }
        const { data } = await axios.get(`${process.env.CHAT_SERVICE_URL}/get-memory/${state.conversationId}`);
        const summary = data?.summary || "";

        if(!data?.messages || data.messages.length === 0) {
            return { messages: [], summary };
        }
        console.log(`Loaded ${data.messages.length} messages for conversationId:`, state.conversationId);

        let filteredMessages = data.messages.filter((message) => {
            return message.role !== "system" && !!(message.content?.trim());
        })
        filteredMessages = filteredMessages.map((message) => {
            return {
                role: message.role,
                content: message.content
            };
        });
        filteredMessages = filteredMessages.slice(-20);
        return { messages: filteredMessages, summary };
    } catch (error) {
        console.error("Error loading memory:", error.message);
        return { messages: [], summary: "" };
    }
}
