import js from '@eslint/js';
import tseslint from 'typescript-eslint';

// Elementos HTML nativos que têm equivalente no HeroUI.
const NATIVE_ELEMENTS = 'button|input|select|textarea|table|form|a|dialog';

export default tseslint.config(
  { ignores: ['dist', 'node_modules', '.claude', '.agents'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: `JSXOpeningElement[name.type="JSXIdentifier"][name.name=/^(${NATIVE_ELEMENTS})$/]`,
          message:
            'Use componentes do @heroui/react (ou um wrapper em src/shared/components) em vez de elementos HTML nativos.',
        },
      ],
    },
  },
);
