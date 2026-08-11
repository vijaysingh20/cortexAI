import mongoose from "mongoose";

const conversationMemorySchema = new mongoose.Schema({
    conversationId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Conversation",
        required: true,
        unique: true
    },
    summary: {
        type: String,
        default: ""
    },
    summarizedThrough: {
        type: Date,
        default: null
    }
}, {timestamps: true});

conversationMemorySchema.index({ conversationId: 1 }, { unique: true });

const ConversationMemory = mongoose.model("ConversationMemory", conversationMemorySchema);
export default ConversationMemory;