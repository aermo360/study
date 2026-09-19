import type { ProgressState } from "@/lib/slide-layout";
import { UniLogos } from "./UniLogos";

/** Stopka slajdu 1:1 z projektu: logo uczelni, tytuł, postęp sekcji, numer strony. */
export function SlideFooter({
  title,
  page,
  progress,
}: {
  title: string;
  page: { current: string; total: string };
  progress?: ProgressState;
}) {
  return (
    <div className="uni-footer">
      <UniLogos />
      <span className="uni-footer__title">{title}</span>
      {progress && (
        <span className="uni-progress">
          {progress.segments.map((s, i) => (
            <span key={i} data-done={s === "done" ? "1" : undefined} data-current={s === "current" ? "1" : undefined} />
          ))}
        </span>
      )}
      <span className="uni-footer__page">
        <b>{page.current}</b> / {page.total}
      </span>
    </div>
  );
}
