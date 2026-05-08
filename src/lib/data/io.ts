import { promises as fs } from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "public", "data");

export async function readJson<T>(filename: string, fallback: T): Promise<T> {
  try {
    const content = await fs.readFile(path.join(dataDir, filename), "utf8");
    return JSON.parse(content) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson(filename: string, payload: unknown): Promise<void> {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(path.join(dataDir, filename), JSON.stringify(payload, null, 2), "utf8");
}
