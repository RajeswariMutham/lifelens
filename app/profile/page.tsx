import { getUserProfile } from "@/lib/api";
import ProfileClient from "./ProfileClient";
import type { UserProfileResponse } from "@/lib/api";

export default async function ProfilePage() {
  let profile: UserProfileResponse | null = null;
  try {
    profile = await getUserProfile();
  } catch {
    // Backend unavailable — client shows empty state
  }

  return (
    <div
      className="flex-1 w-full max-w-2xl mx-auto px-5 py-8"
      style={{ background: "var(--ll-background)" }}
    >
      <ProfileClient initialProfile={profile} />
    </div>
  );
}
