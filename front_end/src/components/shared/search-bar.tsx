"use client";

import * as React from "react";
import { Search, X, Filter, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuCheckboxItem } from "@/components/ui/dropdown-menu";

interface SearchBarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  onSubmit?: (value: string) => void;
  filters?: FilterOption[];
  activeFilters?: string[];
  onFilterChange?: (filters: string[]) => void;
  showAdvancedFilters?: boolean;
  onAdvancedFiltersToggle?: () => void;
  className?: string;
}

interface FilterOption {
  key: string;
  label: string;
  options: { value: string; label: string }[];
}

export function SearchBar({
  placeholder = "Search...",
  value = "",
  onChange,
  onSubmit,
  filters = [],
  activeFilters = [],
  onFilterChange,
  showAdvancedFilters = false,
  onAdvancedFiltersToggle,
  className,
}: SearchBarProps) {
  const [localValue, setLocalValue] = React.useState(value);

  // Sync with the controlled `value` prop during render (no effect needed).
  const [prevValue, setPrevValue] = React.useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setLocalValue(value);
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    setLocalValue(newValue);
    onChange?.(newValue);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit?.(localValue);
  };

  const handleClear = () => {
    setLocalValue("");
    onChange?.("");
  };

  const toggleFilter = (filterValue: string) => {
    const newFilters = activeFilters.includes(filterValue)
      ? activeFilters.filter((f) => f !== filterValue)
      : [...activeFilters, filterValue];
    onFilterChange?.(newFilters);
  };

  const hasActiveFilters = activeFilters.length > 0;

  return (
    <div className={cn("flex flex-col gap-3 w-full", className)}>
      <form onSubmit={handleSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
          <Input
            type="search"
            placeholder={placeholder}
            value={localValue}
            onChange={handleChange}
            className="pl-9 pr-10 h-10 text-sm"
            aria-label="Search"
            autoComplete="off"
          />
          {localValue && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="absolute right-2 top-1/2 -translate-y-1/2 h-7 w-7 p-0"
              onClick={handleClear}
              aria-label="Clear search"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>

        {/* Filter Dropdown */}
        {filters.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant={hasActiveFilters ? "secondary" : "ghost"}
                size="sm"
                className="h-10 gap-2 px-3"
                aria-label={hasActiveFilters ? `${activeFilters.length} active filters` : "Filters"}
              >
                <Filter className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Filters</span>
                {hasActiveFilters && (
                  <span className="h-5 w-5 rounded-full bg-[var(--accent-bg)] text-[var(--accent)] text-xs font-medium flex items-center justify-center">
                    {activeFilters.length}
                  </span>
                )}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              {filters.map((filter) => (
                <div key={filter.key} className="py-2">
                  <p className="px-3 text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider mb-1">
                    {filter.label}
                  </p>
                  {filter.options.map((option) => (
                    <DropdownMenuCheckboxItem
                      key={`${filter.key}-${option.value}`}
                      checked={activeFilters.includes(option.value)}
                      onCheckedChange={() => toggleFilter(option.value)}
                      className="px-3 py-2 text-sm"
                    >
                      {option.label}
                    </DropdownMenuCheckboxItem>
                  ))}
                  <DropdownMenuSeparator className="my-2" />
                </div>
              ))}
              {hasActiveFilters && (
                <DropdownMenuItem
                  onSelect={() => onFilterChange?.([])}
                  className="text-[var(--critical)] focus:text-[var(--critical)]"
                >
                  Clear all filters
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {/* Advanced Filters Toggle */}
        {showAdvancedFilters && onAdvancedFiltersToggle && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-10 px-3"
            onClick={onAdvancedFiltersToggle}
            aria-label="Advanced filters"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Advanced</span>
          </Button>
        )}
      </form>
    </div>
  );
}