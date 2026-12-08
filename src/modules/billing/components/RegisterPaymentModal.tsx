import { Button, Label, ListBox, Modal, Select } from '@heroui/react';
import { useState } from 'react';
import { api } from '../../../shared/lib/api';
import {
  METHOD_LABELS,
  formatCents,
  formatDate,
  paymentCoverage,
  type BillingPeriod,
  type PaymentMethod,
} from '../lib/billing';

export interface PayableContract {
  id: string;
  planName: string;
  priceCents: number;
  periodicity: BillingPeriod;
  nextDueDate: string;
}

interface RegisterPaymentModalProps {
  isOpen: boolean;
  tenantId: string;
  contract: PayableContract;
  onClose: () => void;
  onRegistered: () => void;
}

const MAX_PERIODS = 12;
const PERIOD_OPTIONS = Array.from({ length: MAX_PERIODS }, (_, index) => index + 1);

export function RegisterPaymentModal({
  isOpen,
  tenantId,
  contract,
  onClose,
  onRegistered,
}: RegisterPaymentModalProps) {
  const [method, setMethod] = useState<PaymentMethod>('PIX');
  const [periods, setPeriods] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const coverage = paymentCoverage(contract.nextDueDate, contract.periodicity, periods);
  const total = contract.priceCents * periods;

  function reset() {
    setMethod('PIX');
    setPeriods(1);
    setError(null);
  }

  function handleClose() {
    reset();
    onClose();
  }

  async function handleConfirm() {
    setError(null);
    setSubmitting(true);

    try {
      await api(`/tenant/contracts/${contract.id}/payments`, {
        method: 'POST',
        tenantId,
        body: { method, periods },
      });
      reset();
      onRegistered();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível registrar o pagamento');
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
            <Modal.Heading>Registrar pagamento</Modal.Heading>
          </Modal.Header>

          <Modal.Body>
            <div className="flex flex-col gap-5">
              <p className="text-sm text-slate-600">
                {contract.planName} · {formatCents(contract.priceCents)} por mensalidade
              </p>

              <Select
                value={String(periods)}
                onChange={(key) => setPeriods(key == null ? 1 : Number(key))}
                className="w-full"
              >
                <Label>Quantas mensalidades?</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {PERIOD_OPTIONS.map((count) => {
                      const label = `${count} ${count === 1 ? 'mensalidade' : 'mensalidades'}`;
                      return (
                        <ListBox.Item key={count} id={String(count)} textValue={label}>
                          {label}
                          <ListBox.ItemIndicator />
                        </ListBox.Item>
                      );
                    })}
                  </ListBox>
                </Select.Popover>
              </Select>

              <Select
                value={method}
                onChange={(key) => setMethod((key ?? 'PIX') as PaymentMethod)}
                className="w-full"
              >
                <Label>Forma de pagamento</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {(Object.keys(METHOD_LABELS) as PaymentMethod[]).map((key) => (
                      <ListBox.Item key={key} id={key} textValue={METHOD_LABELS[key]}>
                        {METHOD_LABELS[key]}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>

              <div className="space-y-1 rounded-lg bg-slate-50 p-4 text-sm">
                <p className="font-medium">Total: {formatCents(total)}</p>
                <p>
                  Cobre de {formatDate(coverage.fromIso)} até {formatDate(coverage.toIso)}.
                </p>
                <p>Próximo vencimento: {formatDate(coverage.nextDueIso)}.</p>
              </div>

              {error && (
                <p role="alert" className="text-sm text-red-600">
                  {error}
                </p>
              )}
            </div>
          </Modal.Body>

          <Modal.Footer>
            <Button variant="tertiary" slot="close" onPress={handleClose}>
              Cancelar
            </Button>
            <Button isDisabled={submitting} onPress={() => void handleConfirm()}>
              {submitting ? 'Registrando...' : `Confirmar pagamento de ${formatCents(total)}`}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
