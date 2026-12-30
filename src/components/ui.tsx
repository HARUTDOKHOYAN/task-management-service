import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

const PATHS = {
  grid: "M2.5 2.5h4.5v4.5H2.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5H2.5zM9 9h4.5v4.5H9z",
  folder: "M2 4.5v7.5a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1H8L6.5 3.500H3a1 1 0 0 0-1 1z",
  archive: "M2 3h12v3H2zM3 6v7h10V6M6.500 9h3",
  plus: "M8 3v10M3 8h10",
  close: "M4 4l8 8M12 4l-8 8",
  trash: "M3 4.500h10M6 4.500V3h4v1.500M4.500 4.500l.5 8.500h6l.5-8.500",
  edit: "M3 13l.6-2.600L11 3l2 2-7.400 7.400z",
  check: "M3.500 8.500l3 3 6-7",
  left: "M10 3.500L5.500 8l4.500 4.500",
  right: "M6 3.500L10.500 8 6 12.500",
  star: "M8 2.200l1.750 3.600 3.950.55-2.850 2.800.67 3.930L8 11.200l-3.520 1.880.67-3.930L2.300 6.350l3.950-.55z",
  shuffle: "M2 4.500h2.500c3 0 4 7 7 7H14M2 11.500h2.500c1.200 0 2-1 2.600-2.200M9 6.700c.6-1.200 1.400-2.200 2.500-2.200H14M12.500 3L14 4.500 12.500 6M12.500 10l1.500 1.500-1.500 1.500",
};
export function Icon({ name, fill = false }: { name: keyof typeof PATHS; fill?: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function Check({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={onChange} aria-label={label} />
      <span><Icon name="check" /></span>
    </label>
  );
}

export function Bar({ value, color, label }: { value: number; color?: string; label: string }) {
  return (
    <div className="bar" role="img" aria-label={label}>
      <span style={{ width: `${Math.round(value * 100)}%`, background: color }} />
    </div>
  );
}

/** One line: type a name, press Enter, type the next one. */
export function QuickAdd({ label, placeholder, onAdd, children }: { label: string; placeholder: string; onAdd: (name: string) => void; children?: ReactNode }) {
  const [name, setName] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim());
    setName("");
  };
  return (
    <form className="quick" onSubmit={submit}>
      <input className="quick-input" type="text" aria-label={label} placeholder={placeholder} maxLength={300} value={name} onChange={(e) => setName(e.target.value)} />
      {children}
      <button className="btn" type="submit" disabled={!name.trim()}>Add</button>
    </form>
  );
}

/** Native dialog: traps focus, closes with Escape, and gives focus back. */
export function Modal({ title, submit, danger = false, extra, onSubmit, onClose, children }: {
  title: string; submit: string; danger?: boolean; extra?: ReactNode; onSubmit: () => void; onClose: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [opener] = useState(() => document.activeElement);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => { setTimeout(() => { if (opener instanceof HTMLElement && opener.isConnected) opener.focus(); }); };
  }, [opener]);
  return (
    <dialog className="modal" ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="modal-head">
        <h2>{title}</h2>
        <button className="icon-btn" type="button" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      </div>
      <div className="modal-body">{children}</div>
      <div className="modal-foot">
        {extra}
        <span className="grow" />
        <button className="btn" type="button" onClick={onClose}>Cancel</button>
        <button className={`btn ${danger ? "btn-danger" : "btn-main"}`} type="button" onClick={onSubmit}>{submit}</button>
      </div>
    </dialog>
  );
}
