export function PermissionGuard({
  allowed,
  fallback = null,
  children
}: {
  allowed: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}) {
  return allowed ? children : fallback;
}
