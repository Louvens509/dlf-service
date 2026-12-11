import AppLogoMark, { AppWordmark } from '@/components/app-logo-mark';

/**
 * Le logo de la barre latérale (fond blanc) : l'emblème + "DLF-Service" + "Boutique".
 */
export default function AppLogo() {
    return (
        <>
            <AppLogoMark className="size-9" />
            <div className="ml-0.5 grid flex-1 text-left leading-tight">
                <AppWordmark className="truncate text-[15px]" />
                <span className="truncate text-[10px] font-semibold tracking-[0.28em] text-brand-600 uppercase dark:text-brand-300">
                    Boutique
                </span>
            </div>
        </>
    );
}
