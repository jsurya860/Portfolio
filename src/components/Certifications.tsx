import { Award, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
import SectionHeading from './SectionHeading';

interface Cert {
  id: string;
  title: string;
  issuer?: string;
  date?: string;
  url?: string;
}

const defaultCerts: Cert[] = [
  { id: 'c1', title: 'Introduction to Cybersecurity', issuer: 'Credly', date: '', url: 'https://www.credly.com/badges/979eee55-4f5d-4f12-ae82-e42542e8534f/linked_in_profile' },
  { id: 'c2', title: 'Webservices API Testing with Postman', issuer: 'Udemy/Postman', date: '', url: 'https://ude.my/UC-94bcb8a8-2448-4104-bcbd-6a1d67384bd2' },
  { id: 'c3', title: 'Hands-On Introduction: SQL', issuer: 'LinkedIn Learning', date: '', url: 'https://www.linkedin.com/learning/certificates/e560b8aaba46d2e6e7e3f54135c7bcfcebff51329fc6862c1274de28bdc525e9?lipi=urn%3Ali%3Apage%3Ad_flagship3_profile_view_base_certifications_details%3B4w75NuCiSYGdKZfHcnedzw%3D%3D' },
  { id: 'c4', title: 'Advanced JMeter', issuer: 'LinkedIn Learning', date: '', url: 'https://www.linkedin.com/learning/certificates/95639232a3b5e4b8c4670a57b67f6ff1a74d5f7d85c1b5a24c346e2ca99c8aba' },
];

export default function Certifications() {
  return (
    <section id="certifications" className="relative py-10 sm:py-14 md:py-20 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <SectionHeading accent="Certifications" />
        <ul className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {defaultCerts.map((cert, i) => (
            <motion.li
              key={cert.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
            >
              <a
                href={cert.url}
                target="_blank"
                rel="noopener noreferrer"
                className="home-card home-card--link group h-full flex items-start gap-3 p-4"
              >
                <span className="home-icon w-10 h-10"><Award className="w-5 h-5" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold leading-snug text-[var(--text-primary)]">{cert.title}</span>
                  <span className="mt-1 block text-xs text-[var(--text-secondary)]">{cert.issuer}{cert.date ? ` · ${cert.date}` : ''}</span>
                </span>
                <ArrowUpRight className="w-4 h-4 shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--accent-primary)] transition-colors" aria-label="Opens the certificate" />
              </a>
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
