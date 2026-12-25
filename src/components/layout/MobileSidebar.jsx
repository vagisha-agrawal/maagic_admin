import { useEffect } from 'react';
import { X } from 'lucide-react';
import { SidebarContent } from './Sidebar.jsx';

export function MobileSidebar({ isOpen, onClose, onRequestLogout }) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex md:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile Navigation Menu"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div className="relative flex w-[280px] max-w-[85vw] flex-1 flex-col shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="absolute right-3 top-3.5 z-10 flex h-10 w-10 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
        <SidebarContent
          collapsed={false}
          onNavigate={onClose}
          onRequestLogout={() => {
            onClose();
            onRequestLogout();
          }}
        />
      </div>
    </div>
  );
}
