import axios from "axios";

export const loadMemory = async (state) => {
    try {
        if(!state.conversationId) {
            console.error("No conversationId provided in state.");
            return { messages: [] };
        }
        const messages = await axios.get(`${process.env.CHAT_SERVICE_URL}/get-messages/${state.conversationId}`);
        if(!messages.data || messages.data.length === 0) {
            return { messages: [] };
        }
        console.log(`Loaded ${messages.data.length} messages for conversationId:`, state.conversationId);

        let filteredMessages = messages.data.filter((message) => {
            return message.role !== "system" && !!(message.content?.trim());
        })
        filteredMessages = filteredMessages.map((message) => {
            return {
                role: message.role,
                content: message.content
            };
        });
        filteredMessages = filteredMessages.slice(-20);
        return { messages: filteredMessages };
    } catch (error) {
        console.error("Error loading memory:", error.message);
        return { messages: [] };
    }
}