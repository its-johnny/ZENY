type DemoRole = string | null | undefined;

interface CompanyRoleLike {
  role?: DemoRole;
}

interface UserLike {
  globalRole?: DemoRole;
  companyRoles?: CompanyRoleLike[] | null;
}

const MANAGER_ROLES = new Set(['MANAGER', 'COMPANY_ADMIN']);

export function canUseManagerMode(user: UserLike | null | undefined): boolean {
  return Boolean(user?.companyRoles?.some((entry) => MANAGER_ROLES.has(String(entry.role ?? '').toUpperCase())));
}
