"use client";

import React from "react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { isValidPlate, normalizePlate, plateSlug } from "@/lib/plate";

type SearchBoxProps = {
  defaultValue?: string;
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
  onSearch?: (plateNumber: string) => void;
};

export function SearchBox({
  defaultValue = "",
  size = "md",
  isLoading = false,
  onSearch
}: SearchBoxProps) {
  const router = useRouter();
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState("");

  const inputId = `plate-search-${size}`;

  function submitSearch() {
    const normalized = normalizePlate(value);

    if (!isValidPlate(normalized)) {
      setError("Biển số chưa đúng định dạng. Ví dụ: 51A-12345 hoặc 51A1-23456.");
      return;
    }

    setError("");
    onSearch?.(normalized);

    if (!onSearch) {
      router.push(`/ket-qua/${plateSlug(normalized)}`);
    }
  }

  return (
    <form
      className={`search-box search-box--${size}`}
      onSubmit={(event) => {
        event.preventDefault();
        submitSearch();
      }}
    >
      <label htmlFor={inputId}>Biển số xe</label>
      <div className="search-box__row">
        <input
          id={inputId}
          value={value}
          onChange={(event) => {
            setValue(event.target.value.toUpperCase());
            if (error) {
              setError("");
            }
          }}
          placeholder="VD: 51A-12345"
          autoComplete="off"
          inputMode="text"
        />
        <button type="submit" disabled={isLoading}>
          {isLoading ? "Đang tra cứu..." : "Tra cứu"}
        </button>
      </div>
      {error ? <p className="form-error">{error}</p> : null}
    </form>
  );
}
