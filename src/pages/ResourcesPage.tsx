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
  Compass,
  Loader2,
  Paperclip,
} from 'lucide-react';
import { Course, UploadedMaterialMeta } from '../types';
import { OPEN_STUDY_RESOURCES, ResourceCategory } from '../data/resources';
import { COURSE_PALETTE } from '../lib/colors';
import {
  buildCourseSearchPortals,
  LiveGitHubRepo,
  matchCuratedResourcesForCourse,
  searchLiveGitHubRepos,
} from '../lib/resourceMatcher';
import { CourseMaterialsPanel } from '../components/CourseMaterialsPanel';

interface ResourcesPageProps {
  courses: Course[];
  focusCourseId: string | null;
  school: string;
  major: string;
  savedIds: string[];
  materials: UploadedMaterialMeta[];
  onSelectFocusCourse: (id: string | null) => void;
  onToggleSave: (id: string) => void;
  onAddMaterial: (meta: UploadedMaterialMeta) => void;
  onUpdateMaterialNote: (id: string, note: string) => void;
  onDeleteMaterial: (id: string) => void;
  onExtractTextToFlashcards: (courseId: string, text: string, title: string) => void;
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
  courses,
  focusCourseId,
  school,
  major,
  savedIds,
  materials,
  onSelectFocusCourse,
  onToggleSave,
  onAddMaterial,
  onUpdateMaterialNote,
  onDeleteMaterial,
  onExtractTextToFlashcards,
  hasCanvaPoster,
}: ResourcesPageProps) {
  const [subTab, setSubTab] = useState<'discover' | 'vault'>('discover');
  const [category, setCategory] = useState<'全部' | '已收藏' | ResourceCategory>('全部');
  const [query, setQuery] = useState('');
  const [liveRepos, setLiveRepos] = useState<LiveGitHubRepo[]>([]);
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveQueriedLabel, setLiveQueriedLabel] = useState('');

  const selectedCourse = courses.find((c) => c.id === focusCourseId) ?? null;
  const cleanSchool = school.includes('点击编辑') ? '' : school.trim();

  const portals = useMemo(() => {
    if (!selectedCourse) return [];
    return buildCourseSearchPortals(selectedCourse, cleanSchool, major);
  }, [selectedCourse, cleanSchool, major]);

  const filtered = useMemo(() => {
    if (selectedCourse) {
      return matchCuratedResourcesForCourse(selectedCourse);
    }
    const q = query.trim().toLowerCase();
    return OPEN_STUDY_RESOURCES.filter((r) => {
      if (category === '已收藏' && !savedIds.includes(r.id)) return false;
      if (category !== '全部' && category !== '已收藏' && r.category !== category) return false;
      if (!q) return true;
      return `${r.title} ${r.repo} ${r.description} ${r.highlights.join(' ')}`.toLowerCase().includes(q);
    });
  }, [selectedCourse, category, query, savedIds]);

  const handleLiveSearch = async (course?: Course | null) => {
    const keyword = course ? course.name : query.trim() || courses[0]?.name || '高等数学';
    setLiveLoading(true);
    setLiveError('');
    setLiveQueriedLabel(keyword);
    try {
      const items = await searchLiveGitHubRepos(keyword, cleanSchool);
      setLiveRepos(items);
      if (items.length === 0) {
        setLiveError(`GitHub 未返回「${keyword}」相关公开仓库，可尝试点击上方 B 站或 MOOC 入口。`);
      }
    } catch (err) {
      setLiveError(
        `实时检索暂不可用（${err instanceof Error ? err.message : '网络限制或 API 频控'}），请直接使用上方一键跳转检索链接。`,
      );
      setLiveRepos([]);
    } finally {
      setLiveLoading(false);
    }
  };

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
            <div className="eyebrow flex items-center gap-1.5">
              <BookMarked className="w-3.5 h-3.5 text-[var(--pine)]" />
              SMART RESOURCE MATCHER &amp; VAULT
            </div>
            <h1 className="display-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)] mt-2">
              智能找资料与我的真题库
            </h1>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed mt-2 max-w-xl">
              根据你当前的<strong>考试科目{cleanSchool ? ` · ${cleanSchool}` : ''}</strong>自动匹配开源笔记、B 站速成与往年真题入口；也可统一上传并预览你自己的课件与试卷。
            </p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-soft)] border border-[var(--border)] text-xs">
              <button
                type="button"
                onClick={() => setSubTab('discover')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-medium cursor-pointer ${
                  subTab === 'discover' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                按科目找资料
              </button>
              <button
                type="button"
                onClick={() => setSubTab('vault')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg font-medium cursor-pointer ${
                  subTab === 'vault' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
                }`}
              >
                <Paperclip className="w-3.5 h-3.5" />
                我的上传文件 ({materials.length})
              </button>
            </div>
            <a
              href={CANVA_POSTER_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)]"
            >
              <Palette className="w-3.5 h-3.5 text-[var(--pine)]" />
              Canva 冲刺海报
              <ExternalLink className="w-3 h-3" />
            </a>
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

      {subTab === 'vault' ? (
        <CourseMaterialsPanel
          courses={courses}
          materials={materials}
          onAddMaterial={onAddMaterial}
          onUpdateMaterialNote={onUpdateMaterialNote}
          onDeleteMaterial={onDeleteMaterial}
          onExtractTextToFlashcards={onExtractTextToFlashcards}
        />
      ) : (
        <>
          {/* Course-based Smart Resource Selector */}
          <section className="editorial-card rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="display-serif text-xl font-semibold text-[var(--ink)]">
                  按我的考试科目定向寻源
                </h2>
                <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                  选中任意科目，自动生成针对{cleanSchool ? `「${cleanSchool}」` : ''}该科目的 B 站 / GitHub / MOOC / 知乎 / PDF 真题检索入口
                </p>
              </div>
              {selectedCourse && (
                <button
                  type="button"
                  disabled={liveLoading}
                  onClick={() => handleLiveSearch(selectedCourse)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium cursor-pointer disabled:opacity-50"
                >
                  {liveLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  实时检索 GitHub「{selectedCourse.shortName}」
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelectFocusCourse(null);
                  setLiveRepos([]);
                  setLiveError('');
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
                  !selectedCourse
                    ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                    : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)]'
                }`}
              >
                全部精选库
              </button>
              {courses.map((c) => {
                const pal = COURSE_PALETTE[c.color];
                const active = selectedCourse?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onSelectFocusCourse(c.id);
                      setLiveRepos([]);
                      setLiveError('');
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                        : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : pal.dot}`} />
                    {c.shortName}
                  </button>
                );
              })}
            </div>

            {selectedCourse && portals.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2">
                {portals.map((pt) => (
                  <a
                    key={pt.id}
                    href={pt.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/70 hover:border-[var(--pine)]/50 hover:bg-[var(--surface)] transition-all flex flex-col justify-between gap-2 group"
                  >
                    <div>
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--pine-soft)] text-[var(--pine)]">
                        {pt.badge}
                      </span>
                      <div className="text-xs font-semibold text-[var(--ink)] mt-2 group-hover:text-[var(--pine)]">
                        {pt.label}
                      </div>
                      <p className="text-[11px] text-[var(--ink-muted)] mt-1 leading-snug">{pt.description}</p>
                    </div>
                    <span className="text-[11px] font-medium text-[var(--pine)] inline-flex items-center gap-0.5">
                      打开检索 <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
            )}

            {/* Live GitHub search results */}
            {liveError && (
              <div className="text-xs px-3.5 py-2.5 rounded-xl bg-[var(--amber-soft)] text-[var(--amber)]">
                {liveError}
              </div>
            )}
            {liveRepos.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
                <div className="text-xs font-semibold text-[var(--ink)]">
                  GitHub 实时搜索结果：「{liveQueriedLabel}」
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {liveRepos.map((repo) => (
                    <a
                      key={repo.id}
                      href={repo.html_url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--pine)]/45 transition-all space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-semibold text-[var(--pine)] truncate">
                          {repo.full_name}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-[var(--brass-soft)] text-[var(--brass)] shrink-0">
                          <Star className="w-2.5 h-2.5 fill-current" />
                          {formatStars(repo.stargazers_count)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--ink-muted)] line-clamp-2 leading-relaxed">
                        {repo.description || '开源课程学习与复习资料仓库'}
                      </p>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* Search & Category Tabs when browsing full library */}
          {!selectedCourse && (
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

              <div className="flex gap-2">
                <div className="relative sm:w-60">
                  <Search className="w-4 h-4 text-[var(--ink-subtle)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="搜索仓库名、学校或学科..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleLiveSearch(null)}
                  className="px-3 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-xs font-medium text-[var(--pine)] hover:bg-[var(--pine-soft)]/60 cursor-pointer shrink-0"
                >
                  搜 GitHub
                </button>
              </div>
            </div>
          )}

          {/* Repo Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((res) => {
              const pal = COURSE_PALETTE[res.accent];
              const saved = savedIds.includes(res.id);
              return (
                <div
                  key={res.id}
                  className="editorial-card editorial-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4 relative overflow-hidden"
                >
                  <div className={`absolute top-0 inset-x-0 h-[2.5px] ${pal.bar} opacity-70`} />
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
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div>
                      <h3 className="display-serif text-lg font-semibold text-[var(--ink)] leading-snug">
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

          {/* Canva Poster Showcase */}
          <section className="editorial-card rounded-3xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-4 lg:col-span-3">
              {hasCanvaPoster ? (
                <a
                  href={CANVA_POSTER_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="block rounded-2xl overflow-hidden border border-[var(--border)] shadow-md"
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
                    <div className="display-serif font-bold text-base leading-snug text-[#1A473B] mt-1.5">
                      期末周
                      <br />
                      高效冲刺指南
                    </div>
                    <div className="h-0.5 w-8 bg-[#B85F30] mt-2" />
                  </div>
                  <div className="space-y-1.5 text-[10px]">
                    {[
                      { n: '01', t: '动态倒计时与权重', c: 'bg-[#1A473B]' },
                      { n: '02', t: 'SM-2 间隔重复闪卡', c: 'bg-[#335068]' },
                      { n: '03', t: '自测与错题闭环', c: 'bg-[#B85F30]' },
                      { n: '04', t: '番茄钟沉浸白噪音', c: 'bg-[#A67E32]' },
                    ].map((m) => (
                      <div key={m.n} className="flex items-center gap-1.5 bg-white/85 rounded-lg px-2 py-1 border border-[#E4DBCD]">
                        <span className={`w-4 h-4 rounded text-[8px] font-mono text-white flex items-center justify-center ${m.c}`}>
                          {m.n}
                        </span>
                        <span className="truncate font-medium">{m.t}</span>
                      </div>
                    ))}
                  </div>
                  <div className="text-[9px] text-[#625B51] flex items-center justify-between pt-1 border-t border-[#E4DBCD]">
                    <span>稳稳复习 · 从容进场</span>
                    <span className="text-[#1A473B] font-semibold">Canva ↗</span>
                  </div>
                </a>
              )}
            </div>
            <div className="md:col-span-8 lg:col-span-9 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-[var(--brass-soft)] text-[var(--brass)]">
                <Sparkles className="w-3 h-3" />
                Canva 可编辑视觉物料
              </div>
              <h2 className="display-serif text-xl sm:text-2xl font-semibold text-[var(--ink)]">
                拾光研习 · 期末周高效冲刺指南（竖版海报）
              </h2>
              <p className="text-sm text-[var(--ink-muted)] leading-relaxed max-w-2xl">
                可直接在 Canva 中把模块改成你本学期的考试时间表、考场教室与复习打卡口号，导出高清图当手机壁纸或打印贴在书桌前。
              </p>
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
          </section>
        </>
      )}
    </div>
  );
}
