import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { BrandMark } from '@client/src/components/bloom/BrandMark';
import { Button } from '@client/src/components/ui/button';

const NotFound: React.FC = () => {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-el-bg px-4 text-center text-el-ink">
      <BrandMark />
      <span className="stamp">
        <Compass className="h-3.5 w-3.5" />
        Lạc giữa phố cổ
      </span>
      <h1 className="font-display text-4xl font-extrabold">404</h1>
      <p className="max-w-md text-sm font-medium leading-relaxed text-el-ink-soft">
        Trang này chưa mở cửa hoặc đã đổi tên. Cùng quay về góc học tập nhé.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild className="btn-paper">
          <Link to="/">
            <ArrowLeft className="h-4 w-4" />
            Về trang chủ
          </Link>
        </Button>
        <Button asChild variant="ghost" className="btn-soft-paper">
          <Link to="/dashboard">Vào tổng quan</Link>
        </Button>
      </div>
    </div>
  );
};

export default NotFound;
