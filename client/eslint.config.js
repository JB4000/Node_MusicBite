import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';

export default [
    {
        ignores: ['dist/**', 'node_modules/**']
    },
    js.configs.recommended,
    ...svelte.configs.recommended,
    {
        files: ['src/**/*.js', 'src/**/*.svelte'],
        languageOptions: {
            globals: globals.browser
        }
    },
    {
        files: ['*.config.js'],
        languageOptions: {
            globals: globals.node
        }
    }
];
