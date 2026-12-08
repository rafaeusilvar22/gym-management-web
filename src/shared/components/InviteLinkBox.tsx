import { CopyLinkBox } from './CopyLinkBox';
import { buildInviteLink } from '../lib/invite';

interface InviteLinkBoxProps {
  token: string;
  email: string;
  expiresAt: string;
}

export function InviteLinkBox({ token, email, expiresAt }: InviteLinkBoxProps) {
  return (
    <CopyLinkBox
      title="Link de convite para o dono"
      description={`Envie este link para ${email}. Ele funciona uma vez e expira em ${new Date(expiresAt).toLocaleDateString('pt-BR')}.`}
      link={buildInviteLink(token)}
    />
  );
}
