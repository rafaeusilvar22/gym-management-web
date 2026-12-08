// Aplica a cor primária da academia nas variáveis de accent do HeroUI.
// Fica no <html> para alcançar também menus e modais renderizados em portal.

const ACCENT_VARIABLES = [
  '--accent',
  '--accent-hover',
  '--accent-foreground',
  '--accent-soft',
  '--accent-soft-foreground',
  '--accent-soft-hover',
  '--brand',
  '--brand-foreground',
  '--brand-soft',
  '--brand-soft-foreground',
] as const;

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Texto escuro sobre cores claras e branco sobre cores escuras.
export function contrastForeground(hex: string): string {
  return relativeLuminance(hex) > 0.4 ? '#0f172a' : '#ffffff';
}

export function applyAccentTheme(primaryHex: string): void {
  const style = document.documentElement.style;

  style.setProperty('--accent', primaryHex);
  style.setProperty('--accent-hover', `color-mix(in srgb, ${primaryHex} 85%, black)`);
  style.setProperty('--accent-foreground', contrastForeground(primaryHex));
  style.setProperty('--accent-soft', `color-mix(in srgb, ${primaryHex} 15%, white)`);
  style.setProperty('--accent-soft-foreground', primaryHex);
  style.setProperty('--accent-soft-hover', `color-mix(in srgb, ${primaryHex} 25%, white)`);

  // Marca usada pelo menu lateral.
  style.setProperty('--brand', primaryHex);
  style.setProperty('--brand-foreground', contrastForeground(primaryHex));
  style.setProperty('--brand-soft', `color-mix(in srgb, ${primaryHex} 15%, white)`);
  style.setProperty('--brand-soft-foreground', `color-mix(in srgb, ${primaryHex} 75%, black)`);
}

// Cache por academia, para aplicar a cor antes da resposta da API e evitar o flash
// do azul padrão no refresh. Só guarda a cor primária, que não é dado sensível.
const cacheKey = (tenantId: string) => `gm_theme:${tenantId}`;

export function readCachedAccentTheme(tenantId: string): string | null {
  try {
    return localStorage.getItem(cacheKey(tenantId));
  } catch {
    return null;
  }
}

export function cacheAccentTheme(tenantId: string, primaryHex: string): void {
  try {
    localStorage.setItem(cacheKey(tenantId), primaryHex);
  } catch {
    // Armazenamento indisponível (modo privado, cota cheia): o tema só não fica salvo.
  }
}

export function clearAccentTheme(): void {
  const style = document.documentElement.style;
  ACCENT_VARIABLES.forEach((variable) => style.removeProperty(variable));
}
