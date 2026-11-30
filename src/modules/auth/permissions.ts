export function hasGlobalRole(
  role: string | null | undefined,
  expected: string
) {
  return (
    role
      ?.split(",")
      .map((value) => value.trim())
      .includes(expected) ?? false
  );
}

export function isGlobalAdmin(role: string | null | undefined) {
  return hasGlobalRole(role, "admin");
}
