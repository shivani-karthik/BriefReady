import type { AnalysisResult } from "../lib/contract";
import { rejectionMessage } from "../lib/analysis/rejectionMessages";

export default function RejectedItems({ items }: { items: AnalysisResult["rejected"] }) {
  if (!items.length) return null;
  return (
    <details className="rounded-lg border border-amber-600 p-3 text-sm">
      <summary className="cursor-pointer font-semibold">
        {items.length} item(s) left out — see why
      </summary>
      <p className="mt-2">The draft may be incomplete. Check the original request for requirements that were left out.</p>
      <ol className="list-decimal space-y-2 pl-5 pt-2">
        {items.map((item, index) => (
          <li key={index}>{rejectionMessage(item.reason)}</li>
        ))}
      </ol>
    </details>
  );
}
