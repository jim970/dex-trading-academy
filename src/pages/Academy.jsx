import { useState } from 'react';
import { BookOpen, Play, CheckCircle, Lock, GraduationCap, ArrowLeft } from 'lucide-react';

const courses = [
  {
    id: 'dex-basics',
    title: 'DEX Trading Basics',
    description: 'Learn how decentralized exchanges work, liquidity pools, and automated market makers.',
    lessons: 6,
    progress: 60,
    level: 'Beginner',
  },
  {
    id: 'wallet-security',
    title: 'Wallet Security & Safety',
    description: 'Protect your funds, understand private keys, and avoid common scams in DeFi.',
    lessons: 4,
    progress: 0,
    level: 'Beginner',
  },
  {
    id: 'technical-analysis',
    title: 'Technical Analysis for DEX',
    description: 'Read charts, identify trends, and use indicators to make informed trading decisions.',
    lessons: 8,
    progress: 25,
    level: 'Intermediate',
  },
  {
    id: 'risk-management',
    title: 'Risk Management',
    description: 'Position sizing, stop-losses, drawdown limits, and portfolio diversification.',
    lessons: 5,
    progress: 0,
    level: 'Intermediate',
  },
  {
    id: 'prop-trading',
    title: 'Prop Trading Challenges',
    description: 'How to pass simulated prop firm challenges and manage funded-style accounts.',
    lessons: 7,
    progress: 0,
    level: 'Advanced',
  },
];

export default function Academy() {
  const [activeCourse, setActiveCourse] = useState(null);

  const totalProgress = courses.reduce((sum, c) => sum + c.progress, 0) / courses.length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#fafafa]">Academy</h1>
          <p className="text-[#71717a] text-sm">Learn DEX trading from beginner to advanced</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0a0a0b] border border-[#27272a]">
          <GraduationCap className="w-4 h-4 text-[#0ea5e9]" />
          <span className="text-sm text-[#fafafa]">{Math.round(totalProgress)}% Complete</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map((course) => (
          <div
            key={course.id}
            className={`bg-[#141416] border border-[#27272a] rounded-2xl p-5 cursor-pointer hover:border-[#0ea5e9]/50 transition-colors group`}
            onClick={() => setActiveCourse(course)}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="w-10 h-10 rounded-xl bg-[#0a0a0b]/50 flex items-center justify-center text-[#0ea5e9]">
                <BookOpen className="w-5 h-5" />
              </div>
              <span className={`text-xs font-medium ${course.progress === 100 ? 'text-[#22c55e]' : 'text-[#71717a]'}`}>
                {course.progress === 100 ? 'Completed' : course.level}
              </span>
            </div>
            <h3 className="text-sm font-bold text-[#fafafa] mb-1">{course.title}</h3>
            <p className="text-xs text-[#71717a] mb-4 line-clamp-2">{course.description}</p>
            <div className="flex items-center justify-between text-xs text-[#71717a]">
              <span>{course.lessons} lessons</span>
              <span>{course.progress}%</span>
            </div>
            <div className="w-full bg-[#27272a] h-1.5 rounded-full mt-3 overflow-hidden">
              <div className={`bg-[#0ea5e9] h-full rounded-full`} style={{ width: `${course.progress}%` }} />
            </div>
          </div>
        ))}
      </div>

      {activeCourse && (
        <div className="bg-[#141416] border border-[#27272a] rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <button
              onClick={() => setActiveCourse(null)}
              className="flex items-center gap-2 text-sm text-[#0ea5e9] hover:text-[#38bdf8]"
            >
              <ArrowLeft className="w-3 h-3" /> Back to courses
            </button>
            <span className="text-xs text-[#71717a]">{activeCourse.level}</span>
          </div>
          <h2 className="text-lg font-bold text-[#fafafa] mb-2">{activeCourse.title}</h2>
          <p className="text-[#71717a] text-sm mb-6">{activeCourse.description}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-[#0a0a0b]/50 border border-[#27272a]/50 cursor-pointer hover:bg-[#0ea5e9]/10">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold">
                  {n <= activeCourse.progress / (100 / 6) ? (
                    <CheckCircle className="w-4 h-4 text-[#22c55e]" />
                  ) : (
                    n
                  )}
                </div>
                <div className="text-sm text-[#fafafa]">Lesson {n}</div>
                {n > activeCourse.progress / (100 / 6) && (
                  <Lock className="w-3 h-3 text-[#71717a]" />
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
