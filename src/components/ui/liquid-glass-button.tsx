"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const liquidButtonVariants = cva(
  "group relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-xl border text-sm font-semibold transition-[transform,filter,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border-white/45 bg-blue-600/85 text-white shadow-[0_8px_24px_rgba(37,99,235,0.25),inset_1px_1px_0_rgba(255,255,255,0.55),inset_-1px_-1px_0_rgba(15,23,42,0.2)] hover:-translate-y-0.5 hover:brightness-110 active:translate-y-px active:brightness-95 dark:border-white/15 dark:bg-blue-500/75",
        outline:
          "border-white/70 bg-white/55 text-slate-800 shadow-[0_6px_20px_rgba(15,23,42,0.08),inset_1px_1px_0_rgba(255,255,255,0.9),inset_-1px_-1px_0_rgba(15,23,42,0.08)] hover:-translate-y-0.5 hover:bg-white/75 active:translate-y-px dark:border-white/15 dark:bg-slate-900/55 dark:text-white dark:hover:bg-slate-800/75",
        destructive:
          "border-white/35 bg-red-600/85 text-white shadow-[0_8px_22px_rgba(220,38,38,0.2),inset_1px_1px_0_rgba(255,255,255,0.45),inset_-1px_-1px_0_rgba(69,10,10,0.25)] hover:-translate-y-0.5 hover:brightness-110 active:translate-y-px",
        ghost:
          "border-transparent bg-transparent text-slate-700 shadow-none hover:bg-white/50 dark:text-slate-200 dark:hover:bg-white/10",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-11 px-8",
        icon: "h-9 w-9 p-0",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface LiquidButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof liquidButtonVariants> {
  asChild?: boolean;
}

const LiquidButton = React.forwardRef<HTMLButtonElement, LiquidButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const filterId = `liquid-glass-${React.useId().replace(/:/g, "")}`;

    return (
      <Comp
        ref={ref}
        className={cn(liquidButtonVariants({ variant, size }), className)}
        {...props}
      >
        <span
          aria-hidden="true"
          className="absolute inset-0 z-0 bg-inherit backdrop-blur-md"
          style={{ backdropFilter: `url(#${filterId}) blur(10px)` }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2 top-px h-1/2 rounded-full bg-gradient-to-b from-white/35 to-transparent opacity-80"
        />
        <span className="relative z-10 inline-flex items-center justify-center gap-2">
          {children}
        </span>
        <GlassFilter id={filterId} />
      </Comp>
    );
  },
);

LiquidButton.displayName = "LiquidButton";

function GlassFilter({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className="absolute h-0 w-0">
      <defs>
        <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="1" seed="1" result="noise" />
          <feGaussianBlur in="noise" stdDeviation="2" result="blurredNoise" />
          <feDisplacementMap in="SourceGraphic" in2="blurredNoise" scale="18" xChannelSelector="R" yChannelSelector="B" />
        </filter>
      </defs>
    </svg>
  );
}

export { LiquidButton, liquidButtonVariants };
