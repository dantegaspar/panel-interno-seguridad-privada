import js from '@eslint/js'
import pluginQuery from '@tanstack/eslint-plugin-query'
import i18next from 'eslint-plugin-i18next'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'public', 'src/app/routeTree.gen.ts', 'src/types/*.d.ts', '*.cjs'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginQuery.configs['flat/recommended'],
  jsxA11y.flatConfigs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
    rules: {
      ...reactHooks.configs['recommended-latest'].rules,
      // Código legible: poca anidación y funciones cortas (principio I de la constitución).
      'max-depth': ['warn', 3],
      'no-nested-ternary': 'error',
      complexity: ['warn', 12],
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  {
    // Ningún texto fijo en las pantallas: todos viven en src/lib/i18n/es-MX/.
    files: ['src/**/*.tsx'],
    ignores: ['src/**/*.test.tsx', 'src/**/*.stories.tsx', 'src/testing/**'],
    plugins: { i18next },
    rules: {
      'i18next/no-literal-string': [
        'error',
        {
          mode: 'jsx-only',
          // Nombres de campo y llamadas que reciben identificadores, no texto de pantalla.
          callees: {
            exclude: ['i18n(ext)?', 't', 'register', 'setValue', 'getValues', 'trigger', 'resetField'],
          },
          'jsx-attributes': {
            include: [
              'title',
              'description',
              'placeholder',
              'aria-label',
              'alt',
              'label',
              'etiqueta',
              'titulo',
              'descripcion',
              'ayuda',
            ],
          },
        },
      ],
    },
  },
  {
    // Las pantallas no llevan tarjetas: el contenido va sobre el fondo, ordenado por jerarquía (lienzo.tsx).
    files: ['src/features/**/*.tsx'],
    // El acceso (inicio de sesión) es una tarjeta suelta fuera del shell.
    ignores: ['src/features/inicio-sesion/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: '@/components/ui/card',
              message:
                'Las pantallas van sobre el fondo, sin tarjetas: usen las secciones de src/components/patterns/lienzo.tsx.',
            },
            {
              name: '@/components/patterns/tarjeta-cifra',
              message:
                'Las pantallas van sobre el fondo, sin tarjetas: usen las secciones de src/components/patterns/lienzo.tsx.',
            },
          ],
        },
      ],
    },
  },
)
