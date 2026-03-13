# @zeny/config

Shared configuration files for the ZENY monorepo.

## Contents

- **eslint-base.js**: Base ESLint configuration for all JavaScript/TypeScript projects
- **prettier.config.js**: Prettier formatting configuration
- **tsconfig.base.json**: Base TypeScript configuration

## Usage

### ESLint

In your project's `.eslintrc.js`:

```js
module.exports = {
  extends: ['../../packages/config/eslint-base.js'],
  // Add project-specific overrides here
};
```

### Prettier

In your project's `package.json`:

```json
{
  "prettier": "@zeny/config/prettier.config.js"
}
```

Or create a `.prettierrc.js`:

```js
module.exports = require('@zeny/config/prettier.config.js');
```

### TypeScript

In your project's `tsconfig.json`:

```json
{
  "extends": "@zeny/config/tsconfig.base.json",
  "compilerOptions": {
    // Add project-specific overrides here
  }
}
```

## Extending Configurations

Each configuration is designed to be extended. Add project-specific rules or overrides as needed while maintaining consistency across the monorepo.
