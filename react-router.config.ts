import type { Config } from "@react-router/dev/config";

export default {
  // SPA mode: the app keeps its token in localStorage and talks to the API
  // from the browser only, so there is nothing to render on the server.
  ssr: false,
} satisfies Config;
