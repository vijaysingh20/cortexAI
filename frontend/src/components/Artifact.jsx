import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FiX, FiCopy, FiCheck, FiDownload } from "react-icons/fi";
import { closeArtifact } from "../redux/chatSlice";

const EXTENSIONS = {
    javascript: "js",
    js: "js",
    typescript: "ts",
    ts: "ts",
    jsx: "jsx",
    tsx: "tsx",
    python: "py",
    py: "py",
    json: "json",
    html: "html",
    css: "css",
    bash: "sh",
    sh: "sh",
    sql: "sql",
    yaml: "yml",
    yml: "yml",
};

function Artifact() {
    const dispatch = useDispatch();
    const { artifact } = useSelector((state) => state.chat);
    const [copied, setCopied] = useState(false);

    if (!artifact) return null;

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(artifact.code);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            /* clipboard blocked — ignore */
        }
    };

    const download = () => {
        const blob = new Blob([artifact.code], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `cortexai-snippet.${EXTENSIONS[artifact.lang] || "txt"}`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <aside className="hidden lg:flex h-screen border-l border-white/[0.06] flex-col overflow-hidden shrink-0 w-[420px] bg-[#0a0c11]">
            <header className="h-14 shrink-0 flex items-center justify-between gap-2 px-4 border-b border-white/[0.06]">
                <div className="min-w-0">
                    <p className="text-[13.5px] font-medium text-slate-200">Artifact</p>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-slate-600">
                        {artifact.lang}
                    </p>
                </div>
                <div className="flex items-center gap-1">
                    <button
                        onClick={download}
                        title="Download"
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                        <FiDownload size={14} />
                    </button>
                    <button
                        onClick={copy}
                        title="Copy"
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                        {copied ? (
                            <FiCheck size={14} className="text-emerald-400" />
                        ) : (
                            <FiCopy size={14} />
                        )}
                    </button>
                    <button
                        onClick={() => dispatch(closeArtifact())}
                        title="Close"
                        className="p-2 rounded-lg text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] transition-colors cursor-pointer"
                    >
                        <FiX size={15} />
                    </button>
                </div>
            </header>

            <div className="flex-1 overflow-auto">
                <pre className="p-4 text-[12.5px] leading-relaxed font-mono text-slate-300">
                    <code>{artifact.code}</code>
                </pre>
            </div>
        </aside>
    );
}

export default Artifact;
