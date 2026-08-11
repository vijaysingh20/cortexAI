import axios from "axios";
import redis from "../../../shared/redis/redis.js";
import { getModel } from "../config/llmModels.js";

const THRESHOLD = 20;
const KEEP = 6;

const LOCK_TTL_SECONDS = 120;

export const summarize = async (conversationId) => {
    try {
        if (!conversationId) return;

        const { data } = await axios.get(`${process.env.CHAT_SERVICE_URL}/get-memory/${conversationId}`);
        const messages = data?.messages || [];
        if (messages.length < THRESHOLD) return;

        const toCompress = messages.slice(0, -KEEP);
        if (!toCompress.length) return;

        // lock to prevent multiple summarizations running concurrently for the same conversation
        const acquired = await redis.set(
            `memory-lock:${conversationId}`, "1", "EX", LOCK_TTL_SECONDS, "NX"
        );
        if (!acquired) {
            console.log("Summarization already running for conversationId:", conversationId);
            return;
        }

        const transcript = toCompress
            .map((message) => `${message.role}: ${message.content}`)
            .join("\n");

        const llm = await getModel("summarizer");
        const prompt = `
            You are maintaining a running summary of a conversation.

            Extend the existing summary to cover the new messages below. Do not
            start over — keep what the summary already records and fold the new
            material into it.

            Always preserve, even at the cost of brevity:
            - names, identifiers and specific values the user mentioned
            - decisions that were reached
            - preferences the user stated
            - questions that were raised but not yet answered

            Drop pleasantries, restatements and filler. Keep the result under
            200 words. Return only the summary text, with no preamble.

            Existing summary:
            ${data.summary || "(none yet)"}

            New messages:
            ${transcript}
        `;

        const response = await llm.invoke(prompt);
        const summary = response.content.trim();
        if (!summary) return;

        await axios.post(`${process.env.CHAT_SERVICE_URL}/update-memory/${conversationId}`, {
            summary,
            summarizedThrough: toCompress.at(-1).createdAt
        });

        console.log(`Summarized ${toCompress.length} messages for conversationId:`, conversationId);
    } catch (error) {
        console.error("Error summarizing conversation:", error.message);
    }
}
