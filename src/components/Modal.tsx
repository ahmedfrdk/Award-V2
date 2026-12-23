import React, { useEffect, useState } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
  alignBottom?: boolean;
  disableBackdropClose?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  children,
  maxWidthClass = 'max-w-md',
  alignBottom = false,
  disableBackdropClose = false,
}) => {
  const [visible, setVisible] = useState(open);

  useEffect(() => {
    setVisible(open);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !disableBackdropClose) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, disableBackdropClose]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        alignBottom ? 'items-end justify-center' : 'items-center justify-center p-4'
      } bg-black/55 backdrop-blur-[2px]`}
      onClick={() => {
        if (!disableBackdropClose) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} ${
          alignBottom ? 'rounded-t-2xl max-h-[88vh]' : 'rounded-2xl max-h-[90vh]'
        } bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] shadow-2xl overflow-hidden flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
};
