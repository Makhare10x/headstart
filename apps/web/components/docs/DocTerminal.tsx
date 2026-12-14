import type { OutputLine } from "@headstart/engine";
import type { ExampleStep } from "@/lib/doc-example";

const KIND_CLASS = {
  out: "hs-term-out",
  err: "hs-term-err",
  tip: "hs-term-tip",
} as const;

function Line({ line }: { line: OutputLine }) {
  return (
    <p className={KIND_CLASS[line.kind]}>
      {line.spans
        ? line.spans.map((span, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: spans never move or change
              key={i}
              className={[
                span.color ? `hs-term-${span.color}` : "",
                span.bold ? "hs-term-bold" : "",
              ]
                .join(" ")
                .trim()}
            >
              {span.text}
            </span>
          ))
        : line.text || " "}
    </p>
  );
}

/** A finished terminal session: each command with what the engine printed. */
export function DocTerminal({
  steps,
  label,
}: {
  steps: ExampleStep[];
  label: string;
}) {
  return (
    <figure
      aria-label={label}
      className="overflow-hidden rounded-lg border-2 border-ink shadow-pop"
    >
      <div
        aria-hidden
        className="flex items-center gap-1.5 bg-term-raised px-4 py-2"
      >
        <span className="h-3 w-3 rounded-full bg-brand" />
        <span className="h-3 w-3 rounded-full bg-yellow" />
        <span className="h-3 w-3 rounded-full bg-green" />
        <span className="ml-2 font-mono text-xs text-term-muted">
          learner@headstart: ~/project
        </span>
      </div>
      <div className="hs-term overflow-x-auto px-4 py-3">
        {steps.map((step, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the same command can appear twice
          <div key={i} className={i < steps.length - 1 ? "mb-2" : ""}>
            <p>
              <span className="hs-term-prompt" aria-hidden>
                ${" "}
              </span>
              {step.command}
            </p>
            {step.output.map((line, j) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: output lines never reorder
              <Line key={j} line={line} />
            ))}
          </div>
        ))}
      </div>
    </figure>
  );
}
