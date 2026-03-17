export function clsx(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function cn(...classes) {
  const { twMerge } = require('tailwind-merge');
  return twMerge(clsx(...classes));
}
