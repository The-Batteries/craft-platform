import React from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { X } from 'lucide-react';
import { cx } from '../foundation/cx';

export interface ModalFrameProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const ModalFrame: React.FC<ModalFrameProps> = ({
  open,
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-md',
}) => (
  <ModalOverlay
    isOpen={open}
    onOpenChange={(isOpen) => {
      if (!isOpen) onClose();
    }}
    isDismissable
    className="fixed inset-0 z-[var(--craft-z-modal)] flex items-center justify-center p-4"
  >
    <Modal className="w-full max-w-full">
      <Dialog
        aria-label={title}
        className={cx(
          'relative z-10 w-full rounded-lg border border-[var(--craft-border-default)] bg-[var(--craft-surface-panel)] p-5 space-y-4 shadow-2xl max-h-[88vh] overflow-y-auto outline-none',
          maxWidthClass,
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--craft-border-subtle)] pb-3">
          <div>
            <h2 className="font-[var(--font-display)] font-bold text-base text-[var(--craft-text-primary)]">
              {title}
            </h2>
            {subtitle && (
              <p className="text-[11px] text-[var(--craft-text-muted)] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="p-1 rounded text-[var(--craft-text-muted)] hover:text-[var(--craft-text-primary)] hover:bg-[var(--craft-surface-raised)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--craft-border-focus)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </Dialog>
    </Modal>
  </ModalOverlay>
);

