import React from 'react';
import { Sparkles } from 'lucide-react';
import { PaperCard } from '@client/src/components/bloom/PaperCard';
import { PageHeader } from '@client/src/components/bloom/PageHeader';

interface PagePlaceholderProps {
  title: string;
  description: string;
}

export const PagePlaceholder: React.FC<PagePlaceholderProps> = ({
  title,
  description,
}) => {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader eyebrow="Yêu Tiếng Trung" title={title} description={description} />
      <PaperCard className="flex min-h-[280px] flex-col items-center justify-center gap-3 p-8 text-center">
        <span className="chip chip-accent">
          <Sparkles className="h-3.5 w-3.5" />
          Đang hoàn thiện
        </span>
        <p className="font-display text-xl font-extrabold text-el-ink">
          Trang này sẽ sớm mở cửa
        </p>
        <p className="max-w-md text-sm font-medium text-el-ink-soft">
          Nội dung học tập đang được xếp lên kệ. Hãy quay lại tổng quan để tiếp tục
          hành trình hôm nay nhé.
        </p>
      </PaperCard>
    </div>
  );
};

export default PagePlaceholder;
