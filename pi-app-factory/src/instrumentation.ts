// Load optional runtime configuration without aborting the Next.js build.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  try {
    await import("./lib/config");
  } catch (error) {
    console.error(
      "Runtime configuration could not be loaded:",
      error instanceof Error ? error.message : error,
    );
  }
}
