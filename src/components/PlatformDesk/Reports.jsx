import { lazy, Suspense } from "react";

const ReportsPage = lazy(() => import("../../pages/ReportsPage"));

export default function Reports() {
  return (
    <Suspense fallback={<p className="p-4" role="status">Loading reports…</p>}>
      <ReportsPage />
    </Suspense>
  );
}
