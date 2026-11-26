"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function MainAccountsRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/main-accounts/companies");
  }, [router]);

  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center space-y-2">
      <div className="h-8 w-8 bg-ink text-white font-black flex items-center justify-center rounded-lg text-xs animate-pulse">
        C
      </div>
      <p className="text-xs font-bold text-ink uppercase tracking-wider">
        Loading Operations...
      </p>
    </div>
  );
}
