import Aura from '@primeuix/themes/aura'
import { definePreset } from '@primeuix/themes'

export const AppPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{sky.50}',
      100: '{sky.100}',
      200: '{sky.200}',
      300: '{sky.300}',
      400: '{sky.400}',
      500: '{sky.500}',
      600: '{sky.600}',
      700: '{sky.700}',
      800: '{sky.800}',
      900: '{sky.900}',
      950: '{sky.950}'
    },
    colorScheme: {
      light: {
        // Aura usa el tono 500 con texto blanco: con sky da 2,77:1 y WCAG AA pide 4,5:1.
        // El 700 da 5,93:1.
        primary: {
          color: '{primary.700}',
          contrastColor: '{surface.0}',
          hoverColor: '{primary.800}',
          activeColor: '{primary.900}'
        }
      }
    }
  }
})
