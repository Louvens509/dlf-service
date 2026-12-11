import type { SVGAttributes } from 'react';

/**
 * Le symbole de DLF-Service : une goutte (parfums et liquides) traversée par une
 * vague (le niveau du stock), avec une petite étincelle. Il prend la couleur
 * du texte (fill-current), ce qui permet de l'utiliser en blanc, en noir...
 */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
            <defs>
                {/* La vague est "découpée" dans la goutte : on voit le fond à travers. */}
                <mask id="dlf-drop-mask">
                    <rect width="40" height="40" fill="white" />
                    <path
                        d="M12 24.2C14.7 22 17.3 22 20 24.2S25.3 26.4 28 24.2"
                        fill="none"
                        stroke="black"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                    />
                </mask>
            </defs>
            <path
                mask="url(#dlf-drop-mask)"
                d="M19 6.6C19.5 6 20.5 6 21 6.6C23.9 10 30 17.7 30 23.6C30 29.4 25.5 34 20 34S10 29.4 10 23.6C10 17.7 16.1 10 19 6.6Z"
            />
            {/* Étincelle */}
            <path d="M31.5 4.5L32.6 7.9L36 9L32.6 10.1L31.5 13.5L30.4 10.1L27 9L30.4 7.9Z" />
        </svg>
    );
}
