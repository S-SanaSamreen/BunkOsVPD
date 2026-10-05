"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/AuthContext";
import { ROLE_LANDING_ROUTES, ROUTES } from "@/lib/constants/routes";
import { Fuel } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function RootPage() {
  const router = useRouter();
  const { status, isAuthenticated, role } = useAuth();

  React.useEffect(() => {
    // Wait until initial session check completes
    if (status === "authenticating") return;

    if (!isAuthenticated || !role) {
      router.replace(ROUTES.LOGIN);
      return;
    }

    const targetRoute = ROLE_LANDING_ROUTES[role] || ROUTES.LOGIN;
    router.replace(targetRoute);
  }, [status, isAuthenticated, role, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 select-none">
      <div className="flex flex-col items-center gap-4 max-w-sm w-full text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md animate-pulse">
          <Fuel className="h-6 w-6" />
        </div>
        <div className="space-y-2 w-full">
          <Skeleton className="h-4 w-1/2 mx-auto" />
          <Skeleton className="h-3 w-3/4 mx-auto" />
        </div>
        <p className="text-xs text-muted-foreground">
          Resolving authorized station workspace...
        </p>
      </div>
    </div>
  );
}
