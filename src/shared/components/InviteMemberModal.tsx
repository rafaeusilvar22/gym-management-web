import { Button, FieldError, Form, Input, Label, Modal, TextField } from '@heroui/react';
import { useState } from 'react';
import { CopyLinkBox } from './CopyLinkBox';
import { api } from '../lib/api';
import { buildInviteLink } from '../lib/invite';

interface CreatedInvitation {
  token: string;
  email: string;
  expiresAt: string;
}

interface InviteMemberModalProps {
  isOpen: boolean;
  tenantId: string;
  role: 'TRAINER' | 'RECEPTIONIST';
  title: string;
  linkTitle: string;
  onClose: () => void;
  onInvited: () => void;
}

export function InviteMemberModal({ isOpen, tenantId, role, title, linkTitle, onClose, onInvited }: InviteMemberModalProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [invitation, setInvitation] = useState<CreatedInvitation | null>(null);

  // Limpa o estado ao fechar, para o próximo convite começar do zero.
  function handleClose() {
    setEmail('');
    setError(null);
    setInvitation(null);
    onClose();
  }

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const created = await api<CreatedInvitation>('/tenant/invitations', {
        method: 'POST',
        tenantId,
        body: { email: email.trim(), role },
      });
      setInvitation(created);
      onInvited();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível criar o convite');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={(open) => { if (!open) handleClose(); }}>
      <Modal.Container>
        <Modal.Dialog className="sm:max-w-[480px]">
          <Modal.CloseTrigger />
          <Modal.Header>
            <Modal.Heading>{title}</Modal.Heading>
          </Modal.Header>

          <Modal.Body>
            {invitation ? (
              <CopyLinkBox
                title={linkTitle}
                description={`Envie este link para ${invitation.email}. Ele funciona uma vez e expira em ${new Date(invitation.expiresAt).toLocaleDateString('pt-BR')}.`}
                link={buildInviteLink(invitation.token)}
              />
            ) : (
              <Form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <TextField isRequired name="email" type="email" value={email} onChange={setEmail} className="w-full">
                  <Label>E-mail do professor</Label>
                  <Input placeholder="professor@exemplo.com" />
                  <FieldError />
                </TextField>

                {error && (
                  <p role="alert" className="text-sm text-red-600">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-3">
                  <Button variant="tertiary" slot="close" onPress={handleClose}>
                    Cancelar
                  </Button>
                  <Button type="submit" isDisabled={submitting}>
                    {submitting ? 'Gerando...' : 'Gerar convite'}
                  </Button>
                </div>
              </Form>
            )}
          </Modal.Body>

          {invitation && (
            <Modal.Footer>
              <Button onPress={handleClose}>Concluir</Button>
            </Modal.Footer>
          )}
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
