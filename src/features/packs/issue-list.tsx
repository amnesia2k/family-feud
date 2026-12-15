import { SiteIcon } from "@/components/site-icon";
import type { PackIssueBase } from "@/platform/game-plugin.ts";

/** Any game's validation issue: a level and a sentence. */
type Issue = PackIssueBase & { message: string };

interface IssueListProps {
  issues: Issue[];
  /** Drop the "Round 2:" prefix when the list already sits inside that question's card. */
  stripPrefix?: boolean;
  className?: string;
}

/**
 * Validation problems as callouts: errors block play, warnings are advice.
 * Each line carries an icon and words, so colour is never the only signal.
 */
export function IssueList({ issues, stripPrefix = false, className = "" }: IssueListProps) {
  if (issues.length === 0) return null;
  return (
    <ul className={`flex flex-col gap-2 ${className}`} aria-label="Issues">
      {issues.map((issue, n) => {
        const error = issue.level === "error";
        const text = stripPrefix ? issue.message.replace(/^[^:]+: /, "") : issue.message;
        return (
          <li
            key={n}
            className={`flex items-start gap-2.5 rounded-[var(--radius-control)] border-2 px-3 py-2 text-sm ${
              error ? "border-strike/30 bg-strike-tint font-semibold text-strike" : "border-accent-soft bg-accent-wash text-ink"
            }`}
          >
            <SiteIcon name={error ? "alert" : "info"} className={`mt-0.5 h-4 w-4 shrink-0 ${error ? "" : "text-accent-ink"}`} />
            <span>
              <span className="sr-only">{error ? "Error: " : "Advice: "}</span>
              {text}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
