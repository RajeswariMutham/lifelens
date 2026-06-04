import { getThirtyDayReview } from "@/lib/api";
import AskLifeLensClient from "./AskLifeLensClient";
import type { ThirtyDayReviewResponse } from "@/types/review";

export default async function AskLifeLensPage() {
  let reviewData: ThirtyDayReviewResponse | null = null;
  try {
    reviewData = await getThirtyDayReview();
  } catch {
    // Backend unavailable — client shows empty state
  }

  return (
    <div
      className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-5 py-6 sm:py-8"
      style={{ background: "var(--ll-background)" }}
    >
      <AskLifeLensClient initialReview={reviewData} />
    </div>
  );
}
