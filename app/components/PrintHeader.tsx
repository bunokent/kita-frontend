import { KitaLogo } from "./KitaLogo";

export const SCHOOL_NAME = "President Carlos P. Garcia Memorial High School";
export const SCHOOL_ADDRESS = "CPG, San Agustin, 6325 Talibon, Bohol";
export const SCHOOL_PHONE = "(038) 515 0277";

interface PrintHeaderProps {
  title: string;
  schoolYear: string;
}

/** The formal three-brand header used on every report, on screen and in print. */
export function PrintHeader({ title, schoolYear }: PrintHeaderProps) {
  return (
    <header className="mb-6 border-b-2 border-ink pb-4">
      <div className="grid grid-cols-[44px_1fr_44px] items-center gap-3 sm:grid-cols-[64px_1fr_64px]">
        <img
          src="/assets/pcpgmhs.jpg"
          alt="President Carlos P. Garcia Memorial High School seal"
          className="h-11 w-11 rounded-full object-cover sm:h-16 sm:w-16"
        />
        <div className="min-w-0 text-center">
          <p className="font-display text-[clamp(0.95rem,2.1vw,1.25rem)] font-bold leading-tight">
            {SCHOOL_NAME}
          </p>
          <p className="mt-1 text-[11px] leading-snug text-ink-soft sm:text-xs">
            Address: {SCHOOL_ADDRESS}
          </p>
          <p className="text-[11px] leading-snug text-ink-soft sm:text-xs">
            Phone: {SCHOOL_PHONE}
          </p>
        </div>
        <div className="flex justify-end">
          <KitaLogo
            size={64}
            className="h-11 w-11 sm:h-16 sm:w-16"
          />
        </div>
      </div>
      <div className="mt-4 text-center">
        <h2 className="font-display text-title font-bold leading-tight sm:text-section">
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-ink-soft">S.Y. {schoolYear}</p>
      </div>
    </header>
  );
}
