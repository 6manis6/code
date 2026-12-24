import { useLang } from "@/contexts/LanguageContext";

// Grey placeholder rows shown while a page loads.
export default function Skeleton({ rows = 3 }: { rows?: number }) {
  const { t } = useLang();
  return (
    <div role="status" aria-label={t("Loading")} className="animate-pulse space-y-3 py-2 motion-reduce:animate-none">
      <div className="h-8 w-40 bg-neutral-200" />
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-24 w-full bg-neutral-200" />
      ))}
    </div>
  );
}
