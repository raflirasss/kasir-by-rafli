import type { SVGAttributes } from 'react';

/** The "K" mark. Inherits its colour from `fill-current`. */
export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">
            <path d="M7 5h8v12l10-12h10L23 19.5 36 35H25.5L15 22.5V35H7z" />
        </svg>
    );
}
