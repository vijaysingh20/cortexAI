import api from "../utils/axios";

export const createConversationApi = () => api.post("/api/chat/create-conversation");

export const getConversationsApi = () => api.get("/api/chat/get-conversations");

export const deleteConversationApi = (conversationId) =>
    api.delete(`/api/chat/delete-conversation/${conversationId}`);

export const getMessagesApi = (conversationId) =>
    api.get(`/api/chat/get-messages/${conversationId}`);

export const renameConversationApi = (conversationId, title) =>
    api.put(`/api/chat/update-conversation/${conversationId}`, { title });

// Shares the update endpoint with rename — the controller applies only the
// fields present in the body.
export const setPinnedApi = (conversationId, pinned) =>
    api.put(`/api/chat/update-conversation/${conversationId}`, { pinned });

// `agent` forces a specific agent; omitting it lets the router classify.
export const callAgentApi = (prompt, conversationId, agent) =>
    api.post("/api/agents/call-agent", {
        prompt,
        conversationId,
        ...(agent ? { agent } : {}),
    });

export const logoutApi = () => api.post("/api/auth/logout");
