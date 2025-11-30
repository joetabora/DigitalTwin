"use client";

import { motion } from "framer-motion";

export function Footer() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="flex flex-col items-center justify-center gap-4 text-center"
        >
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} DigitalTwin. All rights reserved.
          </p>
        </motion.div>
      </div>
    </footer>
  );
}

