import { useEffect } from "react";
import { useStore } from "../store";

export function Flag() {
  const flag = useStore((s) => s.flag);
  const hide = useStore((s) => s.hideFlag);
  useEffect(() => {
    if (!flag) return;
    const timer = setTimeout(hide, 6000);
    return () => clearTimeout(timer);
  }, [flag, hide]);
  return (
    <div className="flag-spot" role="status">
      {flag && (
        <div className="flag">
          <span>{flag.text}</span>
          {flag.undo && <button type="button" onClick={() => { hide(); flag.undo?.(); }}>Undo</button>}
        </div>
      )}
    </div>
  );
}
