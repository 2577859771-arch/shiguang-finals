import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Bookmark,
  ExternalLink,
  Search,
  Star,
  Palette,
  BookMarked,
  Sparkles,
} from 'lucide-react';
import { OPEN_STUDY_RESOURCES, ResourceCategory } from '../data/resources';
import { COURSE_PALETTE } from '../lib/colors';

interface ResourcesPageProps {
  savedIds: string[];
  onToggleSave: (id: string) => void;
  hasCanvaPoster: boolean;
}

const CATEGORIES: Array<'全部' | '已收藏' | ResourceCategory> = [
  '全部',
  '已收藏',
  '高校攻略',
  '算法与数据结构',
  '数学基础',
  '进阶拓展',
];

const CANVA_POSTER_URL = 'https://canva.link/g28xtxp5qc4mcw0';

function formatStars(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

export function ResourcesPage({
  savedIds,
  onToggleSave,
  hasCanvaPoster,
}: ResourcesPageProps) {
  const [category, setCategory] = useState<'全部' | '已收藏' | ResourceCategory>('全部');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return OPEN_STUDY_RESOURCES.filter((r) => {
      if (category === '已收藏' && !savedIds.includes(r.id)) return false;
      if (category !== '全部' && category !== '已收藏' && r.category !== category) return false;
      if (!q) return true;
      return `${r.title} ${r.repo} ${r.description} ${r.highlights.join(' ')}`.toLowerCase().includes(q);
    });
  }, [category, query, savedIds]);

  return (
    <div className="space-y-6 pb-8">
      {/* Editorial Header Banner */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="editorial-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-[var(--pine-soft)] text-[var(--pine)]">
              <BookMarked className="w-3.5 h-3.5" />
              GitHub 精选 · 已实测核验 Star 数
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)] mt-3">
              开源资料馆与备考海报
            </h1>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed mt-2 max-w-xl">
              汇集清华、北大、浙大、中科大等高校开源课程攻略，以及《Hello 算法》《MIT 18.06 线性代数笔记》《南瓜书》等高口碑学习仓库。点击星标即可收藏至本机书单。
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={CANVA_POSTER_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium hover:opacity-92 transition-opacity"
            >
              <Palette className="w-4 h-4" />
              在 Canva 中编辑期末冲刺海报
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <span className="text-xs text-[var(--ink-subtle)] tabular-nums">
              已收藏 {savedIds.length} / {OPEN_STUDY_RESOURCES.length} 项
            </span>
          </div>
        </div>
        <div className="lg:col-span-5 relative min-h-[190px] bg-[#F7F4EE] border-t lg:border-t-0 lg:border-l border-[var(--border)]">
          <img
            src="./assets/formula-archive.jpg"
            alt="阳光下的木质书架与十二面体几何摆件插画"
            className="w-full h-full object-cover"
          />
        </div>
      </motion.section>

      {/* Canva Poster Showcase */}
      <section className="editorial-card rounded-3xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-4 lg:col-span-3">
          {hasCanvaPoster ? (
            <a
              href={CANVA_POSTER_URL}
              target="_blank"
              rel="noreferrer"
              className="block rounded-2xl overflow-hidden border border-[var(--border)] shadow-md hover:shadow-xl transition-shadow bg-[#F7F4EE]"
            >
              <img
                src="./assets/canva-poster.jpg"
                alt="拾光研习 · 期末周高效冲刺指南 Canva 竖版海报"
                className="w-full h-auto object-cover"
              />
            </a>
          ) : (
            <a
              href={CANVA_POSTER_URL}
              target="_blank"
              rel="noreferrer"
              className="block aspect-[3/4] rounded-2xl border border-[#D4CAB9] bg-[#F7F4EE] p-4 shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all flex flex-col justify-between text-[#1E1C18]"
            >
              <div>
                <div className="text-[9px] font-mono tracking-[0.18em] text-[#625B51] uppercase">
                  Scholia · 2026–2027
                </div>
                <div className="font-serif font-bold text-base leading-snug text-[#1E4D40] mt-1.5">
                  期末周
                  <br />
                  高效冲刺指南
                </div>
                <div className="h-0.5 w-8 bg-[#C26B3A] mt-2" />
              </div>
              <div className="space-y-1.5 text-[10px]">
                {[
                  { n: '01', t: '动态倒计时与权重', c: 'bg-[#1E4D40]' },
                  { n: '02', t: 'SM-2 间隔重复闪卡', c: 'bg-[#3D5A73]' },
                  { n: '03', t: '自测与错题闭环', c: 'bg-[#C26B3A]' },
                  { n: '04', t: '番茄钟沉浸白噪音', c: 'bg-[#B0883B]' },
                ].map((m) => (
                  <div key={m.n} className="flex items-center gap-1.5 bg-white/85 rounded-lg px-2 py-1 border border-[#E6DFD4]">
                    <span className={`w-4 h-4 rounded text-[8px] font-mono text-white flex items-center justify-center ${m.c}`}>
                      {m.n}
                    </span>
                    <span className="truncate font-medium">{m.t}</span>
                  </div>
                ))}
              </div>
              <div className="text-[9px] text-[#625B51] flex items-center justify-between pt-1 border-t border-[#E6DFD4]">
                <span>稳稳复习 · 从容进场</span>
                <span className="text-[#1E4D40] font-semibold">Canva ↗</span>
              </div>
            </a>
          )}
        </div>
        <div className="md:col-span-8 lg:col-span-9 space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[var(--brass-soft)] text-[var(--brass)]">
            <Sparkles className="w-3 h-3" />
            Canva 联动定制物料
          </div>
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[var(--ink)]">
            拾光研习 · 期末周高效冲刺指南（竖版海报）
          </h2>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed max-w-2xl">
            已按本站「温暖米白纸张 · 松烟墨绿 · 赤陶暖橘 · 古铜鎏金」视觉规范在 Canva 自动生成可编辑竖版海报。你可以直接打开修改成自己本学期的考试时间表、打印贴在书桌前，或导为手机壁纸随时提醒节奏。
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <a
              href={CANVA_POSTER_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)]"
            >
              打开 Canva 设计稿
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Search & Category Tabs */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                category === cat
                  ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                  : 'bg-[var(--surface)] text-[var(--ink-muted)] border-[var(--border)] hover:text-[var(--ink)]'
              }`}
            >
              {cat}
              {cat === '已收藏' ? ` (${savedIds.length})` : ''}
            </button>
          ))}
        </div>

        <div className="relative sm:w-64">
          <Search className="w-4 h-4 text-[var(--ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索仓库名、学校或学科..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
          />
        </div>
      </div>

      {/* Repo Cards Grid */}
      {filtered.length === 0 ? (
        <div className="editorial-card rounded-2xl p-10 text-center text-sm text-[var(--ink-muted)]">
          暂无匹配的开源资料，试着切换分类或清除筛选词。
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((res) => {
            const pal = COURSE_PALETTE[res.accent];
            const saved = savedIds.includes(res.id);
            return (
              <div
                key={res.id}
                className="editorial-card editorial-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${pal.softBg} ${pal.text} ${pal.border}`}>
                        {res.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--brass-soft)] text-[var(--brass)] tabular-nums">
                        <Star className="w-3 h-3 fill-current" />
                        {formatStars(res.stars)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleSave(res.id)}
                      className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                        saved
                          ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/35'
                          : 'border-[var(--border)] text-[var(--ink-subtle)] hover:text-[var(--ink)]'
                      }`}
                      aria-label={saved ? '取消收藏' : '收藏资料'}
                      title={saved ? '取消收藏' : '收藏'}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[var(--ink)] leading-snug">
                      {res.title}
                    </h3>
                    <div className="text-[11px] font-mono text-[var(--ink-subtle)] mt-0.5 truncate">
                      {res.repo}
                      {res.license ? ` · ${res.license}` : ''}
                    </div>
                  </div>

                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">{res.description}</p>
                </div>

                <div className="space-y-3 pt-3 border-t border-[var(--border)]">
                  <div className="flex flex-wrap gap-1.5">
                    {res.highlights.map((h) => (
                      <span
                        key={h}
                        className="text-[10px] px-2 py-0.5 rounded-md bg-[var(--bg)] border border-[var(--border)] text-[var(--ink-muted)]"
                      >
                        {h}
                      </span>
                    ))}
                  </div>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 w-full px-3.5 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)] transition-colors"
                  >
                    访问 GitHub 仓库
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
