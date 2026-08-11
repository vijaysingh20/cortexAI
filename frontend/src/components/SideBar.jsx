import { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
    FiMessageSquare,
    FiLogOut,
    FiX,
    FiMoreHorizontal,
    FiEdit3,
    FiTrash2,
} from "react-icons/fi";
import {
    LuSquarePen,
    LuPanelLeftClose,
    LuPanelLeftOpen,
    LuPin,
    LuPinOff,
} from "react-icons/lu";
import { HiOutlineSparkles } from "react-icons/hi2";
import {
    loadConversations,
    selectConversation,
    startConversation,
    updateConversationTitle,
    deleteConversation,
    togglePin,
    resetChat,
} from "../redux/chatSlice";
import { setUserData } from "../redux/userSlice";
import { logoutApi } from "../../features/chatApi";

const iconButton =
    "p-1.5 rounded-lg text-slate-500 hover:text-slate-100 hover:bg-white/[0.06] transition-colors cursor-pointer";

const MENU_WIDTH = 168;
const MENU_HEIGHT = 124;

const sectionLabel =
    "px-2 py-2 text-[11px] font-medium uppercase tracking-wider text-slate-600";

function Sidebar({ open, onClose, collapsed, onToggleCollapse }) {
    const dispatch = useDispatch();
    const { userData } = useSelector((state) => state.user);
    const { conversations, activeId, loadingConversations } = useSelector(
        (state) => state.chat
    );

    const [menu, setMenu] = useState(null); // { id, top, left }
    const [renamingId, setRenamingId] = useState(null);
    const [draft, setDraft] = useState("");
    const [confirmId, setConfirmId] = useState(null);

    // Suppresses the blur handler when Enter or Escape already resolved the edit.
    const resolvedRef = useRef(false);

    useEffect(() => {
        if (userData) dispatch(loadConversations());
    }, [userData, dispatch]);

    // The menu is fixed-positioned, so any scroll or resize would leave it
    // floating away from its row — close it instead of trying to track.
    useEffect(() => {
        if (!menu) return;

        const close = () => setMenu(null);
        const onKey = (e) => e.key === "Escape" && close();

        window.addEventListener("scroll", close, true);
        window.addEventListener("resize", close);
        document.addEventListener("mousedown", close);
        document.addEventListener("keydown", onKey);

        return () => {
            window.removeEventListener("scroll", close, true);
            window.removeEventListener("resize", close);
            document.removeEventListener("mousedown", close);
            document.removeEventListener("keydown", onKey);
        };
    }, [menu]);

    const handleLogout = async () => {
        try {
            await logoutApi();
        } catch (error) {
            console.error("Logout failed on the server:", error);
        }
        dispatch(setUserData(null));
        dispatch(resetChat());
    };

    const newChat = () => {
        dispatch(startConversation());
        onClose?.();
    };

    const pick = (id) => {
        if (id !== activeId) dispatch(selectConversation(id));
        onClose?.();
    };

    // Anchored to the button's rect, flipped upward when it would run off screen.
    const openMenu = (event, id) => {
        event.stopPropagation();
        const rect = event.currentTarget.getBoundingClientRect();
        const flip = rect.bottom + 6 + MENU_HEIGHT > window.innerHeight;
        setMenu({
            id,
            top: flip ? rect.top - MENU_HEIGHT - 6 : rect.bottom + 6,
            left: Math.max(8, rect.right - MENU_WIDTH),
        });
    };

    const beginRename = (conversation) => {
        setMenu(null);
        setDraft(conversation.title);
        setRenamingId(conversation._id);
    };

    const commitRename = () => {
        const title = draft.trim();
        const conversation = conversations.find((c) => c._id === renamingId);

        if (title && conversation && title !== conversation.title) {
            dispatch(
                updateConversationTitle({ conversationId: renamingId, title })
            );
        }
        setRenamingId(null);
    };

    const onRenameKeyDown = (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            resolvedRef.current = true;
            commitRename();
        } else if (event.key === "Escape") {
            event.preventDefault();
            resolvedRef.current = true;
            setRenamingId(null);
        }
    };

    const onRenameBlur = () => {
        if (resolvedRef.current) {
            resolvedRef.current = false;
            return;
        }
        commitRename();
    };

    const confirmConversation = conversations.find((c) => c._id === confirmId);

    const runDelete = () => {
        dispatch(deleteConversation(confirmId));
        setConfirmId(null);
    };

    const menuConversation = conversations.find((c) => c._id === menu?.id);

    // The server already sorts pinned-first, so splitting preserves recency
    // ordering inside each group.
    const pinnedList = conversations.filter((c) => c.pinned);
    const recentList = conversations.filter((c) => !c.pinned);

    const avatar = userData?.avatar ? (
        <img src={userData.avatar} alt="" className="w-8 h-8 rounded-full shrink-0" />
    ) : (
        <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-300 grid place-items-center text-xs font-semibold shrink-0">
            {userData?.name?.[0]?.toUpperCase() || "U"}
        </div>
    );

    const renderConversation = (conversation) => {
        const active = conversation._id === activeId;
        const menuOpen = menu?.id === conversation._id;

        if (renamingId === conversation._id) {
            return (
                <input
                    key={conversation._id}
                    autoFocus
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={onRenameKeyDown}
                    onBlur={onRenameBlur}
                    onFocus={(e) => e.target.select()}
                    className="w-full px-2.5 py-2 rounded-lg text-[13.5px] text-slate-100
                    bg-white/[0.06] border border-indigo-500/40 outline-none"
                />
            );
        }

        return (
            <div
                key={conversation._id}
                className={`group relative flex items-center rounded-lg border transition-colors ${
                    active
                        ? "bg-indigo-500/12 border-indigo-500/25"
                        : "border-transparent hover:bg-white/[0.04]"
                }`}
            >
                <button
                    onClick={() => pick(conversation._id)}
                    className={`flex-1 min-w-0 flex items-center gap-2.5 pl-2.5 py-2 text-left text-[13.5px]
                    cursor-pointer ${
                        active ? "text-slate-100" : "text-slate-400 group-hover:text-slate-200"
                    }`}
                >
                    {conversation.pinned ? (
                        <LuPin
                            size={13}
                            className={`shrink-0 ${active ? "text-indigo-400" : "text-slate-500"}`}
                        />
                    ) : (
                        <FiMessageSquare
                            size={14}
                            className={active ? "text-indigo-400 shrink-0" : "shrink-0"}
                        />
                    )}
                    <span className="truncate">{conversation.title}</span>
                </button>

                <button
                    onClick={(e) => openMenu(e, conversation._id)}
                    onMouseDown={(e) => e.stopPropagation()}
                    title="Conversation options"
                    className={`mr-1 p-1.5 rounded-md text-slate-500 hover:text-slate-100
                    hover:bg-white/[0.08] transition-all cursor-pointer
                    lg:opacity-0 lg:group-hover:opacity-100 ${
                        menuOpen ? "lg:opacity-100 text-slate-100" : ""
                    }`}
                >
                    <FiMoreHorizontal size={15} />
                </button>
            </div>
        );
    };

    return (
        <>
            {open && (
                <div
                    onClick={onClose}
                    className="fixed inset-0 z-40 bg-black/50 lg:hidden"
                />
            )}

            {/* Outer element owns the width so collapsing animates. Each inner
                track keeps a fixed width so nothing reflows mid-transition. */}
            <aside
                className={`fixed lg:static inset-y-0 left-0 z-50 h-screen shrink-0 overflow-hidden
                bg-[#0d0f14] border-r border-white/[0.06] w-[270px]
                transition-[width,transform] duration-200 ease-out
                ${open ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
                ${collapsed ? "lg:w-[60px]" : "lg:w-[270px]"}`}
            >
                {/* Full track — always the one shown in the mobile drawer,
                    since collapsing is a desktop-only idea. */}
                <div
                    className={`w-[270px] h-full flex-col ${
                        collapsed ? "flex lg:hidden" : "flex"
                    }`}
                >
                    <div className="flex items-center justify-between px-4 h-14 shrink-0">
                        <div className="flex items-center gap-2 min-w-0">
                            <div className="w-7 h-7 shrink-0 rounded-lg bg-linear-to-br from-indigo-500 to-violet-700 grid place-items-center shadow-lg shadow-indigo-500/20">
                                <HiOutlineSparkles size={15} className="text-white" />
                            </div>
                            <span className="text-[15px] font-semibold tracking-tight text-slate-100 truncate">
                                CortexAI
                            </span>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                            <button
                                onClick={onToggleCollapse}
                                title="Collapse sidebar"
                                className={`hidden lg:block ${iconButton}`}
                            >
                                <LuPanelLeftClose size={17} />
                            </button>
                            <button
                                onClick={onClose}
                                title="Close"
                                className={`lg:hidden ${iconButton}`}
                            >
                                <FiX size={17} />
                            </button>
                            <button onClick={newChat} title="New chat" className={iconButton}>
                                <LuSquarePen size={17} />
                            </button>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto px-3 pb-3">
                        {loadingConversations && (
                            <div className="space-y-1.5 px-1 pt-2">
                                {[...Array(5)].map((_, i) => (
                                    <div
                                        key={i}
                                        className="h-8 rounded-lg bg-white/[0.03] animate-pulse"
                                    />
                                ))}
                            </div>
                        )}

                        {!loadingConversations && conversations.length === 0 && (
                            <p className="px-2 pt-2 text-[13px] text-slate-600 leading-relaxed">
                                No conversations yet. Start one with the pen above.
                            </p>
                        )}

                        {pinnedList.length > 0 && (
                            <>
                                <p className={sectionLabel}>Pinned</p>
                                <div className="space-y-0.5">
                                    {pinnedList.map(renderConversation)}
                                </div>
                            </>
                        )}

                        {recentList.length > 0 && (
                            <>
                                <p className={sectionLabel}>Recent</p>
                                <div className="space-y-0.5">
                                    {recentList.map(renderConversation)}
                                </div>
                            </>
                        )}
                    </div>

                    {userData && (
                        <div className="shrink-0 border-t border-white/[0.06] p-3 flex items-center gap-2.5">
                            {avatar}
                            <div className="min-w-0 flex-1">
                                <p className="text-[13px] font-medium text-slate-200 truncate">
                                    {userData.name}
                                </p>
                                <p className="text-[11.5px] text-slate-600 truncate">
                                    {userData.email}
                                </p>
                            </div>
                            <button
                                onClick={() => {
                                    handleLogout();
                                    dispatch(setUserData(null));
                                }}
                                title="Log out"
                                className="p-2 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                            >
                                <FiLogOut size={15} />
                            </button>
                        </div>
                    )}
                </div>

                {/* Collapsed rail — desktop only. */}
                <div
                    className={`w-[60px] h-full flex-col items-center ${
                        collapsed ? "hidden lg:flex" : "hidden"
                    }`}
                >
                    <div className="h-14 shrink-0 grid place-items-center">
                        <button
                            onClick={onToggleCollapse}
                            title="Expand sidebar"
                            className={iconButton}
                        >
                            <LuPanelLeftOpen size={17} />
                        </button>
                    </div>

                    <button
                        onClick={newChat}
                        title="New chat"
                        className={`${iconButton} mb-2`}
                    >
                        <LuSquarePen size={17} />
                    </button>

                    <div className="w-7 border-t border-white/[0.06] mb-2 shrink-0" />

                    <div className="flex-1 w-full overflow-y-auto flex flex-col items-center gap-1 pb-2">
                        {[...pinnedList, ...recentList].map((conversation) => {
                            const active = conversation._id === activeId;
                            return (
                                <button
                                    key={conversation._id}
                                    onClick={() => pick(conversation._id)}
                                    title={conversation.title}
                                    className={`w-9 h-9 shrink-0 grid place-items-center rounded-lg border
                                    transition-colors cursor-pointer ${
                                        active
                                            ? "bg-indigo-500/15 border-indigo-500/30 text-indigo-300"
                                            : "border-transparent text-slate-500 hover:bg-white/[0.06] hover:text-slate-200"
                                    }`}
                                >
                                    {conversation.pinned ? (
                                        <LuPin size={15} />
                                    ) : (
                                        <FiMessageSquare size={15} />
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {userData && (
                        <div className="shrink-0 w-full border-t border-white/[0.06] py-3 grid place-items-center">
                            <button
                                onClick={onToggleCollapse}
                                title={`${userData.name} — expand for account options`}
                                className="rounded-full cursor-pointer hover:ring-2 hover:ring-indigo-500/40 transition-shadow"
                            >
                                {avatar}
                            </button>
                        </div>
                    )}
                </div>
            </aside>

            {/* Fixed position keeps the menu clear of the list's overflow clipping. */}
            {menu && (
                <div
                    style={{ top: menu.top, left: menu.left, width: MENU_WIDTH }}
                    onMouseDown={(e) => e.stopPropagation()}
                    className="fixed z-[60] p-1 rounded-xl bg-[#171a22] border border-white/[0.1] shadow-xl shadow-black/50"
                >
                    <button
                        onClick={() => {
                            dispatch(
                                togglePin({
                                    conversationId: menu.id,
                                    pinned: !menuConversation?.pinned,
                                })
                            );
                            setMenu(null);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-[13px]
                        text-slate-300 hover:bg-white/[0.06] hover:text-slate-100 transition-colors cursor-pointer"
                    >
                        {menuConversation?.pinned ? (
                            <>
                                <LuPinOff size={14} />
                                Unpin
                            </>
                        ) : (
                            <>
                                <LuPin size={14} />
                                Pin
                            </>
                        )}
                    </button>
                    <button
                        onClick={() => beginRename(menuConversation)}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-[13px]
                        text-slate-300 hover:bg-white/[0.06] hover:text-slate-100 transition-colors cursor-pointer"
                    >
                        <FiEdit3 size={14} />
                        Rename
                    </button>
                    <button
                        onClick={() => {
                            setConfirmId(menu.id);
                            setMenu(null);
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left text-[13px]
                        text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer"
                    >
                        <FiTrash2 size={14} />
                        Delete
                    </button>
                </div>
            )}

            {confirmConversation && (
                <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 backdrop-blur-sm p-4">
                    <div className="w-[360px] max-w-full bg-[#13151c] border border-white/[0.08] rounded-2xl p-6 flex flex-col gap-5">
                        <div className="flex flex-col gap-1.5">
                            <h3 className="text-[16px] font-semibold text-slate-100 tracking-tight">
                                Delete conversation?
                            </h3>
                            <p className="text-[13px] text-slate-500 leading-relaxed">
                                <span className="text-slate-300">
                                    “{confirmConversation.title}”
                                </span>{" "}
                                and all of its messages will be permanently removed. This
                                can’t be undone.
                            </p>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setConfirmId(null)}
                                className="px-4 py-2 rounded-xl text-[13px] font-medium text-slate-300
                                bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08]
                                transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={runDelete}
                                className="px-4 py-2 rounded-xl text-[13px] font-medium text-white
                                bg-red-600 hover:bg-red-500 border border-red-500/40
                                transition-colors cursor-pointer"
                            >
                                Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

export default Sidebar;
