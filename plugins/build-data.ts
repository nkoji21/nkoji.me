import path from "node:path";

import { normalizePath, type Plugin, runnerImport } from "vite";

const DATA_FILE = /\.data\.ts$/;
const CONTENT_DIR = normalizePath(path.resolve("content"));

type Loader<T> = { load: () => T | Promise<T> };

export function defineLoader<T>(loader: Loader<T>): Loader<T> {
  return loader;
}

async function evaluate(id: string) {
  const { module, dependencies } = await runnerImport<{
    default: Loader<unknown>;
  }>(id, {
    configFile: false,
    logLevel: "error",
    resolve: { alias: { "@/": `${path.resolve("src")}/` } },
  });
  const data = await module.default.load();
  return {
    code: `export const data = JSON.parse(${JSON.stringify(JSON.stringify(data))})`,
    dependencies: dependencies.map((file) => normalizePath(path.resolve(file))),
  };
}

export function buildDataPlugin(): Plugin {
  const pending = new Map<string, ReturnType<typeof evaluate>>();
  const dependencies = new Map<string, Set<string>>();
  let isBuild = false;

  return {
    name: "nkoji:build-data",
    enforce: "pre",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    load: {
      filter: { id: DATA_FILE },
      async handler(id) {
        const running = (isBuild && pending.get(id)) || evaluate(id);
        pending.set(id, running);
        const result = await running;
        dependencies.set(id, new Set(result.dependencies));
        return result.code;
      },
    },
    hotUpdate({ file, modules }) {
      const affected = [...dependencies]
        .filter(([, files]) => files.has(file) || file.startsWith(CONTENT_DIR))
        .map(([id]) => this.environment.moduleGraph.getModuleById(id))
        .filter((module) => module !== undefined);
      if (affected.length > 0) return [...modules, ...affected];
    },
  };
}
