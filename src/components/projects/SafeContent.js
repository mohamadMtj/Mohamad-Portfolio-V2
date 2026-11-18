import { Fragment } from "react";

/**
 * Safe inline markdown tokenizer rendering native React elements.
 *
 * @param {string} text
 * @returns {React.ReactNode}
 */
function parseInline(text) {
  if (!text) return null;

  // Pattern matching: [label](url) | **bold** | `code` | *italic*
  const pattern = /(\[[^\]]+\]\([^\)]+\)|\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(pattern);

  return parts.map((part, i) => {
    if (!part) return null;

    // Link: [label](url)
    if (part.startsWith("[") && part.includes("](") && part.endsWith(")")) {
      const match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (match) {
        const [, label, rawUrl] = match;
        const url = rawUrl.trim();
        const isSafe =
          url.startsWith("https://") ||
          url.startsWith("http://") ||
          (url.startsWith("/") && !url.startsWith("//") && !url.includes(".."));

        if (isSafe) {
          return (
            <a
              key={i}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline decoration-primary/50 underline-offset-4 transition-colors hover:text-primary-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-border-focus"
            >
              {label}
            </a>
          );
        }
        return <Fragment key={i}>{label}</Fragment>;
      }
    }

    // Bold: **text**
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }

    // Inline code: `code`
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded border border-border/50 bg-surface-elevated px-1.5 py-0.5 text-xs font-mono text-primary"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Italic: *text*
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={i} className="italic text-muted">
          {part.slice(1, -1)}
        </em>
      );
    }

    return <Fragment key={i}>{part}</Fragment>;
  });
}

/**
 * Zero-dependency safe Markdown subset parser.
 * Renders native React elements without dangerouslySetInnerHTML.
 *
 * @param {Object} props
 * @param {string} props.content - Markdown source text
 * @param {string} [props.className=""] - Wrapper classes
 */
export function SafeContent({ content, className = "" }) {
  if (!content || typeof content !== "string") {
    return null;
  }

  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  let currentParagraph = [];
  let currentList = null;
  let currentQuote = [];
  let inCodeBlock = false;
  let codeLines = [];
  let codeLang = "";

  function flushParagraph() {
    if (currentParagraph.length > 0) {
      const text = currentParagraph.join(" ").trim();
      if (text) {
        blocks.push({
          type: "paragraph",
          content: text,
        });
      }
      currentParagraph = [];
    }
  }

  function flushList() {
    if (currentList && currentList.items.length > 0) {
      blocks.push(currentList);
      currentList = null;
    }
  }

  function flushQuote() {
    if (currentQuote.length > 0) {
      blocks.push({
        type: "quote",
        content: currentQuote.join(" ").trim(),
      });
      currentQuote = [];
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // Code block boundaries
    if (trimmed.startsWith("```")) {
      if (inCodeBlock) {
        blocks.push({
          type: "code",
          content: codeLines.join("\n"),
          lang: codeLang,
        });
        codeLines = [];
        codeLang = "";
        inCodeBlock = false;
      } else {
        flushParagraph();
        flushList();
        flushQuote();
        inCodeBlock = true;
        codeLang = trimmed.slice(3).trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeLines.push(line);
      continue;
    }

    // Empty lines flush active blocks
    if (!trimmed) {
      flushParagraph();
      flushList();
      flushQuote();
      continue;
    }

    // Headings (H1/H2 coerced to H2; H3 to H3)
    if (trimmed.startsWith("### ")) {
      flushParagraph();
      flushList();
      flushQuote();
      blocks.push({
        type: "h3",
        content: trimmed.slice(4).trim(),
      });
      continue;
    }

    if (trimmed.startsWith("## ") || trimmed.startsWith("# ")) {
      flushParagraph();
      flushList();
      flushQuote();
      blocks.push({
        type: "h2",
        content: trimmed.replace(/^#+\s*/, "").trim(),
      });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith("> ")) {
      flushParagraph();
      flushList();
      currentQuote.push(trimmed.slice(2).trim());
      continue;
    }

    // Unordered List
    if (/^[-*]\s+/.test(trimmed)) {
      flushParagraph();
      flushQuote();
      const itemText = trimmed.replace(/^[-*]\s+/, "").trim();
      if (!currentList || currentList.type !== "ul") {
        flushList();
        currentList = { type: "ul", items: [] };
      }
      currentList.items.push(itemText);
      continue;
    }

    // Ordered List
    if (/^\d+\.\s+/.test(trimmed)) {
      flushParagraph();
      flushQuote();
      const itemText = trimmed.replace(/^\d+\.\s+/, "").trim();
      if (!currentList || currentList.type !== "ol") {
        flushList();
        currentList = { type: "ol", items: [] };
      }
      currentList.items.push(itemText);
      continue;
    }

    // Regular paragraph line
    currentParagraph.push(trimmed);
  }

  // Flush remaining
  flushParagraph();
  flushList();
  flushQuote();
  if (inCodeBlock && codeLines.length > 0) {
    blocks.push({
      type: "code",
      content: codeLines.join("\n"),
      lang: codeLang,
    });
  }

  return (
    <div className={`prose-container space-y-4 ${className}`}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "h2":
            return (
              <h2
                key={idx}
                className="mt-8 mb-3 text-xl font-bold tracking-tight text-foreground sm:text-2xl"
              >
                {parseInline(block.content)}
              </h2>
            );
          case "h3":
            return (
              <h3
                key={idx}
                className="mt-6 mb-2 text-lg font-bold text-foreground"
              >
                {parseInline(block.content)}
              </h3>
            );
          case "paragraph":
            return (
              <p
                key={idx}
                className="text-base leading-relaxed text-muted sm:text-lg"
              >
                {parseInline(block.content)}
              </p>
            );
          case "quote":
            return (
              <blockquote
                key={idx}
                className="my-4 border-s-4 border-primary ps-4 italic text-muted"
              >
                {parseInline(block.content)}
              </blockquote>
            );
          case "ul":
            return (
              <ul
                key={idx}
                className="my-3 list-disc space-y-1.5 ps-6 text-base text-muted"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{parseInline(item)}</li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol
                key={idx}
                className="my-3 list-decimal space-y-1.5 ps-6 text-base text-muted"
              >
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx}>{parseInline(item)}</li>
                ))}
              </ol>
            );
          case "code":
            return (
              <pre
                key={idx}
                className="my-4 overflow-x-auto rounded-xl border border-border bg-surface-elevated p-4 text-xs font-mono text-foreground"
              >
                <code>{block.content}</code>
              </pre>
            );
          default:
            return null;
        }
      })}
    </div>
  );
}

export default SafeContent;
