"use client";

import { useEffect, useRef, useState } from "react";

export type DropdownOption = {
  value: string;
  label: string;
};

type Props = {
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  className?: string;
  id?: string;
};

export function CustomDropdown({
  value,
  options,
  onChange,
  ariaLabel,
  className = "",
  id,
}: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);

  const selectedOption = options.find((opt) => opt.value === value) || options[0];

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // Handle keyboard navigation
  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      setIsOpen(false);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        return;
      }

      const currentIndex = options.findIndex((opt) => opt.value === value);
      let nextIndex = currentIndex;
      if (event.key === "ArrowDown") {
        nextIndex = (currentIndex + 1) % options.length;
      } else {
        nextIndex = (currentIndex - 1 + options.length) % options.length;
      }
      onChange(options[nextIndex].value);
    }
  }

  function handleSelect(optValue: string) {
    onChange(optValue);
    setIsOpen(false);
  }

  return (
    <div
      ref={dropdownRef}
      className={`custom-dropdown-container ${className} ${isOpen ? "is-open" : ""}`}
      onKeyDown={handleKeyDown}
    >
      <button
        type="button"
        id={id}
        className="custom-dropdown-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={ariaLabel}
      >
        <span className="custom-dropdown-selected-label">{selectedOption?.label}</span>
        <svg
          className="custom-dropdown-chevron"
          width="12"
          height="8"
          viewBox="0 0 12 8"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M1.5 1.75L6 6.25L10.5 1.75"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <ul
        ref={listboxRef}
        className={`custom-dropdown-menu ${isOpen ? "is-visible" : ""}`}
        role="listbox"
        aria-label={ariaLabel}
      >
        {options.map((opt) => {
          const isSelected = opt.value === value;
          return (
            <li
              key={opt.value}
              className={`custom-dropdown-item ${isSelected ? "is-selected" : ""}`}
              role="option"
              aria-selected={isSelected}
              onClick={() => handleSelect(opt.value)}
            >
              <span className="custom-dropdown-item-label">{opt.label}</span>
              {isSelected && (
                <svg
                  className="custom-dropdown-check"
                  width="14"
                  height="11"
                  viewBox="0 0 14 11"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  <path
                    d="M1.5 5.5L5 9L12.5 1.5"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
