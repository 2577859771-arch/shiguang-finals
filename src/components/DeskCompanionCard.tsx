import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Box, Upload, RotateCw, Sparkles } from 'lucide-react';

interface DeskCompanionCardProps {
  customGlbName?: string;
  onSelectGlbName: (name: string) => void;
}

export function DeskCompanionCard({ customGlbName, onSelectGlbName }: DeskCompanionCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [glbInfo, setGlbInfo] = useState<{ name: string; sizeKb: number } | null>(
    customGlbName ? { name: customGlbName, sizeKb: 0 } : null,
  );
  const [autoSpin, setAutoSpin] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -py * 10, ry: px * 12 });
  };

  return (
    <div className="editorial-card rounded-2xl p-5 flex flex-col justify-between h-full">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--brass)] bg-[var(--brass-soft)] px-2.5 py-1 rounded-full">
            <Sparkles className="w-3 h-3" />
            书桌守护 · 3D 槽位
          </span>
          <h3 className="font-serif text-lg font-semibold text-[var(--ink)] mt-2.5">
            沙漏猫头鹰
          </h3>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5 leading-relaxed">
            移动指针感受立体视差；登录后可用 Tripo 3D 生成专属 <code className="font-mono text-[11px]">.glb</code> 替换。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAutoSpin((v) => !v)}
          className={`p-2 rounded-xl border transition-colors cursor-pointer ${
            autoSpin
              ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/30'
              : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)]'
          }`}
          title={autoSpin ? '暂停律动' : '轻柔律动'}
          aria-label="切换摆件律动"
        >
          <RotateCw className={`w-4 h-4 ${autoSpin ? 'animate-spin' : ''}`} style={{ animationDuration: '8s' }} />
        </button>
      </div>

      <div
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
        className="relative mt-4 rounded-xl overflow-hidden border border-[var(--border)] bg-[#F7F4EE] aspect-square max-h-56 w-full mx-auto perspective-1200 flex items-center justify-center"
      >
        <motion.div
          animate={{
            rotateX: autoSpin ? 0 : tilt.rx,
            rotateY: autoSpin ? 360 : tilt.ry,
            scale: autoSpin ? 1.02 : 1,
          }}
          transition={
            autoSpin
              ? { rotateY: { repeat: Infinity, duration: 10, ease: 'linear' } }
              : { type: 'spring', stiffness: 220, damping: 20 }
          }
          className="w-full h-full flex items-center justify-center preserve-3d"
        >
          <img
            src="./assets/desk-companion.jpg"
            alt="拾光研习书桌猫头鹰沙漏陶瓷摆件"
            className="w-full h-full object-cover select-none"
            draggable={false}
          />
        </motion.div>
        {glbInfo && (
          <div className="absolute bottom-2 left-2 right-2 px-2.5 py-1.5 rounded-lg bg-[var(--surface)]/90 backdrop-blur-sm border border-[var(--border)] text-[11px] text-[var(--ink)] flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 text-[var(--pine)] shrink-0" />
            <span className="truncate font-mono">
              {glbInfo.name}
              {glbInfo.sizeKb > 0 ? ` (${glbInfo.sizeKb} KB)` : ''}
            </span>
          </div>
        )}
      </div>

      <div className="mt-3.5 flex items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
        <span className="text-[11px] text-[var(--ink-subtle)]">支持 Tripo 3D <code className="font-mono">.glb / .gltf</code></span>
        <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--pine)] hover:underline cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          登记模型
          <input
            type="file"
            accept=".glb,.gltf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setGlbInfo({ name: f.name, sizeKb: Math.round(f.size / 1024) });
                onSelectGlbName(f.name);
              }
              e.target.value = '';
            }}
          />
        </label>
      </div>
    </div>
  );
}
