import { existsSync, readFileSync } from "node:fs";

type ModuleDefinition = {
  id: string;
  requires: string[];
  paths: string[];
  npm: string[];
  env: string[];
  migrations?: string[];
  scripts?: string[];
  tests?: string[];
  dockerTargets?: string[];
  prismaCouplings?: string[];
};

type ProfileDefinition = {
  id: string;
  extends?: string;
  modules: string[];
  env: Record<string, string>;
  pruneCouplings: string[];
};

type ResolvedProfile = {
  modules: Set<string>;
  env: Record<string, string>;
};

const catalog = JSON.parse(
  readFileSync("configurations/modules.json", "utf8")
) as {
  modules: ModuleDefinition[];
  providerRequirements: Record<string, string[]>;
};
const references = JSON.parse(
  readFileSync("configurations/reference-configurations.json", "utf8")
) as { profiles: ProfileDefinition[] };
const packageJson = JSON.parse(readFileSync("package.json", "utf8")) as {
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
  optionalDependencies?: Record<string, string>;
};
const dockerfile = readFileSync("Dockerfile", "utf8");
const declaredPackages = new Set([
  ...Object.keys(packageJson.dependencies),
  ...Object.keys(packageJson.devDependencies),
  ...Object.keys(packageJson.optionalDependencies ?? {})
]);
const modules = new Map(
  catalog.modules.map((moduleDefinition) => [
    moduleDefinition.id,
    moduleDefinition
  ])
);
const profiles = new Map(
  references.profiles.map((profile) => [profile.id, profile])
);
const errors: string[] = [];

for (const moduleDefinition of catalog.modules) {
  for (const dependency of moduleDefinition.requires) {
    if (!modules.has(dependency)) {
      errors.push(
        `${moduleDefinition.id}: unknown internal dependency ${dependency}`
      );
    }
  }
  for (const target of moduleDefinition.prismaCouplings ?? []) {
    if (!modules.has(target)) {
      errors.push(`${moduleDefinition.id}: unknown Prisma coupling ${target}`);
    }
  }
  for (const ownedPath of moduleDefinition.paths) {
    if (!existsSync(ownedPath))
      errors.push(`${moduleDefinition.id}: missing path ${ownedPath}`);
  }
  for (const dependency of moduleDefinition.npm) {
    if (!declaredPackages.has(dependency)) {
      errors.push(
        `${moduleDefinition.id}: undeclared npm dependency ${dependency}`
      );
    }
  }
  for (const migration of moduleDefinition.migrations ?? []) {
    if (!existsSync(`prisma/migrations/${migration}/migration.sql`)) {
      errors.push(`${moduleDefinition.id}: missing migration ${migration}`);
    }
  }
  for (const script of moduleDefinition.scripts ?? []) {
    if (!packageJson.scripts[script])
      errors.push(`${moduleDefinition.id}: missing script ${script}`);
  }
  for (const test of moduleDefinition.tests ?? []) {
    if (!existsSync(test))
      errors.push(`${moduleDefinition.id}: missing test ${test}`);
  }
  for (const target of moduleDefinition.dockerTargets ?? []) {
    if (!new RegExp(`\\bAS\\s+${target}\\b`, "i").test(dockerfile)) {
      errors.push(`${moduleDefinition.id}: missing Docker target ${target}`);
    }
  }
}

function resolveProfile(id: string, stack: string[] = []): ResolvedProfile {
  const profile = profiles.get(id);
  if (!profile) {
    errors.push(`unknown profile ${id}`);
    return { modules: new Set<string>(), env: {} as Record<string, string> };
  }
  if (stack.includes(id)) {
    errors.push(`profile inheritance cycle: ${[...stack, id].join(" -> ")}`);
    return { modules: new Set<string>(), env: {} as Record<string, string> };
  }
  const parent: ResolvedProfile = profile.extends
    ? resolveProfile(profile.extends, [...stack, id])
    : { modules: new Set<string>(), env: {} as Record<string, string> };
  return {
    modules: new Set([...parent.modules, ...profile.modules]),
    env: { ...parent.env, ...profile.env }
  };
}

const envOwners = new Map<string, string>();
for (const moduleDefinition of catalog.modules) {
  for (const variable of moduleDefinition.env) {
    envOwners.set(variable, moduleDefinition.id);
  }
}
const requiredEnvironment: Record<string, string[]> = {
  core: ["APP_URL", "NEXT_PUBLIC_APP_URL"],
  "database-trpc": ["DATABASE_URL"],
  auth: ["BETTER_AUTH_SECRET", "BETTER_AUTH_URL"]
};
const providerSelectors: Record<string, string> = {
  EMAIL_PROVIDER: "resend",
  STORAGE_PROVIDER: "s3",
  BILLING_PROVIDER: "stripe",
  PDF_PROVIDER: "puppeteer"
};

for (const profile of references.profiles) {
  const resolved = resolveProfile(profile.id);
  for (const moduleId of resolved.modules) {
    const moduleDefinition = modules.get(moduleId);
    if (!moduleDefinition) {
      errors.push(`${profile.id}: unknown module ${moduleId}`);
      continue;
    }
    for (const dependency of moduleDefinition.requires) {
      if (!resolved.modules.has(dependency)) {
        errors.push(`${profile.id}: ${moduleId} requires ${dependency}`);
      }
    }
    for (const variable of requiredEnvironment[moduleId] ?? []) {
      if (!resolved.env[variable]) {
        errors.push(`${profile.id}: ${moduleId} requires ${variable}`);
      }
    }
  }
  for (const variable of Object.keys(resolved.env)) {
    const owner = envOwners.get(variable);
    if (owner && !resolved.modules.has(owner)) {
      errors.push(
        `${profile.id}: ${variable} belongs to omitted module ${owner}`
      );
    }
  }
  const expectedPruning = [...resolved.modules]
    .flatMap((moduleId) =>
      (modules.get(moduleId)?.prismaCouplings ?? [])
        .filter((target) => !resolved.modules.has(target))
        .map((target) => `${moduleId}:${target}`)
    )
    .sort();
  const declaredPruning = [...profile.pruneCouplings].sort();
  if (JSON.stringify(expectedPruning) !== JSON.stringify(declaredPruning)) {
    errors.push(
      `${profile.id}: Prisma pruning must be ${expectedPruning.join(", ") || "empty"}`
    );
  }
  for (const [selector, provider] of Object.entries(providerSelectors)) {
    if (resolved.env[selector] !== provider) continue;
    for (const variable of catalog.providerRequirements[provider] ?? []) {
      if (!resolved.env[variable]) {
        errors.push(
          `${profile.id}: ${selector}=${provider} requires ${variable}`
        );
      }
    }
  }
}

if (errors.length) {
  throw new Error(`Invalid module configuration:\n- ${errors.join("\n- ")}`);
}

console.info(
  `Validated ${catalog.modules.length} module manifests and ${references.profiles.length} reference configurations without materializing starter copies.`
);
