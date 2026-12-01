import { createArchiveTheme } from "archive-kit";

import { darkPalette } from "./palette";

/** The site's theme: gfl's "Warm steel" palette on the kit's type scale and component defaults, which AK shares. */
export const theme = createArchiveTheme({ palette: darkPalette });

export { INGREDIENT_COLOURS } from "./palette";
