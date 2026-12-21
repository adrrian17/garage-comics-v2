// Ported from suni: tools/oxlint/suni/rules/no-silent-catch-fallback.ts
import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const isSilentFallback = (argument: ESTree.Expression | null) => {
  if (argument === null) {
    return true;
  }

  if (argument.type === "Literal") {
    return (
      argument.value === null ||
      argument.value === false ||
      argument.value === ""
    );
  }

  if (argument.type === "Identifier") {
    return argument.name === "undefined";
  }

  if (argument.type === "ArrayExpression") {
    return argument.elements.length === 0;
  }

  return (
    argument.type === "ObjectExpression" && argument.properties.length === 0
  );
};

export default defineRule({
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow catch blocks whose only statement returns an empty fallback value.",
    },
  },
  create(context) {
    return {
      // oxlint-disable-next-line sonarjs/function-name -- visitor keys are AST node type names.
      CatchClause(node) {
        const [only] = node.body.body;

        if (
          node.body.body.length !== 1 ||
          only?.type !== "ReturnStatement" ||
          !isSilentFallback(only.argument)
        ) {
          return;
        }

        context.report({
          node,
          message:
            "Do not swallow errors by returning a fallback value in a catch block. Return a typed error result, log with context, or rethrow.",
        });
      },
    };
  },
});
