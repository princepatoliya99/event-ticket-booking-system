// Test-only env: never use the dev .env secret in tests.
process.env.JWT_SECRET = "test-secret-for-jest-only";
process.env.JWT_EXPIRES_IN = "24h";
