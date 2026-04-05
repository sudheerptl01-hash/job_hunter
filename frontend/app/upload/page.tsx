import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";

import { ResumeUploader } from "@/components/upload/resume-uploader";
import { authOptions } from "@/lib/auth";

export default async function UploadPage() {
  const session = await getServerSession(authOptions);
  if (!session?.accessToken) {
    redirect("/sign-in?callbackUrl=/upload");
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-14">
      <ResumeUploader accessToken={session.accessToken} userTier={session.user.tier} />
    </div>
  );
}
