import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    FiSend,
    FiMenu,
    FiAlertCircle,
    FiX,
    FiMessageSquare,
    FiSearch,
    FiCode,
    FiImage,
    FiFileText,
} from "react-icons/fi";
import { LuPresentation } from "react-icons/lu";
import { HiOutlineSparkles } from "react-icons/hi2";
import { sendPrompt, clearError, setSelectedAgent } from "../redux/chatSlice";
import Markdown from "./Markdown";

const SUGGESTIONS = [
    { label: "Explain how JWT refresh tokens work", agent: "chat" },
    { label: "Write a debounce function in JavaScript", agent: "coding" },
    { label: "What changed in Node.js 24?", agent: "search" },
];

const AGENT_STYLES = {
    auto: "bg-violet-500/15 text-violet-300 border-violet-500/25",
    chat: "bg-indigo-500/15 text-indigo-300 border-indigo-500/25",
    search: "bg-sky-500/15 text-sky-300 border-sky-500/25",
    coding: "bg-emerald-500/15 text-emerald-300 border-emerald-500/25",
    image: "bg-pink-500/15 text-pink-300 border-pink-500/25",
    pdf: "bg-amber-500/15 text-amber-300 border-amber-500/25",
    ppt: "bg-orange-500/15 text-orange-300 border-orange-500/25",
};

// `id: null` means no override — the backend router classifies the prompt.
const AGENT_OPTIONS = [
    { id: null, label: "Auto", Icon: HiOutlineSparkles },
    { id: "chat", label: "Chat", Icon: FiMessageSquare },
    { id: "search", label: "Search", Icon: FiSearch },
    { id: "coding", label: "Code", Icon: FiCode },
    { id: "image", label: "Image", Icon: FiImage },
    { id: "pdf", label: "PDF", Icon: FiFileText },
    { id: "ppt", label: "Slides", Icon: LuPresentation },
];

