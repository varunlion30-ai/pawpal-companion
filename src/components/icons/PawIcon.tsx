import { cn } from "@/lib/utils";

interface PawIconProps {
  className?: string;
  size?: number;
}

export function PawIcon({ className, size = 24 }: PawIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={cn("", className)}
    >
      <path d="M12 10.5c-2.5 0-4.5 2.5-4.5 5.5s2 4.5 4.5 4.5 4.5-2 4.5-4.5-2-5.5-4.5-5.5z" />
      <ellipse cx="6.5" cy="9" rx="2.5" ry="3" />
      <ellipse cx="17.5" cy="9" rx="2.5" ry="3" />
      <ellipse cx="9" cy="5" rx="2" ry="2.5" />
      <ellipse cx="15" cy="5" rx="2" ry="2.5" />
    </svg>
  );
}

export function PawPrintPattern({ className }: { className?: string }) {
  return (
    <div className={cn("absolute inset-0 pointer-events-none overflow-hidden opacity-5", className)}>
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="pawPattern" x="0" y="0" width="80" height="80" patternUnits="userSpaceOnUse">
            <g fill="currentColor" transform="rotate(-15 40 40)">
              <ellipse cx="40" cy="45" rx="8" ry="10" />
              <ellipse cx="28" cy="35" rx="5" ry="6" />
              <ellipse cx="52" cy="35" rx="5" ry="6" />
              <ellipse cx="32" cy="25" rx="4" ry="5" />
              <ellipse cx="48" cy="25" rx="4" ry="5" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#pawPattern)" />
      </svg>
    </div>
  );
}
