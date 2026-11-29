import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import pluginVueA11y from 'eslint-plugin-vuejs-accessibility'
import globals from 'globals'

export default [
  {
    ignores: ['dist/**', 'coverage/**', 'playwright-report/**', 'test-results/**']
  },
  js.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  ...pluginVueA11y.configs['flat/recommended'],
  {
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.browser }
    }
  },
  {
    rules: {
      // Por defecto exige a la vez "for" y anidar el campo en la etiqueta, y rechaza
      // incluso <label for> junto a su campo. Basta con una de las dos; que la etiqueta
      // apunte a un campo real lo comprueban los tests y axe.
      'vuejs-accessibility/label-has-for': ['error', { required: { some: ['nesting', 'id'] } }]
    }
  },
  {
    // Un bloque que crece por encima de esto pide sacar un composable o un componente.
    files: ['**/*.vue'],
    rules: {
      'vue/max-lines-per-block': ['error', { script: 150, template: 200, style: 150, skipBlankLines: true }]
    }
  },
  {
    files: ['*.config.js', 'e2e/**/*.js'],
    languageOptions: {
      globals: { ...globals.node }
    }
  }
]
