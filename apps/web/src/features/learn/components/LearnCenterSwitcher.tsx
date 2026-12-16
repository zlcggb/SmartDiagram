import { Link } from 'react-router-dom';
import { Compass, Newspaper } from 'lucide-react';

export interface LearnCenterSwitcherProps {
  active: 'paths' | 'radar';
  className?: string;
}

export function LearnCenterSwitcher({ active, className = '' }: LearnCenterSwitcherProps) {
  return (
    <nav
      aria-label="学习中心子模块"
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-full border border-slate-200/85 bg-slate-100/90 p-0.5 ${className}`}
    >
      <Link
        to="/learn"
        aria-current={active === 'paths' ? 'page' : undefined}
        className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11.5px] transition xl:text-[12px] ${
          active === 'paths'
            ? 'bg-white font-semibold text-slate-900 shadow-2xs'
            : 'font-medium text-slate-600 hover:text-slate-900'
        }`}
      >
        <Compass className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" aria-hidden="true" />
        <span>学习路径</span>
      </Link>

      <Link
        to="/learn/daily"
        aria-current={active === 'radar' ? 'page' : undefined}
        className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-[11.5px] transition xl:text-[12px] ${
          active === 'radar'
            ? 'bg-white font-semibold text-slate-900 shadow-2xs'
            : 'font-medium text-slate-600 hover:text-slate-900'
        }`}
      >
        <Newspaper className="h-3.5 w-3.5 shrink-0 text-[#0071e3]" aria-hidden="true" />
        <span>项目日报与分享</span>
      </Link>
    </nav>
  );
}
