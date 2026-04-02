import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  // Point at the running API for introspection, or use a local schema file
  schema: process.env['GRAPHQL_SCHEMA_URL'] ?? 'http://localhost:4000/graphql',
  documents: ['src/operations/**/*.ts'],
  generates: {
    'src/generated/': {
      preset: 'client',
      presetConfig: {
        gqlTagName: 'gql',
      },
    },
  },
  hooks: {
    afterAllFileWrite: ['prettier --write'],
  },
};

export default config;
