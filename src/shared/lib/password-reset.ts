export function buildPasswordResetLink(token: string): string {
  return `${window.location.origin}/redefinir-senha/${token}`;
}
