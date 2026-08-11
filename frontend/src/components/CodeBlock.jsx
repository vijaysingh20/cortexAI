import { useState } from "react";
import { FiCopy, FiCheck, FiMaximize2 } from "react-icons/fi";

function CodeBlock({ code, lang = "text", onExpand }) {
    const [copied, setCopied] = useState(false);

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            /* clipboard blocked (non-https / permissions) — ignore */
        }
    };

    return (
        <div className="my-3 rounded-xl border border-white/[0.08] bg-[#0a0c11] overflow-hidden">
            <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/[0.06] bg-white/[0.02]">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500">
                    {lang}
                </span>
                <div className="flex items-center gap-1">
                    {onExpand && (
                        <button
                            onClick={onExpand}
                            title="Open in side panel"
                            className="p-1.5 rounded-md text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                            <FiMaximize2 size={13} />
                        </button>
                    )}
                    <button
                        onClick={copy}
                        title="Copy"
                        className="p-1.5 rounded-md text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                        {copied ? (
                            <FiCheck size={13} className="text-emerald-400" />
                        ) : (
                            <FiCopy size={13} />
                        )}
                    </button>
                </div>
            </div>
            <pre className="p-3.5 overflow-x-auto text-[13px] leading-relaxed font-mono text-slate-300">
                <code>{code}</code>
            </pre>
        </div>
    );
}

export default CodeBlock;
