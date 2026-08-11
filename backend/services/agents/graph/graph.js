import { StateGraph } from "@langchain/langgraph";
import { agentState } from "./state..js";
import { router } from "./router.js";
import { chatAgent } from "../agents/chat.agent.js";
import { searchAgent } from "../agents/search.agent.js";
import { codingAgent } from "../agents/coding.agent.js";
import { imageAgent } from "../agents/image.agent.js";
import { pdfAgent } from "../agents/pdf.agent.js";
import { pptAgent } from "../agents/ppt.agent.js";
import { loadMemory } from "./loadMemory.js";

const workflow = new StateGraph(agentState);

workflow.addNode("router", router)
workflow.addNode("chat", chatAgent);
workflow.addNode("search", searchAgent);
workflow.addNode("coding", codingAgent);
workflow.addNode("image", imageAgent);
workflow.addNode("pdf", pdfAgent);
workflow.addNode("ppt", pptAgent);
workflow.addNode("memory", loadMemory)

workflow.addEdge("__start__", "memory");
workflow.addEdge("memory", "router");
workflow.addConditionalEdges("router", (state) => {
    switch (state.agentUsed) {
        case "chat":
            return "chat";
        case "search":
            return "search";
        case "coding":
            return "coding";
        case "image":
            return "image";
        case "pdf":
            return "pdf";
        case "ppt":
            return "ppt";
        default:
            return "chat";
    }
}, {
    chat: "chat",
    search: "search",
    coding: "coding",
    image: "image",
    pdf: "pdf",
    ppt: "ppt"
});

workflow.addEdge("search", "chat");
workflow.addEdge("chat", "__end__");
workflow.addEdge("coding", "__end__");
workflow.addEdge("image", "__end__");
workflow.addEdge("pdf", "__end__");
workflow.addEdge("ppt", "__end__");

export const graph = workflow.compile();