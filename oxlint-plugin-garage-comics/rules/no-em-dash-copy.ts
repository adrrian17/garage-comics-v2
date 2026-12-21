// Ported from t3code (MIT, T3 Tools Inc.): oxlint-plugin-t3code/rules/no-em-dash-copy.ts
import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

const EM_DASH = "\u2014";

const MESSAGE =
  "No em dashes in product copy. Use a period, comma, colon, or parentheses instead.";

// Comments are not product copy, so only string and JSX text nodes are checked.
export default defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Disallow em dashes in strings and JSX text that users or agents read.",
    },
  },
  create(context) {
    const check = (node: ESTree.Node, text: string | null | undefined) => {
      if (text?.includes(EM_DASH) === true) {
        context.report({ node, message: MESSAGE });
      }
    };

    return {
      // oxlint-disable-next-line sonarjs/function-name -- visitor keys are AST node type names.
      Literal(node) {
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- a Literal also holds numbers and regexes; only strings are copy.
        if (typeof node.value === "string") {
          check(node, node.value);
        }
      },
      // oxlint-disable-next-line sonarjs/function-name -- visitor keys are AST node type names.
      TemplateElement(node) {
        check(node, node.value.cooked);
      },
      // oxlint-disable-next-line sonarjs/function-name -- visitor keys are AST node type names.
      JSXText(node) {
        check(node, node.value);
      },
    };
  },
});
