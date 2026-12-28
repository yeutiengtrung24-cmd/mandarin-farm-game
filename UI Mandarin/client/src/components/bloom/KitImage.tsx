import React from 'react';
import { Image, type ImageProps } from '@client/src/components/ui/image';
import { cn } from '@/lib/utils';

type KitImageProps = ImageProps;

export const KitImage: React.FC<KitImageProps> = ({
  alt,
  className,
  loading = 'lazy',
  decoding = 'async',
  ...rest
}) => {
  return (
    <Image
      alt={alt}
      loading={loading}
      decoding={decoding}
      className={cn('object-cover', className)}
      {...rest}
    />
  );
};

export default KitImage;
