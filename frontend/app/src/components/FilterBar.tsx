import { ChangeEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface FilterField {
  key: string;
  label?: string;
  type: "text" | "select" | "number" | "checkbox";
  options?: { value: string; label: string }[];
  placeholder?: string;
  width?: string; // tailwind class
}

export interface FilterBarProps {
  q: string;
  onQChange: (v: string) => void;
  fields: FilterField[];
  values: Record<string, string>;
  onChange: (key: string, value: string) => void;
  onClear: () => void;
  searchPlaceholder?: string;
  rightExtras?: ReactNode;
}

export function FilterBar({ q, onQChange, fields, values, onChange, onClear, searchPlaceholder, rightExtras }: FilterBarProps) {
  return (
    <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
      <div className="relative flex-1 max-w-md">
        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary text-[18px]">search</span>
        <input
          value={q}
          onChange={(e) => onQChange(e.target.value)}
          placeholder={searchPlaceholder ?? "Search…"}
          className="w-full pl-10 pr-4 py-2 border border-border-subtle rounded-lg bg-white focus:ring-2 focus:ring-primary-container focus:border-primary-container outline-none text-sm"
        />
      </div>
      {fields.map((f) => {
        if (f.type === "select") {
          return (
            <select
              key={f.key}
              value={values[f.key] ?? ""}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => onChange(f.key, e.target.value)}
              className={cn("px-3 py-2 text-sm border border-border-subtle rounded-lg bg-white", f.width)}
            >
              <option value="">{f.label ?? "All"}</option>
              {f.options?.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          );
        }
        if (f.type === "text") {
          return (
            <input
              key={f.key}
              type="text"
              value={values[f.key] ?? ""}
              onChange={(e) => onChange(f.key, e.target.value)}
              placeholder={f.placeholder ?? f.label}
              className={cn("px-3 py-2 text-sm border border-border-subtle rounded-lg bg-white", f.width)}
            />
          );
        }
        if (f.type === "number") {
          return (
            <input
              key={f.key}
              type="number"
              value={values[f.key] ?? ""}
              onChange={(e) => onChange(f.key, e.target.value)}
              placeholder={f.placeholder ?? f.label}
              className={cn("px-3 py-2 text-sm border border-border-subtle rounded-lg bg-white w-24", f.width)}
            />
          );
        }
        return null;
      })}
      <button onClick={onClear} className="px-3 py-2 text-sm border border-border-subtle rounded-lg hover:bg-surface-container-low">
        Reset
      </button>
      {rightExtras}
    </div>
  );
}
