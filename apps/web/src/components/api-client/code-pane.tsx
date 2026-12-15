import { useRef } from "react";

/** Plain text throughout: API content is never interpreted as HTML. */
export function CodePane({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange?: (value: string) => void;
  label: string;
}) {
  const gutter = useRef<HTMLPreElement>(null);
  const lines = value.split("\n");
  return (
    <div className="flex min-h-72 min-w-0 flex-1 overflow-hidden border bg-muted/10 font-mono text-xs leading-6 focus-within:ring-1 focus-within:ring-ring">
      {onChange ? (
        <>
          <pre
            ref={gutter}
            aria-hidden="true"
            className="w-12 shrink-0 overflow-hidden border-r bg-muted/20 px-3 py-3 text-right text-muted-foreground select-none"
          >
            {lines.map((_, i) => i + 1).join("\n")}
          </pre>
          <textarea
            aria-label={label}
            spellCheck={false}
            wrap="off"
            className="min-h-0 w-full flex-1 resize-none bg-transparent p-3 leading-6 outline-none"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onScroll={(event) => {
              if (gutter.current)
                gutter.current.scrollTop = event.currentTarget.scrollTop;
            }}
          />
        </>
      ) : (
        <pre
          aria-label={label}
          tabIndex={0}
          className="min-h-0 w-full overflow-auto py-3 outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          {lines.map((line, index) => (
            <span key={index} className="block min-h-6">
              <span
                aria-hidden="true"
                className="sticky left-0 mr-3 inline-block w-12 border-r bg-background px-3 text-right text-muted-foreground select-none"
              >
                {index + 1}
              </span>
              {line
                .split(
                  /("(?:\\.|[^"\\])*"\s*:|"(?:\\.|[^"\\])*"|\b(?:true|false|null|-?\d+(?:\.\d+)?)\b)/g,
                )
                .map((token, i) => (
                  <span
                    key={i}
                    className={
                      token.startsWith('"')
                        ? token.trimEnd().endsWith(":")
                          ? "text-sky-700 dark:text-sky-300"
                          : "text-amber-800 dark:text-amber-300"
                        : /^(true|false|null|-?\d)/.test(token)
                          ? "text-violet-700 dark:text-violet-300"
                          : undefined
                    }
                  >
                    {token}
                  </span>
                ))}
            </span>
          ))}
        </pre>
      )}
    </div>
  );
}
