import { useEffect, useState } from 'react';
import { Briefcase, ChevronDown, GraduationCap, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import SectionHeading from './SectionHeading';
import { fetchEducation, type Education } from '../lib/supabase';

interface Experience {
    kind?: 'work' | 'community' | 'education';
    id: string;
    company: string;
    role: string;
    duration: string;
    description: string[];
    isCurrent?: boolean;
}

const defaultExperience: Experience[] = [
    {
        id: '1',
        company: 'CloudTech',
        role: 'Associate QA Engineer',
        duration: 'June 2025 - Present',
        isCurrent: true,
        description: [
            'Ensuring every part of the software—from what users see to the underlying systems—is reliable and secure.',
            'Guarding the core business systems to ensure invoices and customer accounts are handled without errors.',
            'Collaborating with developers and business analysts to turn complex requirements into high-quality software.',
            'Teaching the team how to build security into our software from day one.',
        ],
    },
    {
        id: '2',
        company: 'CloudTech',
        role: 'Quality Assurance Intern',
        duration: 'Feb 2025 - June 2025',
        description: [
            'Proactively finding and fixing software flaws to provide a seamless experience for the end user.',
            'Verifying that large-scale business applications handle data correctly and securely.',
            'Mastered the art of tracking issues and managing how we safely release new features to production.',
        ],
    },
    {
        id: '3',
        company: 'Microsoft Learn Student Ambassadors',
        kind: 'community',
        role: 'Student Ambassador',
        duration: 'Oct 2022 - Jun 2025',
        description: [
            'Helping fellow students learn about modern technology and how it can help their careers.',
            'Organizing community events and workshops to foster collaboration and shared learning.',
        ],
    },
    {
        id: '4',
        company: 'Leapfrog Technology, Inc.',
        kind: 'community',
        role: 'Leapfrog Student Partner',
        duration: 'Apr 2023 - Dec 2023',
        description: [
            'Building bridges between the tech industry and the next generation of engineers.',
            'Sharing professional resources and helping peers find their path in the technology world.',
        ],
    },
];

const defaultEducation: Education[] = [
    {
        id: 'e1',
        type: 'degree',
        title: 'Bachelor of Information Technology',
        subtitle: 'Computer Science',
        institution: 'Siddhanath Science Campus',
        date: '2021 - June 2025',
        version: 'v1.0',
        icon_type: 'GraduationCap',
        color: 'blue',
        display_order: 1,
    },
];

const ICON = { work: Briefcase, community: Users, education: GraduationCap };

/** Career timeline: jobs and community roles, then education (from Supabase, with defaults). */
export default function Experience() {
    const [education, setEducation] = useState<Education[]>(defaultEducation);
    // Phones show each role's headline only; the bullet points open on request.
    const [open, setOpen] = useState<Record<string, boolean>>({});

    useEffect(() => {
        fetchEducation().then((d) => d && d.length > 0 && setEducation(d));
    }, []);

    const items: Experience[] = [
        ...defaultExperience,
        ...[...education]
            .sort((a, b) => a.display_order - b.display_order)
            .map((e) => ({
                id: `edu-${e.id}`,
                kind: 'education' as const,
                role: e.title,
                company: e.subtitle ? `${e.institution} · ${e.subtitle}` : e.institution,
                duration: e.date,
                description: [],
            })),
    ];

    return (
        <section id="experience" className="relative py-10 sm:py-14 md:py-20 px-5 sm:px-6">
            <div className="max-w-5xl mx-auto">
                <SectionHeading lead="Career" accent="Timeline" />

                <ol className="tl space-y-4">
                    {items.map((exp, index) => {
                        const kind = exp.kind ?? 'work';
                        const Icon = ICON[kind];
                        const right = index % 2 === 1;
                        const tag = kind === 'education' ? 'Education' : exp.isCurrent ? 'Current' : kind === 'community' ? 'Community' : 'Previous';
                        return (
                            <motion.li
                                key={exp.id}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, margin: '-60px' }}
                                transition={{ duration: 0.45 }}
                                className="relative pl-12 md:pl-0"
                            >
                                <span className={`tl-dot ${exp.isCurrent ? '' : 'is-muted'}`} aria-hidden="true" />
                                <article className={`home-card p-4 sm:p-6 md:w-[calc(50%-36px)] ${right ? 'md:ml-auto' : ''}`}>
                                    <div className="flex items-start gap-4">
                                        <span className="home-icon"><Icon className="w-5 h-5" /></span>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className={`home-tag ${exp.isCurrent || kind === 'education' ? '' : 'home-tag--muted'}`}>{tag}</span>
                                                <span className="font-mono text-xs text-[var(--text-tertiary)]">{exp.duration}</span>
                                            </div>
                                            <h3 className="mt-2 text-base sm:text-lg font-bold leading-snug text-[var(--text-primary)]">{exp.role}</h3>
                                            <p className="text-sm font-medium text-[var(--accent-primary)]">{exp.company}</p>
                                        </div>
                                    </div>
                                    {exp.description.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => setOpen((o) => ({ ...o, [exp.id]: !o[exp.id] }))}
                                            aria-expanded={!!open[exp.id]}
                                            aria-controls={`tl-${exp.id}`}
                                            className="sm:hidden mt-3 inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--accent-primary)]"
                                        >
                                            {open[exp.id] ? 'Hide details' : 'Show details'}
                                            <ChevronDown className={`w-4 h-4 transition-transform ${open[exp.id] ? 'rotate-180' : ''}`} />
                                        </button>
                                    )}
                                    {exp.description.length > 0 && (
                                        <ul id={`tl-${exp.id}`} className={`mt-4 space-y-2 pl-[56px] max-sm:pl-0 max-sm:mt-3 ${open[exp.id] ? '' : 'max-sm:hidden'}`}>
                                            {exp.description.map((point, i) => (
                                                <li key={i} className="relative pl-4 text-sm leading-relaxed text-[var(--text-secondary)]">
                                                    <span className="absolute left-0 top-[9px] w-1.5 h-1.5 rounded-full bg-[var(--accent-line)]" aria-hidden="true" />
                                                    {point}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </article>
                            </motion.li>
                        );
                    })}
                </ol>
            </div>
        </section>
    );
}
