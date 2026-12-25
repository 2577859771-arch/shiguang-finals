import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Pin,
  Copy,
  Check,
  Printer,
  Plus,
  X,
  AlertTriangle,
  Lightbulb,
} from 'lucide-react';
import { Course, FormulaItem } from '../types';
import { COURSE_PALETTE } from '../lib/colors';
import { MathBlock } from '../components/MathText';

interface FormulasPageProps {
  courses: Course[];
  formulas: FormulaItem[];
  studentLabel: string;
  onTogglePin: (id: string) => void;
  onAddFormula: (f: Omit<FormulaItem, 'id'>) => void;
}

export function FormulasPage({
  courses,
  formulas,
  studentLabel,
  onTogglePin,
  onAddFormula,
}: FormulasPageProps) {
  const [courseFilter, setCourseFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [onlyPinned, setOnlyPinned] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [fCourse, setFCourse] = useState(courses[0]?.id ?? 'calc');
  const [fCategory, setFCategory] = useState('核心定理');
  const [fTitle, setFTitle] = useState('');
  const [fLatex, setFLatex] = useState('');
  const [fTrap, setFTrap] = useState('');
  const [fMnemonic, setFMnemonic] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return formulas.filter((f) => {
      if (courseFilter !== 'all' && f.courseId !== courseFilter) return false;
      if (onlyPinned && !f.pinned) return false;
      if (!q) return true;
      return `${f.title} ${f.category} ${f.latex} ${f.mnemonic ?? ''} ${f.trap ?? ''} ${f.condition ?? ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [formulas, courseFilter, query, onlyPinned]);

  const pinnedList = useMemo(() => formulas.filter((f) => f.pinned), [formulas]);

  const handleCopy = async (id: string, latex: string) => {
    try {
      await navigator.clipboard.writeText(latex);
      setCopiedId(id);
      setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fTitle.trim() || !fLatex.trim()) return;
    onAddFormula({
      courseId: fCourse,
      category: fCategory.trim() || '自定义',
      title: fTitle.trim(),
      latex: fLatex.trim(),
      trap: fTrap.trim() || undefined,
      mnemonic: fMnemonic.trim() || undefined,
      importance: 'high',
      pinned: true,
    });
    setFTitle('');
    setFLatex('');
    setFTrap('');
    setFMnemonic('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3 no-print">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
            公式与考点速查库
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            高清 KaTeX 排版、易错警示与口诀记忆 · 钉选核心条目即可一键打印「考前 A4 浓缩速记纸」。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer"
          >
            <Printer className="w-4 h-4 text-[var(--pine)]" />
            打印 A4 速记纸 ({pinnedList.length})
          </button>
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            收录公式
          </button>
        </div>
      </div>

      {/* Search & filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between no-print">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--ink-subtle)] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索公式名、定理、口诀或 LaTeX..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
          />
        </div>
        <button
          type="button"
          onClick={() => setOnlyPinned((v) => !v)}
          className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium border cursor-pointer ${
            onlyPinned
              ? 'bg-[var(--brass-soft)] text-[var(--brass)] border-[var(--brass)]/40'
              : 'bg-[var(--surface)] text-[var(--ink-muted)] border-[var(--border)]'
          }`}
        >
          <Pin className="w-3.5 h-3.5" />
          仅看 A4 速记钉选 ({pinnedList.length})
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 no-print">
        <button
          type="button"
          onClick={() => setCourseFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
            courseFilter === 'all'
              ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
              : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)]'
          }`}
        >
          全部学科 ({formulas.length})
        </button>
        {courses.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCourseFilter(c.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
              courseFilter === c.id
                ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)]'
            }`}
          >
            {c.shortName}
          </button>
        ))}
      </div>

      {/* Screen Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 no-print">
        {filtered.length === 0 ? (
          <div className="xl:col-span-2 editorial-card rounded-2xl p-10 text-center text-sm text-[var(--ink-muted)]">
            没有匹配的公式，换个关键词或点击右上角「收录公式」新增。
          </div>
        ) : (
          filtered.map((item) => {
            const course = courses.find((c) => c.id === item.courseId);
            const pal = course ? COURSE_PALETTE[course.color] : COURSE_PALETTE.pine;
            const isCopied = copiedId === item.id;
            return (
              <div
                key={item.id}
                className="editorial-card rounded-2xl p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {course && (
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${pal.softBg} ${pal.text} ${pal.border}`}>
                            {course.shortName}
                          </span>
                        )}
                        <span className="text-[11px] text-[var(--ink-subtle)]">{item.category}</span>
                      </div>
                      <h3 className="font-serif text-lg font-semibold text-[var(--ink)] mt-1.5">
                        {item.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.id, item.latex)}
                        className="p-2 rounded-lg border border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)] cursor-pointer"
                        title="复制 LaTeX"
                        aria-label="复制 LaTeX"
                      >
                        {isCopied ? <Check className="w-3.5 h-3.5 text-[var(--pine)]" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onTogglePin(item.id)}
                        className={`p-2 rounded-lg border cursor-pointer transition-colors ${
                          item.pinned
                            ? 'bg-[var(--brass-soft)] text-[var(--brass)] border-[var(--brass)]/40'
                            : 'border-[var(--border)] text-[var(--ink-subtle)] hover:bg-[var(--bg-soft)]'
                        }`}
                        title={item.pinned ? '从 A4 速记纸移除' : '钉选到 A4 速记纸'}
                        aria-label="切换钉选"
                      >
                        <Pin className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] overflow-x-auto">
                    <MathBlock latex={item.latex} />
                  </div>

                  {item.condition && (
                    <p className="text-xs text-[var(--ink-muted)]">
                      <strong>适用条件：</strong>
                      {item.condition}
                    </p>
                  )}
                </div>

                {(item.mnemonic || item.trap) && (
                  <div className="space-y-1.5 pt-2 border-t border-[var(--border)]">
                    {item.mnemonic && (
                      <div className="flex items-start gap-1.5 text-xs text-[var(--pine)]">
                        <Lightbulb className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{item.mnemonic}</span>
                      </div>
                    )}
                    {item.trap && (
                      <div className="flex items-start gap-1.5 text-xs text-[var(--amber)]">
                        <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                        <span>{item.trap}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Dedicated A4 Print Sheet */}
      <div className="print-only print-sheet">
        <div style={{ borderBottom: '2px solid #1A473B', paddingBottom: '8px', marginBottom: '12px' }}>
          <h1 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>拾光研习 · 考前 A4 浓缩速记纸</h1>
          <p style={{ fontSize: '11px', color: '#555', margin: '4px 0 0' }}>
            {studentLabel} · 共收录 {pinnedList.length} 条钉选核心公式 · 生成于 {new Date().toLocaleDateString('zh-CN')}
          </p>
        </div>
        <div className="print-columns">
          {pinnedList.map((item) => {
            const course = courses.find((c) => c.id === item.courseId);
            return (
              <div key={item.id} className="print-card">
                <div style={{ fontSize: '10px', color: '#666' }}>
                  [{course?.shortName ?? '通用'}] {item.category}
                </div>
                <div style={{ fontSize: '12.5px', fontWeight: 700, margin: '2px 0 6px' }}>{item.title}</div>
                <div style={{ fontSize: '10.5px', overflow: 'hidden' }}>
                  <MathBlock latex={item.latex} />
                </div>
                {item.mnemonic && (
                  <div style={{ fontSize: '9.5px', color: '#1E4D40', marginTop: '4px' }}>口诀：{item.mnemonic}</div>
                )}
                {item.trap && (
                  <div style={{ fontSize: '9.5px', color: '#A55225', marginTop: '2px' }}>易错：{item.trap}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Add Formula Modal */}
      <AnimatePresence>
        {showAdd && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs no-print"
            onClick={() => setShowAdd(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreate}
              className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[var(--ink)]">收录新公式</h2>
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="p-1.5 rounded-full hover:bg-[var(--bg-soft)] text-[var(--ink-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">所属课程</span>
                  <select
                    value={fCourse}
                    onChange={(e) => setFCourse(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">分类标签</span>
                  <input
                    type="text"
                    value={fCategory}
                    onChange={(e) => setFCategory(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-xs text-[var(--ink-muted)]">公式标题 *</span>
                <input
                  required
                  type="text"
                  placeholder="例：高斯-奥斯特罗格拉茨基散度定理"
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                />
              </label>
              <label className="block">
                <span className="text-xs text-[var(--ink-muted)]">LaTeX 表达式 *</span>
                <textarea
                  required
                  rows={2}
                  placeholder="\int_a^b f(x)\,dx = F(b) - F(a)"
                  value={fLatex}
                  onChange={(e) => setFLatex(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-mono text-[var(--ink)]"
                />
              </label>
              {fLatex.trim() && (
                <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70">
                  <div className="text-[11px] text-[var(--ink-subtle)] mb-1">实时渲染预览</div>
                  <MathBlock latex={fLatex.trim()} />
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">记忆口诀</span>
                  <input
                    type="text"
                    value={fMnemonic}
                    onChange={(e) => setFMnemonic(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">易错警示</span>
                  <input
                    type="text"
                    value={fTrap}
                    onChange={(e) => setFTrap(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm text-[var(--ink-muted)] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
                >
                  保存并钉选
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
