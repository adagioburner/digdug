/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** The commit the page was built from. The deploy workflow sets it. */
  readonly VITE_BUILD_COMMIT?: string;
  /** The repository on GitHub, for the link to that commit. */
  readonly VITE_BUILD_REPOSITORY_URL?: string;
}
