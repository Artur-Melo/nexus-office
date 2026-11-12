import type { ReactNode } from 'react'
import { Modal } from './Modal'
import { Button } from './ui'

interface ConfirmDialogProps {
  open: boolean
  title: string
  message: ReactNode
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Confirmação obrigatória para operações destrutivas. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Excluir',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={busy ? () => undefined : onCancel}
      footer={
        <>
          <Button onClick={onCancel} disabled={busy}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Excluindo...' : confirmLabel}
          </Button>
        </>
      }
    >
      <p className="confirm-text">{message}</p>
      <p className="confirm-warning">Esta ação não pode ser desfeita.</p>
    </Modal>
  )
}
