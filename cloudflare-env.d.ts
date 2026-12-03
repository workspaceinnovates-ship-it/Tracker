declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    ASSETS?: Fetcher;
    RAIKO_PIN_VERIFIER?: string;
    RAIKO_WORKSPACE_ID?: string;
    BUCKET?: R2Bucket;
  }
}
