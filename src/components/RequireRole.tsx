import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import type { AppRole } from "@/lib/roles";
import { PageLoader } from "@/components/site/PageLoader";

export function RequireRole({ roles, children }: { roles: AppRole[]; children: ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/sign-in" replace />;
  if (!roles.includes(user.role)) return <Navigate to="/sign-in?denied=1" replace />;
  return <>{children}</>;
}
