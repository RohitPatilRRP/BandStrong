import React from "react";
import { clsx } from "clsx";

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className, onClick }) => (
  <div
    onClick={onClick}
    className={clsx(
      "rounded-2xl border border-brand-border bg-brand-card p-4 shadow-sm transition-colors",
      onClick && "cursor-pointer hover:border-zinc-700",
      className
    )}
  >
    {children}
  </div>
);

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "ghost" | "danger";
    size?: "sm" | "md" | "lg";
  }
> = ({ variant = "primary", size = "md", className, children, ...props }) => {
  const variants = {
    primary: "bg-emerald-500 text-zinc-950 hover:bg-emerald-400 font-semibold",
    secondary: "bg-zinc-800 text-zinc-100 hover:bg-zinc-700 border border-zinc-700 font-medium",
    ghost: "bg-transparent text-zinc-300 hover:bg-zinc-800/70 hover:text-zinc-100",
    danger: "bg-rose-500/15 text-rose-400 border border-rose-500/30 hover:bg-rose-500/25 font-medium",
  };
  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-lg min-h-[34px]",
    md: "px-4 py-2.5 text-sm rounded-xl min-h-[44px]",
    lg: "px-5 py-3 text-base rounded-xl min-h-[48px]",
  };
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

export const Badge: React.FC<{
  children: React.ReactNode;
  tone?: "emerald" | "amber" | "cyan" | "rose" | "zinc";
  className?: string;
}> = ({ children, tone = "zinc", className }) => {
  const tones = {
    emerald: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    amber: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    cyan: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    rose: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    zinc: "bg-zinc-800 text-zinc-300 border-zinc-700",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
};

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-800 bg-brand-surface/60 px-6 py-10 text-center">
    {icon && <div className="mb-3 text-zinc-500">{icon}</div>}
    <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
    <p className="mt-1 max-w-sm text-sm text-zinc-400">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
