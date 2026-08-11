import { Annotation } from "@langchain/langgraph";

export const agentState = Annotation.Root({
    prompt: Annotation(),
    aiResponse: Annotation(),
    agentUsed: Annotation(),
    conversationId: Annotation(),
    messages: Annotation({ reducer: (_prev, next) => next, default: () => []}),
    summary: Annotation({ reducer: (_prev, next) => next, default: () => "" })
})