import React, { useState } from 'react';
import {
  BadgeCheck,
  Check,
  Cloud,
  Crown,
  Infinity as InfinityIcon,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@client/src/components/ui/dialog';
import { BloomDialogContent } from '@client/src/components/bloom/BloomDialog';
import { Button } from '@client/src/components/ui/button';
import { KitImage } from '@client/src/components/bloom/KitImage';
import { getBloomImage } from '@client/src/data/assets';
import { useProgress } from '@client/src/state/ProgressContext';
import { cn } from '@/lib/utils';

const PLANS = [
  {
    id: 'month',
    name: 'Linh hoạt',
    period: 'Mỗi tháng',
    price: '59.000đ',
    note: 'Dùng thử trước khi cam kết',
  },
  {
    id: 'quarter',
    name: 'Đều đặn',
    period: '3 tháng',
    price: '149.000đ',
    note: 'Tiết kiệm hơn 15%',
  },
  {
    id: 'year',
    name: 'Trọn năm',
    period: '12 tháng',
    price: '399.000đ',
    note: 'Tiết kiệm hơn 43% · Được chọn nhiều nhất',
  },
];

const BENEFITS = [
  {
    icon: InfinityIcon,
    title: 'Ôn tập không giới hạn',
    body: 'Mở khoá toàn bộ bộ thẻ SRS và các lượt ôn thêm trong ngày.',
  },
  {
    icon: Sparkles,
    title: 'Bộ đề mở rộng',
    body: 'Thêm tình huống hội thoại, bài đọc và thử thách nghe nâng cao.',
  },
  {
    icon: BadgeCheck,
    title: 'Huy hiệu Kim cương',
    body: 'Sưu tầm bộ huy hiệu đặc biệt và khung trang trí cho trang cá nhân.',
  },
  {
    icon: Cloud,
    title: 'Sẵn sàng đồng bộ',
    body: 'Giữ tiến độ an toàn để tiếp tục học khi đổi thiết bị.',
  },
];

export const PaywallModal: React.FC = () => {
  const { paywallOpen, closePaywall, progress, activatePremium } = useProgress();
  const premium = progress.premium;
  const [plan, setPlan] = useState('year');

  return (
    <Dialog
      open={paywallOpen}
      onOpenChange={(open) => {
        if (!open) closePaywall();
      }}
    >
      <BloomDialogContent className="max-w-2xl">
        <DialogHeader>
          <div className="mb-1 flex items-center gap-2">
            <span className="chip chip-accent">
              <Crown className="h-3.5 w-3.5" />
              Yêu Tiếng Trung Plus
            </span>
            {premium && (
              <span className="chip chip-success">
                <Check className="h-3.5 w-3.5" />
                Đang sử dụng
              </span>
            )}
          </div>
          <DialogTitle className="font-display text-left text-2xl font-extrabold leading-tight text-el-ink sm:text-[28px]">
            {premium
              ? 'Bạn đang đồng hành cùng Mầm Mây ở gói Plus'
              : 'Mở thêm một cánh cửa nhỏ cho hành trình dài'}
          </DialogTitle>
          <DialogDescription className="text-left text-sm font-medium leading-relaxed text-el-ink-soft">
            {premium
              ? 'Tất cả nội dung mở rộng đã sẵn sàng trên thiết bị này. Cảm ơn bạn đã ủng hộ một sản phẩm học tập ấm áp.'
              : 'Giữ nhịp học đều đặn với kho nội dung mở rộng, ôn tập không giới hạn và những huy hiệu đặc biệt.'}
          </DialogDescription>
        </DialogHeader>

        <div className="paper-wash-accent mt-1 flex flex-col gap-4 rounded-[22px] border-2 border-el-border-strong p-4 sm:flex-row sm:items-center">
          <KitImage
            src={getBloomImage('mascot-reading')}
            alt="Mầm Mây đọc sách"
            className="h-24 w-24 shrink-0 rounded-[18px] border-2 border-el-border-strong bg-el-surface-solid object-cover"
          />
          <div className="grid flex-1 gap-2.5 sm:grid-cols-2">
            {BENEFITS.map((benefit) => {
              const Icon = benefit.icon;
              return (
                <div key={benefit.title} className="flex gap-2.5">
                  <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-el-border-strong bg-el-surface-solid text-el-accent-strong">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-extrabold text-el-ink">
                      {benefit.title}
                    </p>
                    <p className="text-xs font-medium leading-snug text-el-ink-soft">
                      {benefit.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {!premium && (
          <>
            <div
              role="radiogroup"
              aria-label="Chọn gói Plus"
              className="grid gap-2.5 sm:grid-cols-3"
            >
              {PLANS.map((item) => {
                const selected = plan === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPlan(item.id)}
                    className={cn(
                      'focus-ring rounded-[18px] border-2 p-3 text-left transition-all',
                      selected
                        ? 'border-el-accent bg-el-accent-soft shadow-[0_4px_0_var(--el-border)]'
                        : 'border-el-border bg-el-surface-solid hover:border-el-border-strong hover:bg-el-surface-hover',
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-extrabold text-el-ink">
                        {item.name}
                      </span>
                      {selected && (
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-el-accent-strong text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-[11px] font-bold uppercase tracking-[0.12em] text-el-muted">
                      {item.period}
                    </span>
                    <span className="font-display tnum mt-2 block text-xl font-extrabold text-el-ink">
                      {item.price}
                    </span>
                    <span className="mt-1 block text-[11px] font-semibold leading-snug text-el-ink-soft">
                      {item.note}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded-[16px] border border-el-border bg-el-surface-inset px-3 py-2.5 text-[12px] font-semibold text-el-ink-soft">
              <Star className="h-4 w-4 text-[var(--yt-gold)]" />
              Bắt đầu 7 ngày dùng thử, huỷ bất cứ lúc nào. Không cần nhập thẻ thanh toán.
            </div>
          </>
        )}

        <DialogFooter className="mt-1 flex-col-reverse gap-2 sm:flex-row">
          <Button
            type="button"
            variant="ghost"
            className="btn-soft-paper w-full sm:w-auto"
            onClick={closePaywall}
          >
            {premium ? 'Quay lại học' : 'Để sau'}
          </Button>
          {!premium && (
            <Button
              type="button"
              className="btn-paper w-full sm:w-auto"
              onClick={activatePremium}
            >
              <Crown className="h-4 w-4" />
              Bắt đầu 7 ngày dùng thử
            </Button>
          )}
        </DialogFooter>
      </BloomDialogContent>
    </Dialog>
  );
};

export default PaywallModal;
