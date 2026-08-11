import { useDispatch } from "react-redux";
import { openArtifact } from "../redux/chatSlice";
import CodeBlock from "./CodeBlock";

const FENCE = /```(\w+)?\n?([\s\S]*?)```/g;

// Splits raw text into { type: "text" | "code" } segments.
const splitFences = (source) => {
    const segments = [];
    let cursor = 0;
    let match;

    FENCE.lastIndex = 0;
    while ((match = FENCE.exec(source)) !== null) {
        if (match.index > cursor) {
            segments.push({ type: "text", value: source.slice(cursor, match.index) });
        }
        segments.push({
            type: "code",
            lang: match[1] || "text",
            value: match[2].replace(/\n$/, ""),
        });
        cursor = match.index + match[0].length;
    }
    if (cursor < source.length) {
        segments.push({ type: "text", value: source.slice(cursor) });
    }
    return segments;
};

// Inline: `code`, **bold**, *italic*, [text](url)
const INLINE = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^)\s]+\))/g;

const renderInline = (text, keyPrefix) =>
    text.split(INLINE).filter(Boolean).map((token, i) => {
        const key = `${keyPrefix}-${i}`;

        if (token.startsWith("`") && token.endsWith("`")) {
            return (
                <code
                    key={key}
                    className="px-1.5 py-0.5 mx-px rounded-md bg-white/[0.07] border border-white/[0.06] text-[0.85em] font-mono text-indigo-300"
                >
                    {token.slice(1, -1)}
                </code>
            );
        }
        if (token.startsWith("**") && token.endsWith("**")) {
            return (
                <strong key={key} className="font-semibold text-slate-100">
                    {token.slice(2, -2)}
                </strong>
            );
        }
        if (token.startsWith("*") && token.endsWith("*")) {
            return <em key={key}>{token.slice(1, -1)}</em>;
        }

        const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
        if (link) {
            return (
                <a
                    key={key}
                    href={link[2]}
                    target="_blank"
                    rel="noreferrer"
                    className="text-indigo-400 underline underline-offset-2 hover:text-indigo-300"
                >
                    {link[1]}
                </a>
            );
        }
        return <span key={key}>{token}</span>;
    });

// Groups consecutive list items so <ul>/<ol> wrap correctly.
const renderTextBlock = (text, keyPrefix) => {
    const lines = text.split("\n");
    const nodes = [];
    let list = null; // { ordered, items: [] }

    const flushList = () => {
        if (!list) return;
        const Tag = list.ordered ? "ol" : "ul";
        nodes.push(
            <Tag
                key={`${keyPrefix}-list-${nodes.length}`}
                className={`my-2 pl-5 space-y-1 ${
                    list.ordered ? "list-decimal" : "list-disc"
                } marker:text-slate-600`}
            >
                {list.items.map((item, i) => (
                    <li key={i} className="pl-1">
                        {renderInline(item, `${keyPrefix}-li-${i}`)}
                    </li>
                ))}
            </Tag>
        );
        list = null;
    };

    lines.forEach((line, i) => {
        const key = `${keyPrefix}-${i}`;
        const trimmed = line.trim();

        if (!trimmed) {
            flushList();
            return;
        }

        const bullet = /^[-*+]\s+(.*)$/.exec(trimmed);
        const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed);

        if (bullet || numbered) {
            const ordered = Boolean(numbered);
            if (!list || list.ordered !== ordered) {
                flushList();
                list = { ordered, items: [] };
            }
            list.items.push((bullet || numbered)[1]);
            return;
        }
        flushList();

        const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed);
        if (heading) {
            const level = heading[1].length;
            const sizes = {
                1: "text-xl mt-5",
                2: "text-lg mt-4",
                3: "text-base mt-4",
            };
            const Tag = `h${Math.min(level, 6)}`;
            nodes.push(
                <Tag
                    key={key}
                    className={`font-semibold text-slate-100 mb-2 ${
                        sizes[level] || "text-sm mt-3"
                    } first:mt-0`}
                >
                    {renderInline(heading[2], key)}
                </Tag>
            );
            return;
        }

        if (/^(---|\*\*\*|___)$/.test(trimmed)) {
            nodes.push(<hr key={key} className="my-4 border-white/[0.08]" />);
            return;
        }

        const quote = /^>\s?(.*)$/.exec(trimmed);
        if (quote) {
            nodes.push(
                <blockquote
                    key={key}
                    className="my-2 pl-3 border-l-2 border-indigo-500/40 text-slate-400 italic"
                >
                    {renderInline(quote[1], key)}
                </blockquote>
            );
            return;
        }

        nodes.push(
            <p key={key} className="my-2 first:mt-0 last:mb-0">
                {renderInline(trimmed, key)}
            </p>
        );
    });

    flushList();
    return nodes;
};

function Markdown({ content = "" }) {
    const dispatch = useDispatch();

    return (
        <div className="text-[14.5px] leading-relaxed text-slate-300">
            {splitFences(content).map((segment, i) =>
                segment.type === "code" ? (
                    <CodeBlock
                        key={i}
                        code={segment.value}
                        lang={segment.lang}
                        onExpand={() =>
                            dispatch(openArtifact({ code: segment.value, lang: segment.lang }))
                        }
                    />
                ) : (
                    <div key={i}>{renderTextBlock(segment.value, `b${i}`)}</div>
                )
            )}
        </div>
    );
}

export default Markdown;
