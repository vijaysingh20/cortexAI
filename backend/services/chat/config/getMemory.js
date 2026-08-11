import redis from "../../../shared/redis/redis.js";

const TTL_SECONDS = 60 * 60 * 24;

const memoryKey = (conversationId) => `messages:${conversationId}`;

export const getMemory = async (conversationId) => {
    try {
        const cached = await redis.lrange(memoryKey(conversationId), 0, -1);
        if (!cached.length) return null;

        return cached.map((message) => JSON.parse(message));
    } catch (error) {
        console.error("Memory read failed:", error.message);
        return null;
    }
};

export const setMemory = async (conversationId, messages) => {
    if (!messages?.length) return;

    try {
        const key = memoryKey(conversationId);
        await redis
            .multi()
            .del(key)
            .rpush(key, ...messages.map((message) => JSON.stringify(message)))
            .expire(key, TTL_SECONDS)
            .exec();
    } catch (error) {
        console.error("Memory write failed:", error.message);
    }
};

export const appendMemory = async (conversationId, message) => {
    try {
        const key = memoryKey(conversationId);
        const length = await redis.rpushx(key, JSON.stringify(message));
        if (length > 0) await redis.expire(key, TTL_SECONDS);
    } catch (error) {
        console.error("Memory append failed:", error.message);
    }
};

export const clearMemory = async (conversationId) => {
    try {
        await redis.del(memoryKey(conversationId));
    } catch (error) {
        console.error("Memory clear failed:", error.message);
    }
};
