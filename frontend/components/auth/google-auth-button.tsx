"use client";

import { signIn } from "next-auth/react";

import { Button } from "@/components/ui/button";

export function GoogleAuthButton({
  callbackUrl = "/dashboard",
  label = "Continue with Google"
}: {
  callbackUrl?: string;
  label?: string;
}) {
  return (
    <Button
      type="button"
      size="lg"
      variant="outline"
      className="w-full"
      onClick={() => signIn("google", { callbackUrl })}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="mr-3 h-4 w-4"
      >
        <path
          fill="#EA4335"
          d="M12.24 10.285V14.4h5.879c-.259 1.327-1.52 3.893-5.879 3.893-3.537 0-6.417-2.926-6.417-6.533s2.88-6.533 6.417-6.533c2.017 0 3.366.861 4.14 1.603l2.823-2.742C17.415 2.421 15.076 1.5 12.24 1.5 6.992 1.5 2.74 5.752 2.74 11s4.252 9.5 9.5 9.5c5.484 0 9.125-3.852 9.125-9.276 0-.623-.067-1.098-.148-1.539H12.24Z"
        />
        <path
          fill="#34A853"
          d="M2.74 6.967 6.13 9.45c.917-1.818 2.791-3.08 5.11-3.08 2.017 0 3.366.861 4.14 1.603l2.823-2.742C17.415 2.421 15.076 1.5 12.24 1.5c-3.646 0-6.77 2.078-8.34 5.467Z"
        />
        <path
          fill="#4A90E2"
          d="M12.24 20.5c2.76 0 5.076-.904 6.768-2.458l-3.13-2.566c-.84.585-1.958.995-3.638.995-3.475 0-6.323-2.35-7.36-5.507l-3.29 2.538C3.141 17.972 7.31 20.5 12.24 20.5Z"
        />
        <path
          fill="#FBBC05"
          d="M4.88 10.964A6.78 6.78 0 0 1 4.53 8.9c0-.716.126-1.407.35-2.067L1.59 4.295A9.434 9.434 0 0 0 .5 8.9c0 1.63.39 3.173 1.09 4.605l3.29-2.541Z"
        />
      </svg>
      {label}
    </Button>
  );
}
