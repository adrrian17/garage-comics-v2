import { defineRule } from "@oxlint/plugins";

const FORWARD_REF_MESSAGE =
  "React 19 passes `ref` as a prop: take it from props instead of wrapping the component in `forwardRef`.";

export default defineRule({
  meta: {
    type: "suggestion",
    docs: { description: "Disallow `forwardRef`, which React 19 replaces." },
  },
  create(context) {
    return {
      // oxlint-disable-next-line sonarjs/function-name -- visitor keys are AST node type names.
      ImportSpecifier(node) {
        if (
          node.parent.type === "ImportDeclaration" &&
          node.parent.source.value === "react" &&
          node.imported.type === "Identifier" &&
          node.imported.name === "forwardRef"
        ) {
          context.report({ node, message: FORWARD_REF_MESSAGE });
        }
      },
      // oxlint-disable-next-line sonarjs/function-name -- visitor keys are AST node type names.
      MemberExpression(node) {
        if (
          !node.computed &&
          node.property.type === "Identifier" &&
          node.property.name === "forwardRef"
        ) {
          context.report({ node, message: FORWARD_REF_MESSAGE });
        }
      },
    };
  },
});
