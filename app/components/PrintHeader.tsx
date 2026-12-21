import { KitaLogo } from "./KitaLogo";

export const SCHOOL_NAME = "President Carlos P. Garcia Memorial High School";
export const SCHOOL_ADDRESS = "CPG, San Agustin, 6325 Talibon, Bohol";
export const SCHOOL_PHONE = "(038) 515 0277";

interface PrintHeaderProps {
  title: string;
  schoolYear: string;
}

/** The formal three-brand header used on every printed report. */
export function PrintHeader({ title, schoolYear }: PrintHeaderProps) {
  return (
    <header className="mb-6 grid grid-cols-[68px_1fr_68px] items-center gap-3 border-b-2 border-ink pb-4">
      <img
        src="/assets/pcpgmhs.jpg"
        alt="President Carlos P. Garcia Memorial High School seal"
        className="h-[68px] w-[68px] rounded-full object-cover"
      />
      <div className="text-center">
        <h1 className="font-display text-section font-bold leading-tight">
          {SCHOOL_NAME}
        </h1>
        <p className="mt-1 text-step-0 text-ink-soft">
          Address: {SCHOOL_ADDRESS}
        </p>
        <p className="text-step-0 text-ink-soft">Phone: {SCHOOL_PHONE}</p>
      </div>
      <div className="flex justify-end">
        <KitaLogo size={68} />
      </div>
      <div className="col-span-3 mt-2 text-center">
        <h2 className="font-display text-title font-bold">{title}</h2>
        <p className="text-step-0">S.Y. {schoolYear}</p>
      </div>
    </header>
  );
}
