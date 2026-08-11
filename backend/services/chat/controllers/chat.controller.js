import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import ConversationMemory from "../models/conversation-memory.model.js";
import { getMemory, setMemory, appendMemory, clearMemory } from "../config/getMemory.js";

export const createConversation = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        console.log("User ID from headers:", userId);

        const conversation = await Conversation.create({
            userId: userId
        });
        return res.status(201).json(conversation);
    } catch (error) {
        console.error("Error creating conversation:", error);
        return res.status(500).json({ error: error.message });
    }
}

export const getConversations = async (req, res) => {
    try {
        const userId = req.headers["x-user-id"];
        console.log("User ID from headers:", userId);

        const conversations = await Conversation.find({ userId: userId }).sort({ pinned: -1, updatedAt: -1 });
        return res.status(200).json(conversations);
    } catch (error) {
        console.error("Error fetching conversations:", error);
        return res.status(500).json({ error: error.message });
    }
}

export const updateConversation = async (req, res) => {
    try {
        const { title, pinned } = req.body;


        const updates = {};
        if (title !== undefined) updates.title = title;
        if (pinned !== undefined) updates.pinned = pinned;

        const updatedConversation = await Conversation.findOneAndUpdate(
            { _id: req.params.conversationId, userId: req.headers["x-user-id"] },
            updates,
            { new: true }
        );
        if (!updatedConversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        return res.status(200).json(updatedConversation);
    } catch (error) {
        console.error("Error updating conversation:", error);
        return res.status(500).json({ error: error.message });
    }
}

export const deleteConversation = async (req, res) => {
    try {
        const deletedConversation = await Conversation.findOneAndDelete({ _id: req.params.conversationId, userId: req.headers["x-user-id"] });
        if (!deletedConversation) {
            return res.status(404).json({ error: "Conversation not found" });
        }
        await Message.deleteMany({ conversationId: req.params.conversationId });
        await clearMemory(req.params.conversationId);

        return res.status(200).json({ message: "Conversation and associated messages deleted successfully" });
    } catch (error) {
        console.error("Error deleting conversation:", error);
        return res.status(500).json({ error: error.message });
    }
}

export const saveMessage = async (req, res) => {
    console.log("Saving message with body:", req.body);
    try {
        const { conversationId, content, role } = req.body;

        const message = await Message.create({
            conversationId,
            role,
            content
        });
        await appendMemory(conversationId, message.toObject());

        return res.status(201).json(message);
    } catch (error) {
        console.error("Error saving message:", error);
        return res.status(500).json({ error: error.message });
    }
}

export const getMessages = async (req, res) => {
    const { conversationId } = req.params;
    console.log("Fetching messages for conversationId:", conversationId);
    try {
        const messages = await Message.find({ conversationId }).sort({ createdAt: 1 }).lean();

        console.log(`Fetched ${messages.length} messages for conversationId:`, conversationId);
        return res.status(200).json(messages);
    } catch (error) {
        console.error("Error fetching messages:", error);
        return res.status(500).json({ error: error.message });
    }
}

export const getConversationMemory = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const memory = await ConversationMemory.findOne({ conversationId });
        const summary = memory?.summary || "";

        const cached = await getMemory(conversationId);
        if (cached) {
            return res.status(200).json({ summary, messages: cached });
        }

        const filter = { conversationId };
        if (memory?.summarizedThrough) {
            filter.createdAt = { $gt: memory.summarizedThrough };
        }

        const tailMessages = await Message.find(filter).sort({ createdAt: 1 }).lean();
        await setMemory(conversationId, tailMessages);

        return res.status(200).json({ summary, messages: tailMessages });
    } catch (error) {
        console.error("Error fetching memory:", error);
        return res.status(500).json({ error: error.message });
    }
}

export const updateConversationMemory = async (req, res) => {
    try {
        const memory = await ConversationMemory.findOneAndUpdate(
            {conversationId: req.params.conversationId},
            {summary: req.body.summary, summarizedThrough: req.body.summarizedThrough},
            {new: true, upsert: true}
        );

        await clearMemory(req.params.conversationId);

        return res.status(200).json(memory);
    } catch (error) {
        console.error("Error updating memory:", error);
        return res.status(500).json({ error: error.message });
    }
}