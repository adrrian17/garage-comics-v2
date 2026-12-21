import { definePlugin, defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

// Ported from t3code. `typescript/ban-ts-comment` already covers `@ts-*` directives.
const DIRECTIVE_PATTERN = /^[\s*]*(?:oxlint|eslint)-(?:disable|enable)/u;
const EMPTY_COMMENT_PATTERN = /^[\s*]*$/u;

const requireSuppressionReason = defineRule({
  meta: {
    type: "suggestion",
    docs: {
      description: "Require every lint suppression to say why.",
    },
  },
  create(context) {
    const { sourceCode } = context;

    return {
      // oxlint-disable-next-line sonarjs/function-name -- visitor keys are AST node type names.
      Program() {
        const ownLineCommentsByEndLine = new Map<number, ESTree.Comment>();

        for (const comment of sourceCode.getAllComments()) {
          const { line, column } = comment.loc.start;

          if (
            (sourceCode.lines[line - 1] ?? "").slice(0, column).trim() === ""
          ) {
            ownLineCommentsByEndLine.set(comment.loc.end.line, comment);
          }
        }

        const isExplainedAbove = (directive: ESTree.Comment): boolean => {
          let above = ownLineCommentsByEndLine.get(
            directive.loc.start.line - 1
          );

          while (
            above !== undefined &&
            (DIRECTIVE_PATTERN.test(above.value) ||
              EMPTY_COMMENT_PATTERN.test(above.value))
          ) {
            above = ownLineCommentsByEndLine.get(above.loc.start.line - 1);
          }

          return above !== undefined;
        };

        for (const directive of sourceCode.getDisableDirectives().directives) {
          const hasReason =
            directive.type === "enable" ||
            Boolean(directive.justification?.trim()) ||
            isExplainedAbove(directive.node);

          if (!hasReason) {
            context.report({
              loc: directive.node.loc,
              message:
                "Say why: end the directive with `-- reason` or put a comment on the line above.",
            });
          }
        }
      },
    };
  },
});

const FORWARD_REF_MESSAGE =
  "React 19 passes `ref` as a prop: take it from props instead of wrapping the component in `forwardRef`.";

const noForwardRef = defineRule({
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

export default definePlugin({
  meta: { name: "garage-comics" },
  rules: {
    "no-forward-ref": noForwardRef,
    "require-suppression-reason": requireSuppressionReason,
  },
});
