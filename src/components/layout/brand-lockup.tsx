import Image from "next/image";

export function BrandLockup({ priority = false }: { priority?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <Image
        src="/assets/logo.png"
        alt=""
        width={28}
        height={29}
        priority={priority}
        className="h-7 w-7 object-contain"
      />
      <span className="relative block h-7 w-[132px]">
        <Image
          src="/assets/store-scan-wordmark.svg"
          alt="StoreScan"
          width={132}
          height={28}
          priority={priority}
          className="brand-wordmark-light object-contain"
        />
        <Image
          src="/assets/store-scan-wordmark-dark.svg"
          alt=""
          width={132}
          height={28}
          priority={priority}
          aria-hidden="true"
          className="brand-wordmark-dark object-contain"
        />
      </span>
    </span>
  );
}
