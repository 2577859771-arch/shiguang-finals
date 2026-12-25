import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Upload,
  FileText,
  Image as ImageIcon,
  FileArchive,
  Eye,
  Download,
  Trash2,
  X,
  Sparkles,
} from 'lucide-react';
import { Course, MaterialKind, UploadedMaterialMeta } from '../types';
import {
  deleteVaultFile,
  formatBytes,
  getVaultFile,
  putVaultFile,
} from '../lib/fileVault';
import { COURSE_PALETTE } from '../lib/colors';

interface CourseMaterialsPanelProps {
  courses: Course[];
  fixedCourseId?: string;
  materials: UploadedMaterialMeta[];
  onAddMaterial: (meta: UploadedMaterialMeta) => void;
  onUpdateMaterialNote: (id: string, note: string) => void;
  onDeleteMaterial: (id: string) => void;
  onExtractTextToFlashcards?: (courseId: string, text: string, title: string) => void;
}

const KIND_META: Record<MaterialKind, { label: string; color: string }> = {
  'past-paper': { label: '往年真题', color: 'bg-[var(--amber-soft)] text-[var(--amber)] border-[var(--amber)]/30' },
  slides: { label: '课件 PPT/PDF', color: 'bg-[#E6EDF3] text-[#335068] border-[#C2D2E0] dark:bg-[#1E2A33] dark:text-[#9ABBD6] dark:border-[#2F4150]' },
  syllabus: { label: '考纲重点', color: 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/30' },
  notes: { label: '复习笔记', color: 'bg-[var(--brass-soft)] text-[var(--brass)] border-[var(--brass)]/30' },
  'mistake-photo': { label: '错题拍照', color: 'bg-[#EFE8EB] text-[#654554] border-[#D9C7CF] dark:bg-[#2F2329] dark:text-[#CEACBC] dark:border-[#493640]' },
  other: { label: '其他资料', color: 'bg-[var(--bg-soft)] text-[var(--ink-muted)] border-[var(--border)]' },
};

const KIND_LIST: MaterialKind[] = ['past-paper', 'slides', 'syllabus', 'notes', 'mistake-photo', 'other'];

export function CourseMaterialsPanel({
  courses,
  fixedCourseId,
  materials,
  onAddMaterial,
  onUpdateMaterialNote,
  onDeleteMaterial,
  onExtractTextToFlashcards,
}: CourseMaterialsPanelProps) {
  const [uploadCourseId, setUploadCourseId] = useState(fixedCourseId ?? courses[0]?.id ?? '');
  const [uploadKind, setUploadKind] = useState<MaterialKind>('past-paper');
  const [filterKind, setFilterKind] = useState<'all' | MaterialKind>('all');
  const [dragActive, setDragActive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [preview, setPreview] = useState<{
    meta: UploadedMaterialMeta;
    url: string;
    textContent?: string;
  } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (fixedCourseId) setUploadCourseId(fixedCourseId);
  }, [fixedCourseId]);

  useEffect(() => {
    return () => {
      if (preview?.url) URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const targetCourseId = fixedCourseId ?? uploadCourseId;

  const visible = useMemo(() => {
    return materials
      .filter((m) => (fixedCourseId ? m.courseId === fixedCourseId : true))
      .filter((m) => (filterKind === 'all' ? true : m.kind === filterKind))
      .sort((a, b) => b.uploadedAt - a.uploadedAt);
  }, [materials, fixedCourseId, filterKind]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!targetCourseId) {
      setErrorMsg('请先创建至少一门考试科目，再上传文件。');
      return;
    }
    setBusy(true);
    setErrorMsg('');
    try {
      for (const file of Array.from(files)) {
        if (file.size > 40 * 1024 * 1024) {
          setErrorMsg(`「${file.name}」超过 40MB 浏览器缓存上限，建议压缩后上传。`);
          continue;
        }
        const id = `mat-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        await putVaultFile(id, file);
        onAddMaterial({
          id,
          courseId: targetCourseId,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          kind: uploadKind,
          note: '',
          uploadedAt: Date.now(),
        });
      }
    } catch (err) {
      setErrorMsg(`保存文件失败：${err instanceof Error ? err.message : '浏览器存储空间可能已满'}`);
    } finally {
      setBusy(false);
    }
  };

  const handlePreview = async (meta: UploadedMaterialMeta) => {
    const blob = await getVaultFile(meta.id);
    if (!blob) {
      setErrorMsg(`未在本机 IndexedDB 找到「${meta.name}」，可能已被浏览器清理。`);
      return;
    }
    const url = URL.createObjectURL(blob);
    const isText =
      meta.mimeType.startsWith('text/') ||
      /\.(md|txt|csv|json)$/i.test(meta.name);
    let textContent: string | undefined;
    if (isText) {
      textContent = await blob.text();
    }
    if (preview?.url) URL.revokeObjectURL(preview.url);
    setPreview({ meta, url, textContent });
  };

  const handleDownload = async (meta: UploadedMaterialMeta) => {
    const blob = await getVaultFile(meta.id);
    if (!blob) {
      setErrorMsg(`未在本机找到「${meta.name}」。`);
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = meta.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (meta: UploadedMaterialMeta) => {
    await deleteVaultFile(meta.id).catch(() => undefined);
    onDeleteMaterial(meta.id);
  };

  const renderIcon = (meta: UploadedMaterialMeta) => {
    if (meta.mimeType.startsWith('image/')) return <ImageIcon className="w-4 h-4 text-[var(--amber)]" />;
    if (meta.mimeType === 'application/pdf' || /\.pdf$/i.test(meta.name))
      return <FileText className="w-4 h-4 text-[#AD3C35]" />;
    if (/\.(zip|rar|7z|ppt|pptx|doc|docx|xls|xlsx)$/i.test(meta.name))
      return <FileArchive className="w-4 h-4 text-[var(--brass)]" />;
    return <FileText className="w-4 h-4 text-[var(--pine)]" />;
  };

  return (
    <div className="space-y-4">
      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border border-dashed p-5 transition-all ${
          dragActive
            ? 'border-[var(--pine)] bg-[var(--pine-soft)]/50'
            : 'border-[var(--border-strong)] bg-[var(--bg)]/60'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-xl bg-[var(--pine-soft)] text-[var(--pine)] flex items-center justify-center shrink-0">
              <Upload className="w-5 h-5" />
            </span>
            <div>
              <div className="text-sm font-semibold text-[var(--ink)]">
                拖拽或上传课程文件、PPT、往年试卷与手写错题图
              </div>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5 leading-relaxed">
                文件直接保存在本机浏览器 IndexedDB（不上传任何外部服务器），支持 PDF / 图片 / MD / TXT 站内预览。
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!fixedCourseId && courses.length > 0 && (
              <select
                value={uploadCourseId}
                onChange={(e) => setUploadCourseId(e.target.value)}
                className="px-2.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.shortName}
                  </option>
                ))}
              </select>
            )}
            <select
              value={uploadKind}
              onChange={(e) => setUploadKind(e.target.value as MaterialKind)}
              className="px-2.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
            >
              {KIND_LIST.map((k) => (
                <option key={k} value={k}>
                  {KIND_META[k].label}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium hover:opacity-92 disabled:opacity-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {busy ? '保存中...' : '选择文件'}
            </button>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,.json,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.zip"
              className="hidden"
              onChange={(e) => {
                handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="px-3.5 py-2 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] text-xs">
          {errorMsg}
        </div>
      )}

      {/* Kind filter pills */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setFilterKind('all')}
          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
            filterKind === 'all'
              ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
              : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)]'
          }`}
        >
          全部文件 ({materials.filter((m) => (fixedCourseId ? m.courseId === fixedCourseId : true)).length})
        </button>
        {KIND_LIST.map((k) => {
          const count = materials.filter(
            (m) => (fixedCourseId ? m.courseId === fixedCourseId : true) && m.kind === k,
          ).length;
          if (count === 0) return null;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setFilterKind(k)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                filterKind === k
                  ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                  : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)]'
              }`}
            >
              {KIND_META[k].label} ({count})
            </button>
          );
        })}
      </div>

      {/* File List */}
      {visible.length === 0 ? (
        <div className="p-8 text-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink-subtle)]">
          尚未上传文件。拖入往年真题 PDF、老师划重点截图或 Markdown 复习笔记即可统一管理。
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((meta) => {
            const course = courses.find((c) => c.id === meta.courseId);
            const pal = course ? COURSE_PALETTE[course.color] : COURSE_PALETTE.pine;
            const kind = KIND_META[meta.kind];
            return (
              <div
                key={meta.id}
                className="editorial-card rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-9 h-9 rounded-xl bg-[var(--bg)] border border-[var(--border)] flex items-center justify-center shrink-0">
                      {renderIcon(meta)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[var(--ink)] truncate">{meta.name}</div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px]">
                        {!fixedCourseId && course && (
                          <span className={`px-1.5 py-0.5 rounded font-medium ${pal.softBg} ${pal.text}`}>
                            {course.shortName}
                          </span>
                        )}
                        <span className={`px-1.5 py-0.5 rounded border text-[10px] font-medium ${kind.color}`}>
                          {kind.label}
                        </span>
                        <span className="text-[var(--ink-subtle)] font-mono tabular-nums">
                          {formatBytes(meta.sizeBytes)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlePreview(meta)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-xs text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      预览
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownload(meta)}
                      className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)] cursor-pointer"
                      aria-label="下载文件"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(meta)}
                      className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--ink-subtle)] hover:text-[#AD3C35] cursor-pointer"
                      aria-label="删除文件"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={meta.note}
                  onChange={(e) => onUpdateMaterialNote(meta.id, e.target.value)}
                  placeholder="给这份资料加个备注（如：第 3 题积分压轴必看 / 2024 秋 A 卷）..."
                  className="w-full px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)]"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      <AnimatePresence>
        {preview && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
            onClick={() => setPreview(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.97 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-[var(--border)]">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[var(--ink)] truncate">{preview.meta.name}</div>
                  <div className="text-[11px] text-[var(--ink-subtle)]">
                    {KIND_META[preview.meta.kind].label} · {formatBytes(preview.meta.sizeBytes)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {preview.textContent && onExtractTextToFlashcards && (
                    <button
                      type="button"
                      onClick={() => {
                        onExtractTextToFlashcards(
                          preview.meta.courseId,
                          preview.textContent || '',
                          preview.meta.name,
                        );
                        setPreview(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      提取问答进闪卡
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDownload(preview.meta)}
                    className="px-3 py-1.5 rounded-lg border border-[var(--border-strong)] text-xs text-[var(--ink)] cursor-pointer"
                  >
                    下载
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreview(null)}
                    className="p-1.5 rounded-full hover:bg-[var(--bg-soft)] text-[var(--ink-muted)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-auto p-4 bg-[var(--bg)]">
                {preview.meta.mimeType.startsWith('image/') ? (
                  <img
                    src={preview.url}
                    alt={preview.meta.name}
                    className="max-w-full max-h-[72vh] mx-auto rounded-xl object-contain"
                  />
                ) : preview.meta.mimeType === 'application/pdf' || /\.pdf$/i.test(preview.meta.name) ? (
                  <iframe
                    src={preview.url}
                    title={preview.meta.name}
                    className="w-full h-[72vh] rounded-xl border border-[var(--border)] bg-white"
                  />
                ) : preview.textContent !== undefined ? (
                  <pre className="p-4 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-xs font-mono whitespace-pre-wrap leading-relaxed text-[var(--ink)]">
                    {preview.textContent}
                  </pre>
                ) : (
                  <div className="py-16 text-center space-y-3">
                    <p className="text-sm text-[var(--ink-muted)]">
                      该格式（如 PPTX/DOCX/ZIP）不支持浏览器内直接渲染，点击右上角「下载」即可用本地软件打开。
                    </p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
