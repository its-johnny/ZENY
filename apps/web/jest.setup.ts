import '@testing-library/jest-dom';
// Polyfill fetch for Apollo Client's createHttpLink in the Jest/jsdom environment.
// Apollo 3.14+ requires a global fetch to be present at module load time.
import 'cross-fetch/polyfill';
