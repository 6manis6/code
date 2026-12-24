"use client";

import { useId, useState } from "react";

const MAX = 6;

// Text box with a short list of names starting with what was typed. Any other text is still accepted.
export default function SuggestInput({ label, value, options, onChange }: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const typed = value.trim().toLowerCase();
  const matches = options
    .filter((o) => o.toLowerCase().startsWith(typed) && o.toLowerCase() !== typed)
    .slice(0, MAX);
  const shown = open && matches.length > 0;

  const pick = (name: string) => {
    onChange(name);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!shown) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => (i < 0 && step < 0 ? matches.length - 1 : (i + step + matches.length) % matches.length));
    } else if (e.key === "Enter" && matches[active]) {
      e.preventDefault();
      pick(matches[active]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <label htmlFor={id} className="text-sm font-semibold">{label}</label>
      <input
        id={id}
        value={value}
        required
        autoComplete="off"
        role="combobox"
        aria-expanded={shown}
        aria-controls={`${id}-list`}
        aria-activedescendant={shown && matches[active] ? `${id}-${active}` : undefined}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
        className="mt-1 block h-10 w-full rounded border border-neutral-400 px-3"
      />
      {shown && (
        <ul id={`${id}-list`} role="listbox" className="absolute z-10 mt-1 w-full rounded border border-neutral-300 bg-white py-1 shadow-lg">
          {matches.map((name, i) => (
            <li
              key={name}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              // mousedown, so the pick happens before the box loses focus
              onMouseDown={(e) => {
                e.preventDefault();
                pick(name);
              }}
              className="cursor-pointer px-3 py-2 text-sm hover:bg-orange-50 aria-selected:bg-orange-50"
            >
              {name}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
