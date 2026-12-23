import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

// Splits mixed prose + LaTeX math ($...$, \(...\) inline; $$...$$, \[...\] display) and renders via KaTeX.
function splitMathSegments(input) {
  const text = String(input ?? "");
  if (!text.includes("$") && !text.includes("\\(") && !text.includes("\\[")) {
    return [{ type: "text", value: text }];
  }

  const segments = [];
  const pattern = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;
  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      segments.push({ type: "display", value: match[1] });
    } else if (match[2] !== undefined) {
      segments.push({ type: "display", value: match[2] });
    } else if (match[3] !== undefined) {
      segments.push({ type: "inline", value: match[3] });
    } else {
      segments.push({ type: "inline", value: match[4] });
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }
  return segments;
}

export default function MathText({ text, className = "", style = {} }) {
  const parts = useMemo(() => splitMathSegments(text), [text]);

  return (
    <span className={`math-text ${className}`} style={{ whiteSpace: "pre-wrap", ...style }}>
      {parts.map((part, idx) => {
        if (part.type === "text") {
          return <React.Fragment key={idx}>{part.value}</React.Fragment>;
        }
        try {
          const html = katex.renderToString(part.value.trim(), {
            displayMode: part.type === "display",
            throwOnError: false,
            strict: false,
            trust: false,
          });
          if (part.type === "display") {
            return (
              <span
                key={idx}
                className="math-display-wrap"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            );
          }
          return (
            <span
              key={idx}
              className="math-inline-wrap"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch (_) {
          return <React.Fragment key={idx}>{part.value}</React.Fragment>;
        }
      })}
    </span>
  );
}
