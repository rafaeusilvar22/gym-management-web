import { useEffect, useLayoutEffect } from 'react';
import { api } from '../../../shared/lib/api';
import {
  applyAccentTheme,
  cacheAccentTheme,
  clearAccentTheme,
  readCachedAccentTheme,
} from '../../../shared/lib/theme';

interface TenantBranding {
  branding: { primaryColor?: string; secondaryColor?: string } | null;
}

// Aplica o tema da academia enquanto o usuário estiver na área dela.
// O cache local é aplicado antes da primeira pintura (useLayoutEffect), e a
// API confirma ou atualiza a cor logo depois. Ao sair, volta ao padrão da plataforma.
export function useTenantTheme(tenantId: string): void {
  // Roda antes da pintura, então o usuário não vê o azul padrão no refresh.
  useLayoutEffect(() => {
    const cached = readCachedAccentTheme(tenantId);
    if (cached) applyAccentTheme(cached);
  }, [tenantId]);

  useEffect(() => {
    let active = true;

    api<TenantBranding>('/tenant/profile', { tenantId })
      .then((data) => {
        const primary = data.branding?.primaryColor;
        if (!active || !primary) return;
        applyAccentTheme(primary);
        cacheAccentTheme(tenantId, primary);
      })
      .catch(() => {
        // Sem resposta da API, mantém o tema já aplicado a partir do cache.
      });

    return () => {
      active = false;
      clearAccentTheme();
    };
  }, [tenantId]);
}
