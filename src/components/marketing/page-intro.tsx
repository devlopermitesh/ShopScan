interface PageIntroProps {
  eyebrow: string;
  title: string;
  description: string;
}

export function PageIntro({ eyebrow, title, description }: PageIntroProps) {
  return (
    <header className="mx-auto max-w-3xl text-center">
      <p className="public-eyebrow">{eyebrow}</p>
      <h1 className="mt-6 text-balance text-4xl font-bold tracking-tight md:text-5xl">{title}</h1>
      <p className="mx-auto mt-4 max-w-2xl text-balance text-base leading-7 text-muted md:text-lg">
        {description}
      </p>
    </header>
  );
}
