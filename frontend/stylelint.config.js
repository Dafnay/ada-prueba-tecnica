export default {
  plugins: ['stylelint-declaration-strict-value'],
  overrides: [{ files: ['**/*.vue'], customSyntax: 'postcss-html' }],
  ignoreFiles: ['src/styles/tokens.css'],
  rules: {
    'scale-unlimited/declaration-strict-value': [
      [
        '/color$/',
        'fill',
        'stroke',
        'background',
        'border-width',
        'outline-width',
        'box-shadow',
        'border-radius',
        'font-size',
        'font-family',
        '/^(margin|padding|gap|row-gap|column-gap)/',
        'width',
        'max-width',
        'min-width'
      ],
      {
        expandShorthand: true,
        ignoreFunctions: false,
        ignoreValues: ['transparent', 'inherit', 'currentColor', 'none', '0', 'auto', '100%']
      }
    ],
    'media-feature-name-value-allowed-list': {
      'min-width': ['48rem', '64rem'],
      'max-width': ['47.99rem', '63.99rem']
    }
  }
}