function AgentBadge({ agent }) {
    if (!agent) return null;
    return (
        <span
            className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-medium border ${
                AGENT_STYLES[agent] || AGENT_STYLES.chat
            }`}
        >
            {agent}
        </span>
    );
}

const iconButton =
    "p-1.5 rounded-lg text-slate-500 hover:text-slate-100 hover:bg-white/[0.06] transition-colors cursor-pointer";

function ChatArea({ onOpenSidebar }) {
    const dispatch = useDispatch();
    const { userData } = useSelector((state) => state.user);
    const {
        messages,
        sending,
        loadingMessages,
        error,
        conversations,
        activeId,
        selectedAgent,
    } = useSelector((state) => state.chat);

    const [draft, setDraft] = useState("");
    const bottomRef = useRef(null);
    const textareaRef = useRef(null);

    const activeConversation = conversations.find((c) => c._id === activeId);

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, sending]);

    const submit = (text) => {
        const prompt = (text ?? draft).trim();
        if (!prompt || sending || !userData) return;
        setDraft("");
        if (textareaRef.current) textareaRef.current.style.height = "auto";
        dispatch(sendPrompt(prompt));
    };

    const onKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            submit();
        }
    };

    const autoGrow = (e) => {
        setDraft(e.target.value);
        e.target.style.height = "auto";
        e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
    };

    const isEmpty = messages.length === 0 && !loadingMessages;

    return (
        <div className="flex-1 flex flex-col min-w-0 h-screen">
            <header className="h-14 shrink-0 flex items-center gap-3 px-4 border-b border-white/[0.06]">
                <button
                    onClick={onOpenSidebar}
                    title="Open sidebar"
                    className={`lg:hidden ${iconButton}`}
                >
                    <FiMenu size={18} />
                </button>

                <h1 className="text-[14px] font-medium text-slate-300 truncate">
                    {activeConversation?.title || "New chat"}
                </h1>
            </header>

            {error && (
                <div className="mx-4 mt-3 flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-300">
                    <FiAlertCircle size={15} className="mt-0.5 shrink-0" />
                    <p className="flex-1 text-[13px] leading-relaxed">{error}</p>
                    <button
                        onClick={() => dispatch(clearError())}
                        className="p-0.5 hover:text-red-100 cursor-pointer"
                    >
                        <FiX size={14} />
                    </button>
                </div>
            )}

            <div className="flex-1 overflow-y-auto">
                <div className="max-w-3xl mx-auto px-4 py-6">
                    {loadingMessages && (
                        <div className="space-y-4">
                            {[...Array(3)].map((_, i) => (
                                <div
                                    key={i}
                                    className="h-16 rounded-xl bg-white/[0.03] animate-pulse"
                                />
                            ))}
                        </div>
                    )}

                    {isEmpty && (
                        <div className="flex flex-col items-center justify-center text-center pt-16">
                            <div className="w-12 h-12 rounded-2xl bg-linear-to-br from-indigo-500 to-violet-700 grid place-items-center shadow-lg shadow-indigo-500/25 mb-5">
                                <HiOutlineSparkles size={24} className="text-white" />
                            </div>
                            <h2 className="text-[22px] font-semibold tracking-tight text-slate-100">
                                How can I help
                                {userData?.name ? `, ${userData.name.split(" ")[0]}` : ""}?
                            </h2>
                            <p className="mt-2 text-[13.5px] text-slate-500 max-w-md leading-relaxed">
                                Ask anything — CortexAI routes your prompt to the right
                                specialist agent automatically.
                            </p>

                            <div className="mt-7 grid gap-2 w-full max-w-md">
                                {SUGGESTIONS.map((suggestion) => (
                                    <button
                                        key={suggestion.label}
                                        onClick={() => submit(suggestion.label)}
                                        className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl text-left text-[13.5px]
                                        text-slate-300 bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07]
                                        hover:border-white/[0.12] transition-colors cursor-pointer"
                                    >
                                        <span>{suggestion.label}</span>
                                        <AgentBadge agent={suggestion.agent} />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="space-y-6">
                        {messages.map((message) =>
                            message.role === "user" ? (
                                <div key={message._id} className="flex justify-end">
                                    <div className="max-w-[80%] px-4 py-2.5 rounded-2xl rounded-br-md bg-indigo-500/15 border border-indigo-500/20 text-[14.5px] leading-relaxed text-slate-200 whitespace-pre-wrap">
                                        {message.content}
                                    </div>
                                </div>
                            ) : (
                                <div key={message._id} className="flex gap-3">
                                    <div className="w-7 h-7 shrink-0 rounded-lg bg-linear-to-br from-indigo-500 to-violet-700 grid place-items-center mt-0.5">
                                        <HiOutlineSparkles size={14} className="text-white" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        {message.agentUsed && (
                                            <div className="mb-1.5">
                                                <AgentBadge agent={message.agentUsed} />
                                            </div>
                                        )}
                                        {message.content ? (
                                            <Markdown content={message.content} />
                                        ) : (
                                            <p className="text-[13.5px] italic text-slate-500">
                                                This agent returned nothing — it is still a stub in
                                                the backend.
                                            </p>
                                        )}
                                    </div>
                                </div>
                            )
                        )}

                        {sending && (
                            <div className="flex gap-3">
                                <div className="w-7 h-7 shrink-0 rounded-lg bg-linear-to-br from-indigo-500 to-violet-700 grid place-items-center mt-0.5">
                                    <HiOutlineSparkles size={14} className="text-white" />
                                </div>
                                <div className="flex items-center gap-1.5 h-7">
                                    {[0, 150, 300].map((delay) => (
                                        <span
                                            key={delay}
                                            className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce"
                                            style={{ animationDelay: `${delay}ms` }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div ref={bottomRef} />
                </div>
            </div>

            <div className="shrink-0 px-4 pb-5 pt-2">
                <div className="max-w-3xl mx-auto">
                    <div className="rounded-2xl bg-[#13151c] border border-white/[0.08] focus-within:border-indigo-500/40 transition-colors">
                        <div className="flex items-end gap-2 p-2">
                            <textarea
                                ref={textareaRef}
                                rows={1}
                                value={draft}
                                onChange={autoGrow}
                                onKeyDown={onKeyDown}
                                disabled={!userData}
                                placeholder="Message CortexAI…"
                                className="flex-1 resize-none bg-transparent px-2.5 py-2 text-[14.5px] text-slate-200
                                placeholder:text-slate-600 outline-none max-h-[200px]"
                            />
                            <button
                                onClick={() => submit()}
                                disabled={!draft.trim() || sending}
                                className="p-2.5 rounded-xl bg-linear-to-br from-indigo-500 to-violet-700 text-white
                                shadow-lg shadow-indigo-500/20 disabled:opacity-30 disabled:shadow-none
                                enabled:hover:from-indigo-400 enabled:hover:to-violet-600 transition-all
                                enabled:cursor-pointer disabled:cursor-not-allowed"
                            >
                                <FiSend size={15} />
                            </button>
                        </div>

                        <div className="flex items-center gap-1 px-2 pb-2 overflow-x-auto">
                            {AGENT_OPTIONS.map(({ id, label, Icon }) => {
                                const picked = selectedAgent === id;
                                return (
                                    <button
                                        key={label}
                                        onClick={() => dispatch(setSelectedAgent(id))}
                                        title={
                                            id
                                                ? `Send straight to the ${label} agent`
                                                : "Let the router pick the agent"
                                        }
                                        className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg
                                        text-[12px] font-medium border transition-colors cursor-pointer ${
                                            picked
                                                ? AGENT_STYLES[id ?? "auto"]
                                                : "border-transparent text-slate-500 hover:text-slate-300 hover:bg-white/[0.05]"
                                        }`}
                                    >
                                        <Icon size={13} />
                                        {label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <p className="mt-2 text-center text-[11.5px] text-slate-600">
                        Enter to send · Shift + Enter for a new line
                        {selectedAgent && ` · forcing the ${selectedAgent} agent`}
                    </p>
                </div>
            </div>
        </div>
    );
}

export default ChatArea;
