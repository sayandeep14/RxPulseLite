"use client";

import { motion } from "framer-motion";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "@/lib/ui";

type ButtonProps = React.ComponentProps<typeof motion.button> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

export function Button({ variant = "primary", size = "md", className, children, ...props }: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      whileHover={{ y: -1 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      className={buttonClasses({ variant, size, className: className as string })}
      {...props}
    >
      {children}
    </motion.button>
  );
}
