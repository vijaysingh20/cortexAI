import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import {
    createConversationApi,
    getConversationsApi,
    getMessagesApi,
    renameConversationApi,
    deleteConversationApi,
    setPinnedApi,
    callAgentApi,
} from "../../features/chatApi";

const errText = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "Something went wrong";

export const loadConversations = createAsyncThunk(
    "chat/loadConversations",
    async (_, { rejectWithValue }) => {
        try {
            const { data } = await getConversationsApi();
            return data;
        } catch (error) {
            return rejectWithValue(errText(error));
        }
    }
);

export const startConversation = createAsyncThunk(
    "chat/startConversation",
    async (_, { rejectWithValue }) => {
        try {
            const { data } = await createConversationApi();
            return data;
        } catch (error) {
            return rejectWithValue(errText(error));
        }
    }
);

export const selectConversation = createAsyncThunk(
    "chat/selectConversation",
    async (conversationId, { rejectWithValue }) => {
        try {
            const { data } = await getMessagesApi(conversationId);
            return { conversationId, messages: data };
        } catch (error) {
            return rejectWithValue(errText(error));
        }
    }
);

export const updateConversationTitle = createAsyncThunk(
    "chat/updateConversationTitle",
    async ({ conversationId, title }, { rejectWithValue }) => {
        try {
            const { data } = await renameConversationApi(conversationId, title);
            return { conversationId, title: data?.title ?? title };
        } catch (error) {
            return rejectWithValue(errText(error));
        }
    }
);

export const deleteConversation = createAsyncThunk(
    "chat/deleteConversation",
    async (conversationId, { rejectWithValue }) => {
        try {
            await deleteConversationApi(conversationId);
            return conversationId;
        } catch (error) {
            return rejectWithValue(errText(error));
        }
    }
);

export const togglePin = createAsyncThunk(
    "chat/togglePin",
    async ({ conversationId, pinned }, { rejectWithValue }) => {
        try {
            await setPinnedApi(conversationId, pinned);
            return { conversationId, pinned };
        } catch (error) {
            return rejectWithValue(errText(error));
        }
    }
);

export const sendPrompt = createAsyncThunk(
    "chat/sendPrompt",
    async (prompt, { getState, dispatch, rejectWithValue }) => {
        try {
            let { activeId, conversations, selectedAgent } = getState().chat;

            if (!activeId) {
                const created = await dispatch(startConversation()).unwrap();
                activeId = created._id;
            }

            const conversation = conversations.find((c) => c._id === activeId);
            const isFirstPrompt =
                !conversation || conversation.title === "New Conversation";

            dispatch(
                appendMessage({
                    _id: `local-${Date.now()}`,
                    role: "user",
                    content: prompt,
                    createdAt: new Date().toISOString(),
                })
            );

            const { data } = await callAgentApi(prompt, activeId, selectedAgent);

            if (isFirstPrompt) {
                const title =
                    prompt.trim().slice(0, 48) + (prompt.trim().length > 48 ? "…" : "");
                dispatch(renameConversation({ conversationId: activeId, title }));
                renameConversationApi(activeId, title).catch(() => {});
            }

            return {
                _id: `local-${Date.now()}-ai`,
                role: "assistant",
                content: data.response ?? "",
                agentUsed: data.agentUsed,
                createdAt: new Date().toISOString(),
            };
        } catch (error) {
            return rejectWithValue(errText(error));
        }
    }
);

const chatSlice = createSlice({
    name: "chat",
    initialState: {
        conversations: [],
        activeId: null,
        messages: [],
        loadingConversations: false,
        loadingMessages: false,
        sending: false,
        error: null,
        artifact: null,
        selectedAgent: null, // null = let the router decide
    },
    reducers: {
        setSelectedAgent: (state, action) => {
            state.selectedAgent = action.payload;
        },
        appendMessage: (state, action) => {
            state.messages.push(action.payload);
        },
        renameConversation: (state, action) => {
            const { conversationId, title } = action.payload;
            const conversation = state.conversations.find(
                (c) => c._id === conversationId
            );
            if (conversation) conversation.title = title;
        },
        openArtifact: (state, action) => {
            state.artifact = action.payload;
        },
        closeArtifact: (state) => {
            state.artifact = null;
        },
        clearError: (state) => {
            state.error = null;
        },
        resetChat: () => ({
            conversations: [],
            activeId: null,
            messages: [],
            loadingConversations: false,
            loadingMessages: false,
            sending: false,
            error: null,
            artifact: null,
            selectedAgent: null,
        }),
    },
    extraReducers: (builder) => {
        builder
            .addCase(loadConversations.pending, (state) => {
                state.loadingConversations = true;
            })
            .addCase(loadConversations.fulfilled, (state, action) => {
                state.loadingConversations = false;
                state.conversations = action.payload;
            })
            .addCase(loadConversations.rejected, (state, action) => {
                state.loadingConversations = false;
                state.error = action.payload;
            })

            .addCase(startConversation.fulfilled, (state, action) => {
                state.conversations.unshift(action.payload);
                state.activeId = action.payload._id;
                state.messages = [];
                state.artifact = null;
            })
            .addCase(startConversation.rejected, (state, action) => {
                state.error = action.payload;
            })

            .addCase(selectConversation.pending, (state, action) => {
                state.loadingMessages = true;
                state.activeId = action.meta.arg;
                state.messages = [];
                state.artifact = null;
            })
            .addCase(selectConversation.fulfilled, (state, action) => {
                state.loadingMessages = false;
                state.messages = action.payload.messages;
            })
            .addCase(selectConversation.rejected, (state, action) => {
                state.loadingMessages = false;
                state.error = action.payload;
            })

            .addCase(updateConversationTitle.fulfilled, (state, action) => {
                const conversation = state.conversations.find(
                    (c) => c._id === action.payload.conversationId
                );
                if (conversation) conversation.title = action.payload.title;
            })
            .addCase(updateConversationTitle.rejected, (state, action) => {
                state.error = action.payload;
            })

            .addCase(deleteConversation.fulfilled, (state, action) => {
                const deletedId = action.payload;
                state.conversations = state.conversations.filter(
                    (c) => c._id !== deletedId
                );
                // Deleting the open thread drops you back to a blank screen.
                if (state.activeId === deletedId) {
                    state.activeId = null;
                    state.messages = [];
                    state.artifact = null;
                }
            })
            .addCase(deleteConversation.rejected, (state, action) => {
                state.error = action.payload;
            })

            .addCase(togglePin.fulfilled, (state, action) => {
                const conversation = state.conversations.find(
                    (c) => c._id === action.payload.conversationId
                );
                if (conversation) conversation.pinned = action.payload.pinned;
            })
            .addCase(togglePin.rejected, (state, action) => {
                state.error = action.payload;
            })

            .addCase(sendPrompt.pending, (state) => {
                state.sending = true;
                state.error = null;
            })
            .addCase(sendPrompt.fulfilled, (state, action) => {
                state.sending = false;
                state.messages.push(action.payload);
            })
            .addCase(sendPrompt.rejected, (state, action) => {
                state.sending = false;
                state.error = action.payload;
            });
    },
});

export const {
    setSelectedAgent,
    appendMessage,
    renameConversation,
    openArtifact,
    closeArtifact,
    clearError,
    resetChat,
} = chatSlice.actions;

export default chatSlice.reducer;
