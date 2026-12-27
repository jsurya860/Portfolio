import { useState } from 'react';
import { Send, CheckCircle, AlertCircle, Mail, User, MessageSquare, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';
import { SOCIAL_ICONS, useSocialLinks } from '../lib/useSocialLinks';

const SUBJECTS = [
  { value: 'collaboration', label: 'Project Collaboration' },
  { value: 'opportunity',   label: 'Job Opportunity' },
  { value: 'consulting',    label: 'Consulting / Freelance' },
  { value: 'general',       label: 'General Inquiry' },
];

export default function Contact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: 'collaboration',
    message: '',
    website: '', // Honeypot field
  });
  const socials = useSocialLinks();
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // 🛡️ HONEYPOT CHECK: If the 'website' field is filled, it's a bot.
    if (formData.website) {
      console.warn('Bot detected via honeypot.');
      setStatus('submitting');
      // Simulate a success to trick the bot into thinking it succeeded
      setTimeout(() => {
        setStatus('success');
        setFormData({ name: '', email: '', subject: 'collaboration', message: '', website: '' });
      }, 1000);
      return;
    }

    setStatus('submitting');

    const serviceId  = import.meta.env.VITE_EMAILJS_SERVICE_ID;
    const templateId = import.meta.env.VITE_EMAILJS_TEMPLATE_ID;
    const publicKey  = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

    if (!serviceId || !templateId || !publicKey) {
      setStatus('error');
      return;
    }

    try {
      const { default: emailjs } = await import('@emailjs/browser');
      await emailjs.send(serviceId, templateId, {
        from_name:  formData.name,
        from_email: formData.email,
        message:    `[${SUBJECTS.find(s => s.value === formData.subject)?.label}]\n\n${formData.message}`,
        to_name:    'Surya',
      }, publicKey);

      setStatus('success');
      setTimeout(() => {
        setStatus('idle');
        setFormData({ name: '', email: '', subject: 'collaboration', message: '', website: '' });
      }, 5000);
    } catch {
      setStatus('error');
    }
  };

  const inputClass =
    'w-full px-4 py-3 rounded-xl focus:outline-none focus:ring-2 transition-all duration-200 text-sm ' +
    'contact-input text-[var(--text-primary)] placeholder-[var(--text-tertiary)] ' +
    'focus:border-[var(--accent-primary)] focus:ring-[rgb(var(--accent-rgb)_/_0.14)]';

  const labelClass = 'block text-[13px] font-semibold text-[var(--text-primary)] mb-1.5';
  const email = socials.find((l) => l.url.startsWith('mailto:'))?.url.replace('mailto:', '');

  return (
    <section id="contact" className="relative py-10 sm:py-14 md:py-20 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.5 }}
          className="contact-banner px-5 py-10 sm:p-10 lg:p-14"
        >
          <img src="/assets/hunt/himalaya.webp" alt="" aria-hidden="true" loading="lazy" className="contact-banner__mountains" width={1600} height={534} />

          <div className="relative grid lg:grid-cols-[1fr_1.1fr] gap-10 lg:gap-14 items-center">
            <div className="text-center lg:text-left">
              <span className="home-icon home-icon--round w-14 h-14 contact-plane" aria-hidden="true">
                <Send className="w-6 h-6 -rotate-12" />
              </span>
              <h2 className="mt-6 text-[clamp(1.75rem,3.2vw,2.5rem)] font-extrabold tracking-[-0.025em] leading-tight text-[var(--text-primary)]">
                Get in <span className="text-[var(--accent-primary)]">Touch</span>
              </h2>
              <p className="mt-4 max-w-md mx-auto lg:mx-0 text-[15px] leading-relaxed text-[var(--text-secondary)]">
                Have a project in mind, a QA role to fill or just want to say hi? Send a message and I'll reply within a day.
              </p>
              {email && (
                <a href={`mailto:${email}`} className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-primary)] hover:underline underline-offset-4">
                  <Mail className="w-4 h-4" /> {email}
                </a>
              )}
              <ul className="mt-5 flex justify-center lg:justify-start gap-2" aria-label="Find me online">
                {socials.filter((l) => !l.url.startsWith('mailto:')).map((l) => {
                  const Icon = SOCIAL_ICONS[l.icon_type] ?? SOCIAL_ICONS.Globe;
                  return (
                    <li key={l.id}>
                      <a href={l.url} target="_blank" rel="noopener noreferrer" aria-label={l.platform}
                        className="contact-chip w-10 h-10 inline-flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:border-[var(--accent-line)] transition-colors">
                        <Icon className="w-[18px] h-[18px]" />
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="contact-form p-6 sm:p-8 min-w-0">
          {status === 'success' ? (
            <div className="bg-[var(--accent-soft)] dark:bg-[rgb(var(--accent-rgb)_/_0.08)] border border-[var(--accent-line)] dark:border-[rgb(var(--accent-rgb)_/_0.25)] rounded-2xl p-10 text-center">
              <CheckCircle className="w-12 h-12 text-[var(--accent-primary)] dark:text-[var(--accent-primary)] mx-auto mb-4" />
              <h3 className="text-xl font-bold text-primary mb-2">Message Sent!</h3>
              <p className="text-sm text-secondary">Thanks for reaching out. I'll get back to you within 24 hours.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* 🛡️ HONEYPOT FIELD (Hidden) */}
              <div className="hidden">
                <input
                  type="text"
                  name="website"
                  value={formData.website}
                  onChange={(e) => setFormData((p) => ({ ...p, website: e.target.value }))}
                  tabIndex={-1}
                  autoComplete="off"
                />
              </div>

              {/* Name + Email */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className={labelClass}>
                    <span className="flex items-center gap-1.5">
                      <User className="w-3 h-3" /> Name <span className="text-[#EF4444]">*</span>
                    </span>
                  </label>
                  <input
                    type="text" id="name" name="name"
                    value={formData.name}
                    onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                    required
                    className={inputClass}
                    placeholder="Your name"
                    disabled={status === 'submitting'}
                  />
                </div>
                <div>
                  <label htmlFor="email" className={labelClass}>
                    <span className="flex items-center gap-1.5">
                      <Mail className="w-3 h-3" /> Email <span className="text-[#EF4444]">*</span>
                    </span>
                  </label>
                  <input
                    type="email" id="email" name="email"
                    value={formData.email}
                    onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                    required
                    className={inputClass}
                    placeholder="you@example.com"
                    disabled={status === 'submitting'}
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <label htmlFor="subject" className={labelClass}>Subject</label>
                <div className="relative">
                  <select
                    id="subject" name="subject"
                    value={formData.subject}
                    onChange={e => setFormData(p => ({ ...p, subject: e.target.value }))}
                    className={inputClass + ' appearance-none pr-10 cursor-pointer'}
                    disabled={status === 'submitting'}
                    style={{ colorScheme: 'light dark' }}
                  >
                    {SUBJECTS.map(s => (
                      <option
                        key={s.value}
                        value={s.value}
                        className="bg-[var(--bg-secondary)] dark:bg-[var(--bg-secondary)] text-[var(--text-primary)] dark:text-[var(--text-primary)] py-2"
                      >
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--accent-primary)] dark:text-[var(--accent-primary)]" />
                </div>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="message" className={labelClass}>
                  <span className="flex items-center gap-1.5">
                    <MessageSquare className="w-3 h-3" /> Message <span className="text-[#EF4444]">*</span>
                  </span>
                </label>
                <textarea
                  id="message" name="message"
                  value={formData.message}
                  onChange={e => setFormData(p => ({ ...p, message: e.target.value }))}
                  required rows={5}
                  className={`${inputClass} resize-none`}
                  placeholder="Tell me about your project or how I can help..."
                  disabled={status === 'submitting'}
                />
              </div>

              {status === 'error' && (
                <div className="bg-[#FEF2F2] dark:bg-[rgba(239,68,68,0.08)] border border-[#FCA5A5] dark:border-[rgba(239,68,68,0.25)] rounded-xl p-4 flex items-center gap-3">
                  <AlertCircle className="w-5 h-5 text-[#DC2626] dark:text-[#EF4444] shrink-0" />
                  <p className="text-sm text-[#DC2626] dark:text-[#EF4444]">Something went wrong. Please try again or email me directly.</p>
                </div>
              )}

              <button
                type="submit"
                disabled={status === 'submitting'}
                className="home-btn home-btn--primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {status === 'submitting' ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[var(--on-accent)] border-t-transparent rounded-full animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    Send Message
                  </>
                )}
              </button>

            </form>
          )}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

