"use client";

import React, { forwardRef } from "react";
import { Loader2 } from "lucide-react";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "glass"
  | "subtle"
  | "danger"
  | "destructive"
  | "ghost";

export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-accent-blue hover:bg-accent-blue-hover text-white shadow-lg shadow-blue-500/25 border border-transparent active:scale-[0.98]",
  secondary:
    "bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/10 shadow-glass active:scale-[0.98]",
  glass:
    "apple-button text-white backdrop-blur-md shadow-glass active:scale-[0.98]",
  subtle:
    "bg-white/[0.05] hover:bg-white/[0.10] text-content-secondary hover:text-white border border-white/[0.08] active:scale-[0.98]",
  danger:
    "bg-accent-coral hover:bg-accent-coral-hover text-white shadow-lg shadow-red-500/25 border border-transparent active:scale-[0.98]",
  destructive:
    "bg-accent-coral hover:bg-accent-coral-hover text-white shadow-lg shadow-red-500/25 border border-transparent active:scale-[0.98]",
  ghost:
    "bg-transparent hover:bg-white/[0.07] text-content-secondary hover:text-white border border-transparent",
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 min-h-[44px] text-body-sm font-medium rounded-xl gap-1.5",
  md: "px-4 py-2 min-h-[44px] text-body-md font-semibold rounded-2xl gap-2",
  lg: "px-6 py-3 min-h-[44px] text-body-lg font-semibold rounded-2xl gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      className = "",
      disabled,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={`inline-flex items-center justify-center transition-all duration-200 select-none disabled:opacity-40 disabled:pointer-events-none disabled:active:scale-100 ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
        {...props}
      >
        {isLoading ? (
          <Loader2 className="w-4 h-4 animate-spin text-current shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        {children && <span>{children}</span>}
        {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = "Button";
