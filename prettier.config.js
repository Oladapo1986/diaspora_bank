const PrettierConfig = {
	arrowParens: 'avoid',
	jsxSingleQuote: true,
	plugins: ['prettier-plugin-tailwindcss'],
	printWidth: 80,
	semi: false,
	singleQuote: true,
	tailwindConfig: './apps/web/tailwind.config.ts',
	trailingComma: 'all',
	useTabs: true,
}

export default PrettierConfig