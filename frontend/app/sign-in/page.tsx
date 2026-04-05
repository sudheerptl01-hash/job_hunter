import { getServerSession } from "next-auth";
import Link from "next/link";
import { redirect } from "next/navigation";

import { SignInForm } from "@/components/auth/sign-in-form";
import { authOptions } from "@/lib/auth";

export default async function SignInPage({
  searchParams
}: {
  searchParams?: { callbackUrl?: string };
}) {
  const googleEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
  const session = await getServerSession(authOptions);
  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-6 py-16">
      <SignInForm
        callbackUrl={searchParams?.callbackUrl || "/dashboard"}
        googleEnabled={googleEnabled}
      />
      <p className="text-center text-sm text-muted-foreground">
        New here?{" "}
        <Link href="/sign-up" className="font-semibold text-primary">
          Create your free account
        </Link>
      </p>
    </div>
  );
}
