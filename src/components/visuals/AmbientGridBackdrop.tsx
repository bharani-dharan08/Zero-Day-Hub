interface AmbientGridBackdropProps {
  intensity?: 'hero' | 'subtle';
}

export function AmbientGridBackdrop({ intensity = 'subtle' }: AmbientGridBackdropProps) {
  const isHero = intensity === 'hero';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Architectural coordinate grid with radial vignette fade */}
      <div
        className={`absolute inset-0 nexus-grid-pattern ${
          isHero ? 'opacity-65' : 'opacity-40'
        } [mask-image:radial-gradient(ellipse_78%_70%_at_50%_15%,#000_20%,transparent_100%)]`}
      />

      {/* Restrained primary cyan directional glow */}
      <div
        className={`absolute -top-36 right-[-8%] rounded-full blur-3xl ${
          isHero
            ? 'w-[36rem] h-[36rem] bg-cyan-500/[0.09]'
            : 'w-[24rem] h-[24rem] bg-cyan-500/[0.06]'
        }`}
      />

      {/* Restrained secondary violet depth glow */}
      <div
        className={`absolute -bottom-44 left-[-6%] rounded-full blur-3xl ${
          isHero
            ? 'w-[30rem] h-[30rem] bg-violet-600/[0.09]'
            : 'w-[20rem] h-[20rem] bg-violet-600/[0.05]'
        }`}
      />
    </div>
  );
}
