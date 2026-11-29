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
  },
  components: {
    message: {
      colorScheme: {
        light: {
          // Aura pinta el texto de los avisos en el tono 600 sobre el 50: warn da 2,84:1 y
          // error 4,45:1. Con yellow.800 y red.700 dan 6,63:1 y 5,96:1.
          warn: {
            color: '{yellow.800}',
            simple: { color: '{yellow.800}' },
            outlined: { color: '{yellow.800}', borderColor: '{yellow.800}' }
          },
          error: {
            color: '{red.700}',
            simple: { color: '{red.700}' },
            outlined: { color: '{red.700}', borderColor: '{red.700}' }
          }
        }
      }
    }
  }
})
