import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/**
 * Homepage section title: "About <em>Me</em>", a short accent bar and an
 * optional intro line. One component so every section reads the same.
 */
export default function SectionHeading({ lead, accent, children, id }: { lead?: string; accent: string; children?: ReactNode; id?: string }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.5 }}
      className="sec-head"
    >
      <h2 id={id}>
        {lead ? `${lead} ` : null}
        <em>{accent}</em>
      </h2>
      <span className="sec-head__bar" aria-hidden="true" />
      {children ? <p>{children}</p> : null}
    </motion.header>
  );
}
