"use client";
// STUB(Divyansh Rai): placeholder until Divyansh Rai lands real impl

import {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

export type TabItem = { id: string; label: string; content: ReactNode };

export function Tabs({ tabs, label }: { tabs: TabItem[]; label: string }) {
  const baseId = useId();
  const [selected, setSelected] = useState<string>(tabs[0]?.id ?? "");
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const focusIndex = (index: number) => {
    const count = tabs.length;
    const next = tabs[((index % count) + count) % count];
    setSelected(next.id);
    buttonRefs.current.get(next.id)?.focus();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    switch (event.key) {
      case "ArrowRight":
        focusIndex(index + 1);
        break;
      case "ArrowLeft":
        focusIndex(index - 1);
        break;
      case "Home":
        focusIndex(0);
        break;
      case "End":
        focusIndex(tabs.length - 1);
        break;
      default:
        return;
    }
    event.preventDefault();
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label={label}
        className="flex flex-wrap gap-1 border-b border-line"
      >
        {tabs.map((tab, index) => {
          const isSelected = tab.id === selected;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                if (el) buttonRefs.current.set(tab.id, el);
                else buttonRefs.current.delete(tab.id);
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setSelected(tab.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
              className={`min-h-[44px] min-w-[44px] border-b-2 px-3 font-sans text-sm font-medium transition duration-200 ease-out motion-reduce:transition-none active:scale-[0.98] motion-reduce:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isSelected
                  ? "border-accent text-ink"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.id}
          role="tabpanel"
          id={`${baseId}-panel-${tab.id}`}
          aria-labelledby={`${baseId}-tab-${tab.id}`}
          hidden={tab.id !== selected}
          tabIndex={0}
          className="pt-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {tab.content}
        </div>
      ))}
    </div>
  );
}
