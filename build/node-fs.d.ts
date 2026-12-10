// Deklarasi minimal agar generator ikon bisa menulis file tanpa @types/node.
declare module "node:fs/promises" {
  export function mkdir(
    path: string,
    options?: { recursive?: boolean },
  ): Promise<string | undefined>;
  export function writeFile(path: string, data: Uint8Array): Promise<void>;
  export function readFile(path: string | URL, encoding: "utf8"): Promise<string>;
  export function readFile(path: string | URL): Promise<Uint8Array>;
}
