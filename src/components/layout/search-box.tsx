import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

/** Familiar, prominent search with a large touch target and high-contrast action. */
export function SearchBox({ id, className, defaultValue }: { id: string; className?: string; defaultValue?: string }) {
  return (
    <form action="/search" method="get" role="search" className={cn("relative", className)}>
      <label htmlFor={id} className="sr-only">Search products</label>
      <input
        id={id}
        name="q"
        type="search"
        enterKeyHint="search"
        defaultValue={defaultValue}
        placeholder="Search products, books, phones..."
        className="h-14 w-full rounded-2xl border border-cyan-400/20 bg-slate-900/75 pl-5 pr-16 text-base text-slate-50 shadow-lg shadow-black/10 placeholder:text-slate-400 focus:border-cyan-300 focus:outline-none focus:ring-2 focus:ring-cyan-300/25"
      />
      <button
        type="submit"
        aria-label="Search"
        className="cyber-button absolute right-1.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl transition active:scale-95"
      >
        <Search className="size-5" aria-hidden />
      </button>
    </form>
  );
}
