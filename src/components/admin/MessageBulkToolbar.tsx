"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, CheckCheck, Trash2 } from "lucide-react";

/**
 * Toolbar for the messages list. It reads the checkboxes of the enclosing
 * form, so the list itself stays server-rendered.
 */
export function MessageBulkToolbar({ total }: { total: number }) {
  const [selected, setSelected] = useState(0);
  const allRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const form = document.getElementById("messages-form") as HTMLFormElement | null;
    if (!form) return;

    const boxes = () => Array.from(form.querySelectorAll<HTMLInputElement>('input[name="ids"]'));

    const sync = () => {
      const checked = boxes().filter((box) => box.checked).length;
      setSelected(checked);
      if (allRef.current) {
        allRef.current.checked = checked > 0 && checked === boxes().length;
        allRef.current.indeterminate = checked > 0 && checked < boxes().length;
      }
    };

    form.addEventListener("change", sync);
    sync();
    return () => form.removeEventListener("change", sync);
  }, [total]);

  function toggleAll() {
    const form = document.getElementById("messages-form") as HTMLFormElement | null;
    if (!form || !allRef.current) return;
    const next = allRef.current.checked;
    form.querySelectorAll<HTMLInputElement>('input[name="ids"]').forEach((box) => {
      box.checked = next;
    });
    setSelected(next ? form.querySelectorAll('input[name="ids"]').length : 0);
  }

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-panel border border-slate-200 bg-white px-3 py-2.5 sm:px-4">
      <label className="inline-flex items-center gap-2 text-[12px] font-medium text-slate-600">
        <input
          ref={allRef}
          type="checkbox"
          onChange={toggleAll}
          className="h-4 w-4 rounded border-slate-300 accent-industrial-600"
        />
        <span className="hidden sm:inline">Select all</span>
      </label>

      <span className="text-[12px] text-slate-400" aria-live="polite">
        {selected ? `${selected} selected` : `${total} messages`}
      </span>

      <div className="ms-auto flex flex-wrap items-center gap-2">
        <button
          type="submit"
          name="op"
          value="read"
          disabled={!selected}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:border-navy hover:text-navy disabled:opacity-40"
        >
          <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
          Mark read
        </button>
        <button
          type="submit"
          name="op"
          value="archived"
          disabled={!selected}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-2.5 py-1.5 text-[11.5px] font-medium text-slate-600 transition-colors hover:border-navy hover:text-navy disabled:opacity-40"
        >
          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
          Archive
        </button>
        <button
          type="submit"
          name="op"
          value="delete"
          disabled={!selected}
          onClick={(event) => {
            if (!window.confirm(`Delete ${selected} selected message(s)? This cannot be undone.`)) {
              event.preventDefault();
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-2.5 py-1.5 text-[11.5px] font-medium text-rose-600 transition-colors hover:bg-rose-50 disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Delete
        </button>
      </div>
    </div>
  );
}
