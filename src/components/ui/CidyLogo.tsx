import { cn } from "@/lib/utils";

interface CidyLogoProps {
  className?: string;
  size?: number;
}

export function CidyLogo({ className, size = 28 }: CidyLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Cidy"
      className={cn("shrink-0", className)}
    >
      <rect x="4" y="9" width="5.5" height="14" rx="2.75" fill="#2563EB" />
      <rect x="13.25" y="4" width="5.5" height="24" rx="2.75" fill="#3B82F6" />
      <rect x="22.5" y="11" width="5.5" height="12" rx="2.75" fill="#93C5FD" />
    </svg>
  );
}
