import { TrendingUp, CheckCircle, Award, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { fetchAchievements, type Achievement } from '../lib/supabase';
import { motion } from 'framer-motion';
import SectionHeading from './SectionHeading';

const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  TrendingUp,
  AlertCircle: Award,
  CheckCircle,
  Clock: Users,
  Award,
  Users,
};

const defaultAchievements: Achievement[] = [
  {
    id: '1',
    title: 'Microsoft Learn Student Ambassador',
    metric: 'Beta Level',
    description: 'Recognized for building technical communities, leading workshops, and mentoring peers in technology.',
    icon_type: 'CheckCircle',
    color: 'green',
    status: 'ACTIVE',
    display_order: 1,
  },
  {
    id: '2',
    title: 'Leapfrog Student Partner',
    metric: 'Partner',
    description: 'Served as campus technology influencer, connecting students with industry resources and opportunities.',
    icon_type: 'TrendingUp',
    color: 'blue',
    status: 'VERIFIED',
    display_order: 2,
  },
  {
    id: '3',
    title: 'Workshop Leadership',
    metric: '15+ Sessions',
    description: 'Organized and led technical workshops and knowledge-sharing sessions on campus.',
    icon_type: 'Clock',
    color: 'purple',
    status: 'COMPLETED',
    display_order: 3,
  },
  {
    id: '4',
    title: 'Good Mentor Certification',
    metric: 'Certified',
    description: 'Earned "Being a Good Mentor" certification for excellence in knowledge transfer and student empowerment.',
    icon_type: 'AlertCircle',
    color: 'red',
    status: 'EARNED',
    display_order: 4,
  },
];

export default function Achievements() {
  const [items, setItems] = useState<Achievement[]>(defaultAchievements);

  useEffect(() => {
    fetchAchievements().then((d) => d && d.length > 0 && setItems(d));
  }, []);

  return (
    <section id="achievements" className="relative py-10 sm:py-14 md:py-20 px-5 sm:px-6">
      <div className="max-w-6xl mx-auto">
        <SectionHeading lead="Key" accent="Achievements" />
        <ul className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {items.map((a, i) => {
            const Icon = iconMap[a.icon_type] || TrendingUp;
            return (
              <motion.li
                key={a.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.4, delay: i * 0.06 }}
                className="home-card p-4 sm:p-5 flex flex-col"
              >
                <div className="flex items-center justify-between gap-3">
                  <span className="home-icon home-icon--round"><Icon className="w-5 h-5" /></span>
                  <span className="home-tag home-tag--muted max-sm:hidden">{a.status.charAt(0) + a.status.slice(1).toLowerCase()}</span>
                </div>
                <h3 className="mt-3 sm:mt-4 text-sm sm:text-[15px] font-bold leading-snug text-[var(--text-primary)]">{a.title}</h3>
                <p className="mt-1 text-sm font-semibold text-[var(--accent-primary)]">{a.metric}</p>
                <p className="mt-3 text-[13px] leading-relaxed text-[var(--text-secondary)] max-sm:hidden">{a.description}</p>
              </motion.li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
