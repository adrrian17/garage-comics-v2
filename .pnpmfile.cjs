// Adapted from suni's .pnpmfile.cjs. Lint ignores packages/ui, so banned dependencies are refused at install for every
// workspace package instead.
const fs = require("node:fs");
const path = require("node:path");

const BANNED = [
  {
    matches: (name) => name === "radix-ui" || name.startsWith("@radix-ui/"),
    reason:
      "packages/ui uses shadcn/ui on Base UI; use @base-ui/react or a @garage-comics/ui component.",
  },
];

const DEPENDENCY_FIELDS = [
  "dependencies",
  "devDependencies",
  "peerDependencies",
  "optionalDependencies",
];

const readWorkspaceNames = () => {
  const names = new Set([
    JSON.parse(fs.readFileSync(path.join(__dirname, "package.json"), "utf-8"))
      .name,
  ]);

  for (const dir of ["apps", "packages"]) {
    for (const entry of fs.readdirSync(path.join(__dirname, dir))) {
      const manifest = path.join(__dirname, dir, entry, "package.json");

      if (fs.existsSync(manifest)) {
        names.add(JSON.parse(fs.readFileSync(manifest, "utf-8")).name);
      }
    }
  }

  return names;
};

const workspaceNames = readWorkspaceNames();

const readPackage = (pkg) => {
  if (!workspaceNames.has(pkg.name)) {
    return pkg;
  }

  for (const field of DEPENDENCY_FIELDS) {
    for (const name of Object.keys(pkg[field] ?? {})) {
      const ban = BANNED.find((banned) => banned.matches(name));

      if (ban !== undefined) {
        throw new Error(`${pkg.name} declares ${name}. ${ban.reason}`);
      }
    }
  }

  return pkg;
};

module.exports = { hooks: { readPackage } };
